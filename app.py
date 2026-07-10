import json
import uuid
from pathlib import Path

import cv2
import numpy as np
import tensorflow as tf
from flask import Flask, render_template, request, url_for, send_from_directory
from PIL import Image
from werkzeug.utils import secure_filename


# --------------------------------------------------
# Flask App Configuration
# --------------------------------------------------
app = Flask(__name__)

BASE_DIR = Path(__file__).resolve().parent

MODEL_PATH = BASE_DIR / "model" / "efficientnetb0_plant_disease.keras"
CLASS_NAMES_PATH = BASE_DIR / "class_names.json"

UPLOAD_FOLDER = BASE_DIR / "static" / "uploads"
GRADCAM_FOLDER = BASE_DIR / "static" / "gradcam"
RESULTS_FOLDER = BASE_DIR / "static" / "results"
SAMPLES_FOLDER = BASE_DIR / "static" / "samples"

UPLOAD_FOLDER.mkdir(parents=True, exist_ok=True)
GRADCAM_FOLDER.mkdir(parents=True, exist_ok=True)
RESULTS_FOLDER.mkdir(parents=True, exist_ok=True)
SAMPLES_FOLDER.mkdir(parents=True, exist_ok=True)

app.config["MAX_CONTENT_LENGTH"] = 10 * 1024 * 1024

ALLOWED_EXTENSIONS = {"jpg", "jpeg", "png"}
IMG_SIZE = (224, 224)

RELIABLE_THRESHOLD = 70.0
AMBIGUOUS_GAP_THRESHOLD = 15.0


# --------------------------------------------------
# Load Class Names and Model
# --------------------------------------------------
with open(CLASS_NAMES_PATH, "r", encoding="utf-8") as f:
    CLASS_NAMES = json.load(f)

print("Loading EfficientNetB0 model...")
model = tf.keras.models.load_model(MODEL_PATH, compile=False)
print("Model loaded successfully.")


# --------------------------------------------------
# English + Bangla Class Names
# --------------------------------------------------
CLASS_BANGLA_NAMES = {
    "Bacterial_Pathogen": "ব্যাকটেরিয়াজনিত রোগ",
    "Bean_Halo_Blight": "শিমের হালো ব্লাইট",
    "Bean_Healthy": "সুস্থ শিম পাতা",
    "Bean_No_Disease": "শিমে রোগ শনাক্ত হয়নি",
    "Bean_Yellow_Mosaic": "শিমের ইয়েলো মোজাইক",
    "Gourd_Blossom_Rot": "লাউ-কুমড়ার ব্লসম রট",
    "Gourd_Downy_Mildew": "লাউ-কুমড়ার ডাউনি মিলডিউ",
    "Gourd_Gray_Mold": "লাউ-কুমড়ার গ্রে মোল্ড",
    "Gourd_Healthy": "সুস্থ লাউ-কুমড়া পাতা",
    "Gourd_Healthy_Leaf": "সুস্থ লাউ-কুমড়া পাতা"
}


# --------------------------------------------------
# Disease / Class Information Library
# --------------------------------------------------
DISEASE_LIBRARY = {
    "Bacterial_Pathogen": {
        "title": "Bacterial Pathogen",
        "title_bn": "ব্যাকটেরিয়াজনিত রোগ",
        "category": "disease",
        "about": "Bacterial pathogen infection may affect leaf tissue and reduce plant health. It can spread through infected plant debris, water splash, contaminated tools, or poor field sanitation.",
        "about_bn": "ব্যাকটেরিয়াজনিত রোগ পাতার টিস্যু নষ্ট করতে পারে এবং গাছের স্বাস্থ্যের ক্ষতি করে। আক্রান্ত গাছের অংশ, পানির ছিটা, অপরিষ্কার যন্ত্রপাতি বা অপরিচ্ছন্ন ক্ষেতের মাধ্যমে এটি ছড়াতে পারে।",
        "symptoms": [
            {"en": "Irregular spots or patches on leaves", "bn": "পাতায় অনিয়মিত দাগ বা ছোপ দেখা যায়"},
            {"en": "Yellowing around infected areas", "bn": "আক্রান্ত অংশের চারপাশ হলদে হয়ে যায়"},
            {"en": "Leaf drying or tissue damage", "bn": "পাতা শুকিয়ে যেতে পারে বা পাতার টিস্যু নষ্ট হতে পারে"},
            {"en": "Reduced plant vigor", "bn": "গাছ দুর্বল হয়ে যেতে পারে"}
        ],
        "management": [
            {"en": "Remove and destroy heavily infected leaves", "bn": "বেশি আক্রান্ত পাতা তুলে ফেলে দিন বা নষ্ট করুন"},
            {"en": "Avoid overhead watering to reduce splash spread", "bn": "পাতার উপর থেকে পানি দেওয়া এড়িয়ে চলুন"},
            {"en": "Keep cultivation tools clean", "bn": "চাষাবাদের যন্ত্রপাতি পরিষ্কার রাখুন"},
            {"en": "Improve field hygiene and drainage", "bn": "ক্ষেত পরিষ্কার রাখুন এবং পানি নিষ্কাশনের ব্যবস্থা করুন"},
            {"en": "Consult an agricultural expert before applying any chemical treatment", "bn": "কোনো রাসায়নিক ব্যবহারের আগে কৃষি বিশেষজ্ঞের পরামর্শ নিন"}
        ],
        "prevention": [
            {"en": "Use healthy seedlings", "bn": "সুস্থ চারা ব্যবহার করুন"},
            {"en": "Maintain clean cultivation area", "bn": "চাষের জায়গা পরিষ্কার রাখুন"},
            {"en": "Avoid working with wet plants", "bn": "গাছ ভেজা অবস্থায় কাজ করা এড়িয়ে চলুন"},
            {"en": "Monitor leaves regularly for early symptoms", "bn": "প্রাথমিক লক্ষণ ধরতে নিয়মিত পাতা পরীক্ষা করুন"}
        ]
    },

    "Bean_Halo_Blight": {
        "title": "Bean Halo Blight",
        "title_bn": "শিমের হালো ব্লাইট",
        "category": "disease",
        "about": "Halo blight is a bacterial disease of bean plants. It commonly causes water-soaked spots surrounded by yellowish halos and may reduce crop quality if not managed early.",
        "about_bn": "হালো ব্লাইট শিম গাছের একটি ব্যাকটেরিয়াজনিত রোগ। এতে পাতায় পানিভেজা ধরনের দাগ এবং দাগের চারপাশে হলদে বৃত্ত দেখা যায়। সময়মতো ব্যবস্থা না নিলে ফলন ও গুণগত মান কমে যেতে পারে।",
        "symptoms": [
            {"en": "Small water-soaked leaf spots", "bn": "পাতায় ছোট পানিভেজা ধরনের দাগ দেখা যায়"},
            {"en": "Yellow halo around infected spots", "bn": "দাগের চারপাশে হলদে বৃত্ত তৈরি হয়"},
            {"en": "Brown lesions on leaves", "bn": "পাতায় বাদামী ক্ষত দেখা যায়"},
            {"en": "Premature leaf damage in severe cases", "bn": "রোগ বেশি হলে পাতা আগেই নষ্ট হতে পারে"}
        ],
        "management": [
            {"en": "Remove infected plant parts where possible", "bn": "সম্ভব হলে আক্রান্ত পাতা বা অংশ সরিয়ে ফেলুন"},
            {"en": "Avoid overhead irrigation", "bn": "পাতার ওপর পানি দেওয়া এড়িয়ে চলুন"},
            {"en": "Do not touch healthy plants after handling infected leaves", "bn": "আক্রান্ত পাতা ধরার পর সুস্থ গাছ স্পর্শ করবেন না"},
            {"en": "Use clean tools and maintain field sanitation", "bn": "পরিষ্কার যন্ত্র ব্যবহার করুন এবং ক্ষেত পরিষ্কার রাখুন"},
            {"en": "Seek expert advice for locally approved treatment options", "bn": "স্থানীয়ভাবে অনুমোদিত চিকিৎসার জন্য কৃষি বিশেষজ্ঞের পরামর্শ নিন"}
        ],
        "prevention": [
            {"en": "Use disease-free seeds", "bn": "রোগমুক্ত বীজ ব্যবহার করুন"},
            {"en": "Maintain proper spacing between plants", "bn": "গাছের মধ্যে পর্যাপ্ত দূরত্ব রাখুন"},
            {"en": "Avoid excess moisture on leaves", "bn": "পাতায় অতিরিক্ত আর্দ্রতা জমতে দেবেন না"},
            {"en": "Rotate crops when possible", "bn": "সম্ভব হলে ফসল পর্যায়ক্রমে চাষ করুন"}
        ]
    },

    "Bean_Healthy": {
        "title": "Bean Healthy",
        "title_bn": "সুস্থ শিম পাতা",
        "category": "healthy",
        "about": "The uploaded leaf appears similar to healthy bean leaf patterns learned by the model.",
        "about_bn": "আপলোড করা পাতাটি মডেলের শেখা সুস্থ শিম পাতার বৈশিষ্ট্যের সাথে মিলেছে। বড় ধরনের রোগের লক্ষণ মডেল শনাক্ত করেনি।",
        "symptoms": [
            {"en": "No major visible disease spots detected", "bn": "বড় ধরনের রোগের দাগ দেখা যায়নি"},
            {"en": "Leaf color and texture appear comparatively normal", "bn": "পাতার রং ও গঠন তুলনামূলক স্বাভাবিক মনে হচ্ছে"},
            {"en": "No strong disease pattern identified by the model", "bn": "মডেল কোনো শক্তিশালী রোগের প্যাটার্ন শনাক্ত করেনি"}
        ],
        "management": [
            {"en": "Continue regular crop monitoring", "bn": "নিয়মিত গাছ পর্যবেক্ষণ চালিয়ে যান"},
            {"en": "Maintain balanced watering", "bn": "পরিমিত পানি দিন"},
            {"en": "Keep the growing area clean", "bn": "চাষের জায়গা পরিষ্কার রাখুন"},
            {"en": "Inspect leaves weekly for early disease symptoms", "bn": "প্রাথমিক লক্ষণ ধরতে সপ্তাহে অন্তত একবার পাতা পরীক্ষা করুন"}
        ],
        "prevention": [
            {"en": "Use healthy planting materials", "bn": "সুস্থ বীজ বা চারা ব্যবহার করুন"},
            {"en": "Avoid excessive moisture", "bn": "অতিরিক্ত আর্দ্রতা এড়িয়ে চলুন"},
            {"en": "Maintain proper spacing", "bn": "গাছের মধ্যে যথেষ্ট দূরত্ব রাখুন"},
            {"en": "Remove weeds and crop debris", "bn": "আগাছা ও ফসলের আবর্জনা পরিষ্কার করুন"}
        ]
    },

    "Bean_No_Disease": {
        "title": "Bean No Disease",
        "title_bn": "শিমে রোগ শনাক্ত হয়নি",
        "category": "healthy",
        "about": "The system did not identify a strong visible disease pattern in the bean leaf image.",
        "about_bn": "এই শিম পাতার ছবিতে মডেল শক্তিশালী কোনো রোগের লক্ষণ শনাক্ত করেনি। তবে নিয়মিত পর্যবেক্ষণ করা উচিত।",
        "symptoms": [
            {"en": "No clear disease symptoms detected", "bn": "স্পষ্ট রোগের লক্ষণ দেখা যায়নি"},
            {"en": "Leaf appears mostly normal", "bn": "পাতা বেশিরভাগ ক্ষেত্রে স্বাভাবিক মনে হচ্ছে"},
            {"en": "No major abnormal spot pattern identified", "bn": "বড় ধরনের অস্বাভাবিক দাগ শনাক্ত হয়নি"}
        ],
        "management": [
            {"en": "Continue normal care and monitoring", "bn": "স্বাভাবিক পরিচর্যা ও পর্যবেক্ষণ চালিয়ে যান"},
            {"en": "Avoid overwatering", "bn": "অতিরিক্ত পানি দেওয়া এড়িয়ে চলুন"},
            {"en": "Maintain field cleanliness", "bn": "ক্ষেত পরিষ্কার রাখুন"},
            {"en": "Observe the plant again after a few days if symptoms appear", "bn": "কয়েক দিন পর নতুন লক্ষণ দেখা দিলে আবার পরীক্ষা করুন"}
        ],
        "prevention": [
            {"en": "Ensure proper sunlight and airflow", "bn": "পর্যাপ্ত আলো ও বাতাস চলাচলের ব্যবস্থা রাখুন"},
            {"en": "Keep leaves dry when possible", "bn": "সম্ভব হলে পাতা শুকনো রাখুন"},
            {"en": "Avoid overcrowding", "bn": "অতিরিক্ত ঘন করে গাছ লাগাবেন না"},
            {"en": "Use clean tools during field work", "bn": "ক্ষেতে কাজের সময় পরিষ্কার যন্ত্র ব্যবহার করুন"}
        ]
    },

    "Bean_Yellow_Mosaic": {
        "title": "Bean Yellow Mosaic",
        "title_bn": "শিমের ইয়েলো মোজাইক",
        "category": "disease",
        "about": "Bean yellow mosaic is commonly associated with mosaic-like yellowing patterns on leaves and may affect plant growth and productivity.",
        "about_bn": "শিমের ইয়েলো মোজাইক রোগে পাতায় মোজাইকের মতো হলুদ দাগ দেখা যায়। এটি গাছের বৃদ্ধি কমিয়ে দিতে পারে এবং ফলনে প্রভাব ফেলতে পারে।",
        "symptoms": [
            {"en": "Yellow mosaic pattern on leaves", "bn": "পাতায় মোজাইকের মতো হলুদ দাগ দেখা যায়"},
            {"en": "Distorted or curled leaves", "bn": "পাতা বিকৃত বা কুঁচকে যেতে পারে"},
            {"en": "Stunted plant growth", "bn": "গাছের বৃদ্ধি কমে যেতে পারে"},
            {"en": "Reduced flowering or pod development", "bn": "ফুল বা ফলির বৃদ্ধি কম হতে পারে"}
        ],
        "management": [
            {"en": "Remove severely infected plants if necessary", "bn": "প্রয়োজনে বেশি আক্রান্ত গাছ সরিয়ে ফেলুন"},
            {"en": "Control insect vectors using locally recommended methods", "bn": "স্থানীয় পরামর্শ অনুযায়ী বাহক পোকা নিয়ন্ত্রণ করুন"},
            {"en": "Keep the field free from weeds", "bn": "ক্ষেত আগাছামুক্ত রাখুন"},
            {"en": "Avoid using infected planting materials", "bn": "আক্রান্ত বীজ বা চারা ব্যবহার করবেন না"},
            {"en": "Consult an agricultural expert for proper field-level management", "bn": "ক্ষেত পর্যায়ের সঠিক ব্যবস্থাপনার জন্য কৃষি বিশেষজ্ঞের পরামর্শ নিন"}
        ],
        "prevention": [
            {"en": "Use resistant or healthy varieties where available", "bn": "সম্ভব হলে সহনশীল বা সুস্থ জাত ব্যবহার করুন"},
            {"en": "Monitor insect activity regularly", "bn": "নিয়মিত পোকামাকড়ের উপস্থিতি দেখুন"},
            {"en": "Maintain field sanitation", "bn": "ক্ষেত পরিষ্কার রাখুন"},
            {"en": "Avoid planting near infected crop residues", "bn": "আক্রান্ত ফসলের অবশিষ্টাংশের পাশে চাষ এড়িয়ে চলুন"}
        ]
    },

    "Gourd_Blossom_Rot": {
        "title": "Gourd Blossom Rot",
        "title_bn": "লাউ-কুমড়ার ব্লসম রট",
        "category": "disease",
        "about": "Blossom rot in gourd is often linked with fruit-end decay and plant stress. It may be influenced by irregular watering, nutrient imbalance, or unfavorable growing conditions.",
        "about_bn": "লাউ-কুমড়া জাতীয় ফসলে ব্লসম রট সাধারণত ফলের শেষ অংশ পচে যাওয়ার সাথে সম্পর্কিত। অনিয়মিত পানি, পুষ্টির ভারসাম্যহীনতা বা খারাপ পরিবেশের কারণে এটি হতে পারে।",
        "symptoms": [
            {"en": "Rotting near blossom end", "bn": "ফলের শেষ অংশে পচন দেখা যায়"},
            {"en": "Dark sunken patches", "bn": "কালচে বসে যাওয়া দাগ দেখা যায়"},
            {"en": "Weak fruit development", "bn": "ফলের বৃদ্ধি দুর্বল হতে পারে"},
            {"en": "Premature fruit damage", "bn": "ফল আগেই নষ্ট হয়ে যেতে পারে"}
        ],
        "management": [
            {"en": "Maintain consistent soil moisture", "bn": "মাটিতে নিয়মিত ও পরিমিত আর্দ্রতা বজায় রাখুন"},
            {"en": "Avoid sudden dry-wet cycles", "bn": "হঠাৎ শুকনা-ভেজা অবস্থার পরিবর্তন এড়িয়ে চলুন"},
            {"en": "Improve soil organic matter", "bn": "মাটিতে জৈব পদার্থ বাড়ান"},
            {"en": "Remove damaged fruits", "bn": "নষ্ট ফল সরিয়ে ফেলুন"},
            {"en": "Consult an agricultural expert for nutrient management", "bn": "পুষ্টি ব্যবস্থাপনার জন্য কৃষি বিশেষজ্ঞের পরামর্শ নিন"}
        ],
        "prevention": [
            {"en": "Water regularly and evenly", "bn": "নিয়মিত ও সমানভাবে পানি দিন"},
            {"en": "Avoid excessive nitrogen application", "bn": "অতিরিক্ত নাইট্রোজেন প্রয়োগ এড়িয়ে চলুন"},
            {"en": "Maintain proper soil condition", "bn": "মাটির ভালো অবস্থা বজায় রাখুন"},
            {"en": "Use mulch to reduce moisture fluctuation", "bn": "মাটির আর্দ্রতা ধরে রাখতে মালচ ব্যবহার করতে পারেন"}
        ]
    },

    "Gourd_Downy_Mildew": {
        "title": "Gourd Downy Mildew",
        "title_bn": "লাউ-কুমড়ার ডাউনি মিলডিউ",
        "category": "disease",
        "about": "Downy mildew is a common disease in gourd crops. It usually develops under humid conditions and can rapidly damage leaves if not managed early.",
        "about_bn": "ডাউনি মিলডিউ লাউ-কুমড়া জাতীয় ফসলের একটি সাধারণ রোগ। আর্দ্র আবহাওয়ায় এটি দ্রুত ছড়ায় এবং সময়মতো ব্যবস্থা না নিলে পাতা দ্রুত ক্ষতিগ্রস্ত হতে পারে।",
        "symptoms": [
            {"en": "Yellow patches on upper leaf surface", "bn": "পাতার ওপরের দিকে হলুদ দাগ দেখা যায়"},
            {"en": "Gray or whitish growth under leaves", "bn": "পাতার নিচে ধূসর বা সাদা আস্তরণ দেখা যেতে পারে"},
            {"en": "Leaf curling or drying", "bn": "পাতা কুঁচকে যেতে বা শুকিয়ে যেতে পারে"},
            {"en": "Reduced plant growth", "bn": "গাছের বৃদ্ধি কমে যেতে পারে"}
        ],
        "management": [
            {"en": "Remove heavily infected leaves", "bn": "বেশি আক্রান্ত পাতা তুলে ফেলুন"},
            {"en": "Improve air circulation around plants", "bn": "গাছের চারপাশে বাতাস চলাচলের ব্যবস্থা রাখুন"},
            {"en": "Avoid overhead watering", "bn": "পাতার ওপর পানি দেওয়া এড়িয়ে চলুন"},
            {"en": "Keep the field clean and dry", "bn": "ক্ষেত পরিষ্কার ও তুলনামূলক শুকনো রাখুন"},
            {"en": "Consult an agricultural expert for suitable treatment", "bn": "উপযুক্ত চিকিৎসার জন্য কৃষি বিশেষজ্ঞের পরামর্শ নিন"}
        ],
        "prevention": [
            {"en": "Maintain proper plant spacing", "bn": "গাছের মধ্যে পর্যাপ্ত দূরত্ব রাখুন"},
            {"en": "Avoid excess humidity", "bn": "অতিরিক্ত আর্দ্রতা এড়িয়ে চলুন"},
            {"en": "Water at soil level instead of wetting leaves", "bn": "পাতা না ভিজিয়ে গাছের গোড়ায় পানি দিন"},
            {"en": "Inspect leaves regularly during humid weather", "bn": "আর্দ্র আবহাওয়ায় নিয়মিত পাতা পরীক্ষা করুন"}
        ]
    },

    "Gourd_Gray_Mold": {
        "title": "Gourd Gray Mold",
        "title_bn": "লাউ-কুমড়ার গ্রে মোল্ড",
        "category": "disease",
        "about": "Gray mold can affect gourd leaves, stems, flowers, or fruits under moist and poorly ventilated conditions.",
        "about_bn": "গ্রে মোল্ড আর্দ্র ও কম বাতাস চলাচল করে এমন পরিবেশে লাউ-কুমড়া জাতীয় ফসলের পাতা, কান্ড, ফুল বা ফলে আক্রমণ করতে পারে।",
        "symptoms": [
            {"en": "Grayish mold growth", "bn": "ধূসর ছত্রাকের মতো আস্তরণ দেখা যায়"},
            {"en": "Soft rotting areas", "bn": "নরম পচা অংশ তৈরি হয়"},
            {"en": "Brown or water-soaked lesions", "bn": "বাদামী বা পানিভেজা ধরনের ক্ষত দেখা যায়"},
            {"en": "Weak or decaying plant parts", "bn": "গাছের অংশ দুর্বল বা পচে যেতে পারে"}
        ],
        "management": [
            {"en": "Remove infected plant debris", "bn": "আক্রান্ত গাছের আবর্জনা সরিয়ে ফেলুন"},
            {"en": "Improve airflow and reduce humidity", "bn": "বাতাস চলাচল বাড়ান এবং আর্দ্রতা কমান"},
            {"en": "Avoid wetting leaves unnecessarily", "bn": "অপ্রয়োজনে পাতা ভেজানো এড়িয়ে চলুন"},
            {"en": "Separate infected material from healthy plants", "bn": "আক্রান্ত অংশ সুস্থ গাছ থেকে আলাদা রাখুন"},
            {"en": "Seek expert advice for disease control", "bn": "রোগ নিয়ন্ত্রণের জন্য কৃষি বিশেষজ্ঞের পরামর্শ নিন"}
        ],
        "prevention": [
            {"en": "Avoid overcrowding", "bn": "অতিরিক্ত ঘন করে গাছ লাগাবেন না"},
            {"en": "Maintain field sanitation", "bn": "ক্ষেত পরিষ্কার রাখুন"},
            {"en": "Water early in the day", "bn": "দিনের শুরুতে পানি দিন যাতে পাতা দ্রুত শুকাতে পারে"},
            {"en": "Remove dead flowers and decaying plant parts", "bn": "শুকনো ফুল ও পচা অংশ সরিয়ে ফেলুন"}
        ]
    },

    "Gourd_Healthy": {
        "title": "Gourd Healthy",
        "title_bn": "সুস্থ লাউ-কুমড়া পাতা",
        "category": "healthy",
        "about": "The uploaded image appears similar to healthy gourd leaf patterns learned by the model.",
        "about_bn": "আপলোড করা ছবিটি মডেলের শেখা সুস্থ লাউ-কুমড়া পাতার বৈশিষ্ট্যের সাথে মিলেছে। বড় ধরনের রোগের লক্ষণ মডেল শনাক্ত করেনি।",
        "symptoms": [
            {"en": "No major visible disease symptoms detected", "bn": "বড় ধরনের রোগের লক্ষণ দেখা যায়নি"},
            {"en": "Leaf appears comparatively normal", "bn": "পাতা তুলনামূলক স্বাভাবিক মনে হচ্ছে"},
            {"en": "No strong abnormal disease pattern identified", "bn": "মডেল কোনো শক্তিশালী অস্বাভাবিক রোগের প্যাটার্ন শনাক্ত করেনি"}
        ],
        "management": [
            {"en": "Continue regular monitoring", "bn": "নিয়মিত পর্যবেক্ষণ চালিয়ে যান"},
            {"en": "Maintain clean cultivation practices", "bn": "পরিচ্ছন্ন চাষাবাদ বজায় রাখুন"},
            {"en": "Avoid excess watering", "bn": "অতিরিক্ত পানি দেওয়া এড়িয়ে চলুন"},
            {"en": "Observe leaves weekly for early disease signs", "bn": "প্রাথমিক লক্ষণ ধরতে সপ্তাহে পাতা পরীক্ষা করুন"}
        ],
        "prevention": [
            {"en": "Maintain proper plant spacing", "bn": "গাছের মধ্যে পর্যাপ্ত দূরত্ব রাখুন"},
            {"en": "Keep field clean", "bn": "ক্ষেত পরিষ্কার রাখুন"},
            {"en": "Ensure adequate sunlight and airflow", "bn": "পর্যাপ্ত আলো ও বাতাস চলাচল নিশ্চিত করুন"},
            {"en": "Remove weeds and plant debris", "bn": "আগাছা ও গাছের আবর্জনা সরিয়ে ফেলুন"}
        ]
    },

    "Gourd_Healthy_Leaf": {
        "title": "Gourd Healthy Leaf",
        "title_bn": "সুস্থ লাউ-কুমড়া পাতা",
        "category": "healthy",
        "about": "The leaf image was classified as a healthy gourd leaf pattern by the model.",
        "about_bn": "এই পাতার ছবিটি মডেল সুস্থ লাউ-কুমড়া পাতার প্যাটার্ন হিসেবে শনাক্ত করেছে।",
        "symptoms": [
            {"en": "No clear disease lesion detected", "bn": "স্পষ্ট রোগের ক্ষত দেখা যায়নি"},
            {"en": "Leaf texture appears mostly normal", "bn": "পাতার গঠন বেশিরভাগ ক্ষেত্রে স্বাভাবিক মনে হচ্ছে"},
            {"en": "No major abnormal discoloration identified", "bn": "বড় ধরনের অস্বাভাবিক রং পরিবর্তন শনাক্ত হয়নি"}
        ],
        "management": [
            {"en": "Continue normal crop care", "bn": "স্বাভাবিক পরিচর্যা চালিয়ে যান"},
            {"en": "Monitor regularly for new symptoms", "bn": "নতুন লক্ষণ দেখা যায় কিনা নিয়মিত পর্যবেক্ষণ করুন"},
            {"en": "Keep leaves dry when possible", "bn": "সম্ভব হলে পাতা শুকনো রাখুন"},
            {"en": "Maintain proper field hygiene", "bn": "ক্ষেত পরিষ্কার রাখুন"}
        ],
        "prevention": [
            {"en": "Avoid overcrowding", "bn": "অতিরিক্ত ঘন করে গাছ লাগাবেন না"},
            {"en": "Use healthy seedlings", "bn": "সুস্থ চারা ব্যবহার করুন"},
            {"en": "Ensure balanced watering", "bn": "পরিমিত পানি দিন"},
            {"en": "Inspect crop after rainfall or humid weather", "bn": "বৃষ্টি বা আর্দ্র আবহাওয়ার পর গাছ পরীক্ষা করুন"}
        ]
    }
}


GENERIC_UNSUPPORTED_INFO = {
    "title": "Unsupported or unclear image",
    "title_bn": "অস্পষ্ট বা অনুপযুক্ত ছবি",
    "category": "unsupported",
    "about": "The uploaded image does not match a reliable bean or gourd leaf pattern based on the system checking.",
    "about_bn": "সিস্টেমের যাচাই অনুযায়ী ছবিটি পরিষ্কারভাবে শিম বা লাউ-কুমড়া পাতার সাথে মিলছে না।",
    "symptoms": [],
    "management": [],
    "prevention": []
}


# --------------------------------------------------
# Helper Functions
# --------------------------------------------------
def beautify_class_name(class_name):
    return class_name.replace("_", " ")


def get_sample_url(class_name):
    for ext in ["jpg", "jpeg", "png"]:
        sample_path = SAMPLES_FOLDER / f"{class_name}.{ext}"
        if sample_path.exists():
            return url_for("static", filename=f"samples/{class_name}.{ext}")
    return None


def get_class_cards():
    cards = []

    for class_name in CLASS_NAMES:
        cards.append({
            "class_name": class_name,
            "title": beautify_class_name(class_name),
            "title_bn": CLASS_BANGLA_NAMES.get(class_name, beautify_class_name(class_name)),
            "sample_url": get_sample_url(class_name)
        })

    return cards


def allowed_file(filename):
    return "." in filename and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS


def preprocess_image(image_path):
    img = Image.open(image_path).convert("RGB")
    img = img.resize(IMG_SIZE)

    img_array = np.array(img).astype(np.float32)
    img_array = np.expand_dims(img_array, axis=0)

    return img_array


def validate_leaf_image(image_path):
    """
    Basic pre-check for unrelated images.
    Human/person images and images with very low leaf-like area will be rejected.
    """
    img = Image.open(image_path).convert("RGB")
    img = img.resize(IMG_SIZE)
    rgb = np.array(img).astype(np.uint8)

    hsv = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV)

    h = hsv[:, :, 0]
    s = hsv[:, :, 1]
    v = hsv[:, :, 2]

    green_mask = ((h >= 35) & (h <= 95) & (s >= 35) & (v >= 35))
    yellow_leaf_mask = ((h >= 20) & (h <= 42) & (s >= 45) & (v >= 55))

    r = rgb[:, :, 0].astype(np.int16)
    g = rgb[:, :, 1].astype(np.int16)
    b = rgb[:, :, 2].astype(np.int16)

    exg = (2 * g) - r - b
    exg_mask = exg > 20

    leaf_like_mask = green_mask | yellow_leaf_mask | exg_mask
    leaf_score = float(np.mean(leaf_like_mask))

    gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
    face_detected = False

    try:
        frontal_path = cv2.data.haarcascades + "haarcascade_frontalface_default.xml"
        profile_path = cv2.data.haarcascades + "haarcascade_profileface.xml"

        frontal_cascade = cv2.CascadeClassifier(frontal_path)
        profile_cascade = cv2.CascadeClassifier(profile_path)

        faces = []

        if not frontal_cascade.empty():
            detected = frontal_cascade.detectMultiScale(
                gray,
                scaleFactor=1.1,
                minNeighbors=4,
                minSize=(35, 35)
            )
            faces.extend(detected)

        if not profile_cascade.empty():
            detected_profile = profile_cascade.detectMultiScale(
                gray,
                scaleFactor=1.1,
                minNeighbors=4,
                minSize=(35, 35)
            )
            faces.extend(detected_profile)

            flipped_gray = cv2.flip(gray, 1)
            detected_profile_flip = profile_cascade.detectMultiScale(
                flipped_gray,
                scaleFactor=1.1,
                minNeighbors=4,
                minSize=(35, 35)
            )
            faces.extend(detected_profile_flip)

        image_area = IMG_SIZE[0] * IMG_SIZE[1]

        for (x, y, w, h_box) in faces:
            face_area_ratio = (w * h_box) / image_area

            if face_area_ratio > 0.015:
                face_detected = True
                break

    except Exception as e:
        print("Face validation warning:", e)

    if face_detected:
        return {
            "is_valid": False,
            "score": round(leaf_score * 100, 2),
            "reason_en": "A human face/person-like region was detected. Please upload a clear bean or gourd leaf image.",
            "reason_bn": "ছবিতে মানুষের মুখ/মানুষের মতো অংশ শনাক্ত হয়েছে। অনুগ্রহ করে পরিষ্কার শিম বা লাউ-কুমড়া পাতার ছবি আপলোড করুন।"
        }

    if leaf_score < 0.08:
        return {
            "is_valid": False,
            "score": round(leaf_score * 100, 2),
            "reason_en": "The uploaded image does not appear to contain enough leaf-like region.",
            "reason_bn": "আপলোড করা ছবিতে পর্যাপ্ত পাতার মতো অংশ পাওয়া যায়নি।"
        }

    return {
        "is_valid": True,
        "score": round(leaf_score * 100, 2),
        "reason_en": "Leaf-like region detected.",
        "reason_bn": "পাতার মতো অংশ শনাক্ত হয়েছে।"
    }


def predict_disease(img_array):
    predictions = model.predict(img_array, verbose=0)[0]
    sorted_indices = np.argsort(predictions)[::-1]

    predicted_index = int(sorted_indices[0])
    second_index = int(sorted_indices[1])

    confidence = float(predictions[predicted_index] * 100)
    second_confidence = float(predictions[second_index] * 100)
    top_gap = confidence - second_confidence
    predicted_class = CLASS_NAMES[predicted_index]

    top_predictions = []
    for idx in sorted_indices[:3]:
        idx = int(idx)
        class_name = CLASS_NAMES[idx]

        top_predictions.append({
            "class_name": class_name,
            "display_name": beautify_class_name(class_name),
            "display_name_bn": CLASS_BANGLA_NAMES.get(class_name, beautify_class_name(class_name)),
            "confidence": round(float(predictions[idx] * 100), 2)
        })

    return predicted_class, confidence, top_gap, top_predictions


def get_prediction_status(confidence, top_gap):
    """
    Final logic:
    confidence < 70% or top gap < 15% => Uncertain
    In uncertain case, disease info, Grad-CAM, and top-3 prediction will be hidden.
    """
    if confidence < RELIABLE_THRESHOLD:
        return {
            "status_type": "uncertain",
            "status_title": "Uncertain Prediction",
            "status_title_bn": "অনিশ্চিত ফলাফল",
            "display_prediction": "This is not a clear bean or gourd leaf image",
            "display_prediction_bn": "এটি পরিষ্কার শিম বা লাউ-কুমড়া পাতার ছবি নয়",
            "message": "This image is not confidently recognized as a bean or gourd leaf image. Please upload a clear bean or gourd leaf image.",
            "message_bn": "ছবিটি নিশ্চিতভাবে শিম বা লাউ-কুমড়া পাতার ছবি হিসেবে শনাক্ত হয়নি। অনুগ্রহ করে পরিষ্কার পাতা ছবি আপলোড করুন।"
        }

    if top_gap < AMBIGUOUS_GAP_THRESHOLD:
        return {
            "status_type": "uncertain",
            "status_title": "Uncertain Prediction",
            "status_title_bn": "অনিশ্চিত ফলাফল",
            "display_prediction": "This is not a clear bean or gourd leaf image",
            "display_prediction_bn": "এটি পরিষ্কার শিম বা লাউ-কুমড়া পাতার ছবি নয়",
            "message": "The model found multiple similar possibilities. Please upload a clearer bean or gourd leaf image.",
            "message_bn": "মডেল একাধিক কাছাকাছি সম্ভাবনা পেয়েছে। অনুগ্রহ করে আরও পরিষ্কার শিম বা লাউ-কুমড়া পাতার ছবি আপলোড করুন।"
        }

    return {
        "status_type": "reliable",
        "status_title": "Reliable Prediction",
        "status_title_bn": "নির্ভরযোগ্য ফলাফল",
        "display_prediction": None,
        "display_prediction_bn": None,
        "message": "Prediction completed successfully.",
        "message_bn": "সফলভাবে রোগ শনাক্তকরণ সম্পন্ন হয়েছে।"
    }


def get_confidence_explanation(confidence, top_gap, status_type):
    if status_type == "uncertain":
        return {
            "en": "The confidence score is below the reliable threshold or the prediction is ambiguous. Therefore, disease information, treatment guidance, Grad-CAM, and top predictions are hidden.",
            "bn": "confidence নির্ভরযোগ্য threshold-এর নিচে অথবা prediction দ্বিধাজনক। তাই রোগের তথ্য, প্রতিকার, Grad-CAM এবং Top prediction দেখানো হয়নি।"
        }

    return {
        "en": "The confidence score is at least 70% and the top prediction is sufficiently stronger than the next possible class, so the result is considered reliable.",
        "bn": "confidence কমপক্ষে ৭০% এবং প্রথম prediction দ্বিতীয়টির তুলনায় যথেষ্ট বেশি, তাই ফলাফলকে নির্ভরযোগ্য ধরা হয়েছে।"
    }


def get_disease_info(predicted_class, status_type):
    if status_type != "reliable":
        return GENERIC_UNSUPPORTED_INFO

    return DISEASE_LIBRARY.get(predicted_class, GENERIC_UNSUPPORTED_INFO)


def get_plant_status(disease_info, status_type):
    if status_type != "reliable":
        return {
            "type": "warning",
            "title": "Not Confirmed as Bean/Gourd Disease Image",
            "title_bn": "শিম/লাউ-কুমড়া রোগের ছবি হিসেবে নিশ্চিত নয়",
            "description": "The system did not show disease details because the uploaded image was not reliably detected as a supported bean/gourd leaf image.",
            "description_bn": "আপলোড করা ছবিটি নির্ভরযোগ্যভাবে সমর্থিত শিম বা লাউ-কুমড়া পাতার ছবি হিসেবে শনাক্ত হয়নি, তাই রোগের বিস্তারিত তথ্য দেখানো হয়নি।"
        }

    if disease_info["category"] == "healthy":
        return {
            "type": "healthy",
            "title": "Plant Appears Healthy",
            "title_bn": "গাছটি সুস্থ মনে হচ্ছে",
            "description": "No strong visible disease pattern was detected by the model.",
            "description_bn": "মডেল বড় ধরনের রোগের লক্ষণ শনাক্ত করেনি।"
        }

    return {
        "type": "disease",
        "title": "Disease Detected",
        "title_bn": "রোগ শনাক্ত হয়েছে",
        "description": "The model detected a disease-related pattern in the uploaded leaf image.",
        "description_bn": "আপলোড করা পাতার ছবিতে মডেল রোগ-সম্পর্কিত প্যাটার্ন শনাক্ত করেছে।"
    }


def make_gradcam(img_array):
    try:
        base_model = model.get_layer("efficientnetb0")
        last_conv_layer = base_model.get_layer("top_conv")

        last_conv_layer_model = tf.keras.models.Model(
            inputs=base_model.input,
            outputs=last_conv_layer.output
        )

        classifier_input = tf.keras.Input(shape=last_conv_layer.output.shape[1:])
        x = classifier_input

        start_classifier = False
        for layer in model.layers:
            if layer.name == "efficientnetb0":
                start_classifier = True
                continue

            if start_classifier:
                try:
                    x = layer(x, training=False)
                except TypeError:
                    x = layer(x)

        classifier_model = tf.keras.models.Model(
            inputs=classifier_input,
            outputs=x
        )

        img_tensor = tf.cast(img_array, tf.float32)

        with tf.GradientTape() as tape:
            conv_output = last_conv_layer_model(img_tensor)
            tape.watch(conv_output)

            predictions = classifier_model(conv_output)
            pred_index = tf.argmax(predictions[0])
            class_channel = predictions[:, pred_index]

        grads = tape.gradient(class_channel, conv_output)

        if grads is None:
            print("Grad-CAM error: gradients are None")
            return None

        pooled_grads = tf.reduce_mean(grads, axis=(0, 1, 2))

        conv_output = conv_output[0]
        heatmap = conv_output @ pooled_grads[..., tf.newaxis]
        heatmap = tf.squeeze(heatmap)

        heatmap = tf.maximum(heatmap, 0)
        max_val = tf.reduce_max(heatmap)

        if max_val == 0:
            return heatmap.numpy()

        heatmap = heatmap / max_val
        return heatmap.numpy()

    except Exception as e:
        print("Grad-CAM error:", e)
        return None


def overlay_heatmap(original_img_array, heatmap, output_path):
    heatmap_resized = cv2.resize(heatmap, IMG_SIZE)

    heatmap_colored = cv2.applyColorMap(
        np.uint8(255 * heatmap_resized),
        cv2.COLORMAP_JET
    )
    heatmap_colored = cv2.cvtColor(heatmap_colored, cv2.COLOR_BGR2RGB)

    original = np.uint8(original_img_array[0])

    superimposed = cv2.addWeighted(
        original, 0.6,
        heatmap_colored, 0.4,
        0
    )

    superimposed_bgr = cv2.cvtColor(superimposed, cv2.COLOR_RGB2BGR)
    cv2.imwrite(str(output_path), superimposed_bgr)


# --------------------------------------------------
# Routes
# --------------------------------------------------
@app.route("/")
def index():
    return render_template(
        "index.html",
        class_cards=get_class_cards()
    )


@app.route("/predict", methods=["POST"])
def predict():
    if "image" not in request.files:
        return render_template(
            "index.html",
            error="Please upload an image first.",
            class_cards=get_class_cards()
        )

    file = request.files["image"]

    if file.filename == "":
        return render_template(
            "index.html",
            error="No image selected. Please choose a leaf image.",
            class_cards=get_class_cards()
        )

    if not allowed_file(file.filename):
        return render_template(
            "index.html",
            error="Invalid file type. Please upload JPG, JPEG, or PNG image.",
            class_cards=get_class_cards()
        )

    original_filename = secure_filename(file.filename)
    extension = original_filename.rsplit(".", 1)[1].lower()
    unique_name = f"{uuid.uuid4().hex}.{extension}"

    upload_path = UPLOAD_FOLDER / unique_name
    file.save(upload_path)

    uploaded_image_url = url_for("static", filename=f"uploads/{unique_name}")

    # --------------------------------------------------
    # Step 1: Basic image validation
    # --------------------------------------------------
    leaf_validation = validate_leaf_image(upload_path)

    if not leaf_validation["is_valid"]:
        status_info = {
            "status_type": "uncertain",
            "status_title": "Uncertain Prediction",
            "status_title_bn": "অনিশ্চিত ফলাফল",
            "display_prediction": "This is not a clear bean or gourd leaf image",
            "display_prediction_bn": "এটি পরিষ্কার শিম বা লাউ-কুমড়া পাতার ছবি নয়",
            "message": leaf_validation["reason_en"],
            "message_bn": leaf_validation["reason_bn"]
        }

        disease_info = GENERIC_UNSUPPORTED_INFO
        plant_status = get_plant_status(disease_info, "uncertain")
        confidence_explanation = get_confidence_explanation(0, 0, "uncertain")

        prediction_summary = {
            "Model / মডেল": "EfficientNetB0",
            "Input Size / ইনপুট সাইজ": "224 × 224",
            "Predicted Class / শনাক্ত শ্রেণি": "Hidden due to uncertainty",
            "Bangla Name / বাংলা নাম": "অনিশ্চয়তার কারণে দেখানো হয়নি",
            "Final Result / চূড়ান্ত ফলাফল": "Not a clear bean/gourd leaf image",
            "Confidence / আস্থা": "N/A",
            "Status / অবস্থা": "Uncertain Prediction / অনিশ্চিত ফলাফল",
            "Leaf Validation / পাতা যাচাই": f"{leaf_validation['score']}%",
            "Grad-CAM": "Not generated"
        }

        return render_template(
            "result.html",
            uploaded_image=uploaded_image_url,
            gradcam_image=None,
            raw_prediction="Hidden due to uncertainty",
            final_prediction=status_info["display_prediction"],
            final_prediction_bn=status_info["display_prediction_bn"],
            confidence=0,
            top_gap=0,
            status_type=status_info["status_type"],
            status_title=status_info["status_title"],
            status_title_bn=status_info["status_title_bn"],
            message=status_info["message"],
            message_bn=status_info["message_bn"],
            top_predictions=[],
            disease_info=disease_info,
            plant_status=plant_status,
            confidence_explanation=confidence_explanation,
            prediction_summary=prediction_summary,
            show_disease_details=False
        )

    # --------------------------------------------------
    # Step 2: Model prediction
    # --------------------------------------------------
    img_array = preprocess_image(upload_path)
    predicted_class, confidence, top_gap, top_predictions = predict_disease(img_array)
    status_info = get_prediction_status(confidence, top_gap)

    # --------------------------------------------------
    # Step 3: If not reliable, hide disease details
    # --------------------------------------------------
    if status_info["status_type"] != "reliable":
        disease_info = GENERIC_UNSUPPORTED_INFO
        plant_status = get_plant_status(disease_info, "uncertain")
        confidence_explanation = get_confidence_explanation(
            confidence, top_gap, "uncertain"
        )

        prediction_summary = {
            "Model / মডেল": "EfficientNetB0",
            "Input Size / ইনপুট সাইজ": "224 × 224",
            "Predicted Class / শনাক্ত শ্রেণি": "Hidden due to uncertainty",
            "Bangla Name / বাংলা নাম": "অনিশ্চয়তার কারণে দেখানো হয়নি",
            "Final Result / চূড়ান্ত ফলাফল": "Not a clear bean/gourd leaf image",
            "Confidence / আস্থা": f"{round(confidence, 2)}%",
            "Status / অবস্থা": "Uncertain Prediction / অনিশ্চিত ফলাফল",
            "Leaf Validation / পাতা যাচাই": f"{leaf_validation['score']}%",
            "Grad-CAM": "Not generated"
        }

        return render_template(
            "result.html",
            uploaded_image=uploaded_image_url,
            gradcam_image=None,
            raw_prediction="Hidden due to uncertainty",
            final_prediction=status_info["display_prediction"],
            final_prediction_bn=status_info["display_prediction_bn"],
            confidence=round(confidence, 2),
            top_gap=round(top_gap, 2),
            status_type=status_info["status_type"],
            status_title=status_info["status_title"],
            status_title_bn=status_info["status_title_bn"],
            message=status_info["message"],
            message_bn=status_info["message_bn"],
            top_predictions=[],
            disease_info=disease_info,
            plant_status=plant_status,
            confidence_explanation=confidence_explanation,
            prediction_summary=prediction_summary,
            show_disease_details=False
        )

    # --------------------------------------------------
    # Step 4: Reliable prediction only
    # --------------------------------------------------
    disease_info = get_disease_info(predicted_class, status_info["status_type"])
    plant_status = get_plant_status(disease_info, status_info["status_type"])
    confidence_explanation = get_confidence_explanation(
        confidence, top_gap, status_info["status_type"]
    )

    heatmap = make_gradcam(img_array)

    gradcam_url = None
    gradcam_status = "Not generated"

    if heatmap is not None:
        gradcam_filename = f"gradcam_{unique_name.rsplit('.', 1)[0]}.jpg"
        gradcam_path = GRADCAM_FOLDER / gradcam_filename
        overlay_heatmap(img_array, heatmap, gradcam_path)
        gradcam_url = url_for("static", filename=f"gradcam/{gradcam_filename}")
        gradcam_status = "Generated"

    final_prediction = beautify_class_name(predicted_class)
    final_prediction_bn = disease_info["title_bn"]

    prediction_summary = {
        "Model / মডেল": "EfficientNetB0",
        "Input Size / ইনপুট সাইজ": "224 × 224",
        "Predicted Class / শনাক্ত শ্রেণি": beautify_class_name(predicted_class),
        "Bangla Name / বাংলা নাম": disease_info["title_bn"],
        "Final Result / চূড়ান্ত ফলাফল": final_prediction,
        "Confidence / আস্থা": f"{round(confidence, 2)}%",
        "Status / অবস্থা": f"{status_info['status_title']} / {status_info['status_title_bn']}",
        "Leaf Validation / পাতা যাচাই": f"{leaf_validation['score']}%",
        "Grad-CAM": gradcam_status
    }

    return render_template(
        "result.html",
        uploaded_image=uploaded_image_url,
        gradcam_image=gradcam_url,
        raw_prediction=beautify_class_name(predicted_class),
        final_prediction=final_prediction,
        final_prediction_bn=final_prediction_bn,
        confidence=round(confidence, 2),
        top_gap=round(top_gap, 2),
        status_type=status_info["status_type"],
        status_title=status_info["status_title"],
        status_title_bn=status_info["status_title_bn"],
        message=status_info["message"],
        message_bn=status_info["message_bn"],
        top_predictions=top_predictions,
        disease_info=disease_info,
        plant_status=plant_status,
        confidence_explanation=confidence_explanation,
        prediction_summary=prediction_summary,
        show_disease_details=True
    )


@app.route("/performance")
def performance():
    figures_config = [
        {
            "title": "Confusion Matrix",
            "description": "Class-wise prediction distribution of the EfficientNetB0 model.",
            "filename": "confusion_matrix.png"
        },
        {
            "title": "ROC-AUC Curve",
            "description": "Receiver Operating Characteristic and AUC evaluation for model performance.",
            "filename": "roc_auc_curve.png"
        },
        {
            "title": "Training Curve",
            "description": "Training and validation accuracy/loss curve of the selected model.",
            "filename": "training_curve.png"
        }
    ]

    figures = []
    for fig in figures_config:
        file_path = RESULTS_FOLDER / fig["filename"]
        if file_path.exists():
            figures.append({
                "title": fig["title"],
                "description": fig["description"],
                "image_url": url_for("static", filename=f"results/{fig['filename']}")
            })

    model_info = {
        "model_name": "EfficientNetB0",
        "input_size": "224 × 224 × 3",
        "classes": len(CLASS_NAMES),
        "test_accuracy": "99.67%",
        "threshold": "70%",
        "unsupported_limit": "Uncertain below 70%"
    }

    return render_template(
        "performance.html",
        figures=figures,
        model_info=model_info
    )


@app.route("/about")
def about():
    workflow = [
        "Image upload",
        "File validation",
        "Leaf-like image checking",
        "Image resizing to 224 × 224",
        "EfficientNetB0 prediction",
        "Confidence threshold checking",
        "Grad-CAM visualization for reliable predictions",
        "Disease information and recommendation display",
        "Final report view"
    ]

    class_groups = {
        "Bean Classes": [
            "Bean Halo Blight / শিমের হালো ব্লাইট",
            "Bean Healthy / সুস্থ শিম পাতা",
            "Bean No Disease / শিমে রোগ শনাক্ত হয়নি",
            "Bean Yellow Mosaic / শিমের ইয়েলো মোজাইক"
        ],
        "Gourd Classes": [
            "Gourd Blossom Rot / লাউ-কুমড়ার ব্লসম রট",
            "Gourd Downy Mildew / লাউ-কুমড়ার ডাউনি মিলডিউ",
            "Gourd Gray Mold / লাউ-কুমড়ার গ্রে মোল্ড",
            "Gourd Healthy / সুস্থ লাউ-কুমড়া পাতা",
            "Gourd Healthy Leaf / সুস্থ লাউ-কুমড়া পাতা"
        ],
        "General Class": [
            "Bacterial Pathogen / ব্যাকটেরিয়াজনিত রোগ"
        ]
    }

    limitations = [
        "The system is trained only on selected bean and gourd crop classes.",
        "Very blurry, dark, incomplete, or unrelated images may produce uncertain predictions.",
        "The system provides decision support and should not replace expert agricultural diagnosis.",
        "The current model does not include a separately trained unknown/non-bean-gourd class.",
        "Field conditions such as lighting, background, and camera quality may affect prediction reliability."
    ]

    future_work = [
        "Add an Unknown or Non-Bean-Gourd class for stronger image rejection.",
        "Add prediction history using a database.",
        "Add farmer-friendly multilingual disease guidance.",
        "Deploy the system online for public access.",
        "Convert the trained model into TensorFlow Lite for mobile deployment.",
        "Add treatment recommendation support based on local agricultural guidelines."
    ]

    return render_template(
        "about.html",
        classes=[beautify_class_name(c) for c in CLASS_NAMES],
        workflow=workflow,
        class_groups=class_groups,
        limitations=limitations,
        future_work=future_work
    )


# --------------------------------------------------
# Run Flask App
# --------------------------------------------------
@app.route("/manifest.json")
def manifest():
    return send_from_directory(
        str(BASE_DIR / "static"),
        "manifest.json",
        mimetype="application/manifest+json"
    )


@app.route("/service-worker.js")
def service_worker():
    response = send_from_directory(
        str(BASE_DIR / "static"),
        "service-worker.js",
        mimetype="application/javascript"
    )
    response.headers["Cache-Control"] = "no-cache"
    return response
if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True, use_reloader=False)