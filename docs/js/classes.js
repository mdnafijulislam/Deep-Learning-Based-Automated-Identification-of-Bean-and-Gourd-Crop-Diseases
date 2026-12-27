// The ten classes in the order of the model's outputs. `id` is the folder name in the dataset (doi:10.17632/w63d7xnrj5).
// Advice is general crop hygiene from extension fact sheets (listed on the About page). No pesticide is recommended.

/** Below this probability the app says it is not sure: the 5th percentile of the validation images' top probability,
 *  so that 95% of the validation photos pass (webapp_tools/threshold.py). */
export const THRESHOLD = 0.68;

export const CLASSES = [
  {
    id: "Bacterial_Pathogen", crop: "bean", part: "pod", healthy: false,
    name: { en: "Bean bacterial pathogen", bn: "শিমের ব্যাকটেরিয়াজনিত রোগ" },
    look: { en: "Brown spots, wet rot or mould on the pod.", bn: "শিমের গায়ে বাদামি দাগ, ভেজা পচন বা ছাতা।" },
    note: { en: "The name comes from the source dataset. The germ behind it was not confirmed in a laboratory.", bn: "নামটা মূল dataset থেকে নেওয়া। কোন জীবাণু দায়ী, তা পরীক্ষাগারে নিশ্চিত করা হয়নি।" },
    advice: {
      en: ["Pick and remove the affected pods. Do not leave them in the field.", "Do not work among the plants while they are wet.", "Water at the base of the plant, not over it.", "Do not keep seed from affected pods."],
      bn: ["আক্রান্ত শিম তুলে সরিয়ে ফেলুন, ক্ষেতে ফেলে রাখবেন না।", "গাছ ভেজা থাকলে ক্ষেতে কাজ করবেন না।", "গাছের ওপর নয়, গোড়ায় পানি দিন।", "আক্রান্ত শিম থেকে বীজ রাখবেন না।"],
    },
  },
  {
    id: "Bean_Halo_Blight", crop: "bean", part: "leaf", healthy: false,
    name: { en: "Bean halo blight", bn: "শিমের হ্যালো ব্লাইট" },
    look: { en: "Water-soaked spots that turn into brown, dead patches, often with a yellow ring.", bn: "পানিভেজা দাগ, পরে বাদামি হয়ে শুকিয়ে যায়; চারপাশে প্রায়ই হলুদ বলয় থাকে।" },
    advice: {
      en: ["Remove badly spotted leaves and clear old bean plants after harvest.", "Do not walk or work in the field while leaves are wet.", "Water at the base of the plant, not over the leaves.", "Next season use clean seed and, if you can, another crop on this plot."],
      bn: ["বেশি দাগওয়ালা পাতা তুলে ফেলুন, ফসল শেষে পুরোনো শিম গাছ সরিয়ে দিন।", "পাতা ভেজা থাকলে ক্ষেতে হাঁটাচলা বা কাজ করবেন না।", "পাতার ওপর নয়, গোড়ায় পানি দিন।", "পরের মৌসুমে রোগমুক্ত বীজ নিন, সম্ভব হলে এই জমিতে অন্য ফসল করুন।"],
    },
  },
  {
    id: "Bean_Healthy", crop: "bean", part: "leaf", healthy: true,
    name: { en: "Healthy bean leaf", bn: "সুস্থ শিম পাতা" },
    look: { en: "Even green leaf without spots or yellow patches.", bn: "সমান সবুজ পাতা, দাগ বা হলুদ ছোপ নেই।" },
  },
  {
    id: "Bean_No_Disease", crop: "bean", part: "pod", healthy: true,
    name: { en: "Healthy bean pod", bn: "সুস্থ শিম" },
    look: { en: "Clean pod without spots or rot.", bn: "পরিষ্কার শিম, দাগ বা পচন নেই।" },
  },
  {
    id: "Bean_Yellow_Mosaic", crop: "bean", part: "leaf", healthy: false,
    name: { en: "Bean yellow mosaic", bn: "শিমের হলুদ মোজাইক" },
    look: { en: "Bright yellow and green patches mixed over the leaf.", bn: "পাতাজুড়ে উজ্জ্বল হলুদ ও সবুজ ছোপ মেশানো।" },
    advice: {
      en: ["Pull out badly affected plants early; a sick plant does not recover.", "Look under the leaves for whiteflies and aphids, which can spread such viruses.", "Keep the field and its edges free of weeds.", "Do not keep seed from affected plants."],
      bn: ["বেশি আক্রান্ত গাছ শুরুতেই তুলে ফেলুন; আক্রান্ত গাছ আর সেরে ওঠে না।", "পাতার নিচে সাদা মাছি ও জাব পোকা আছে কি না দেখুন, এরা এমন ভাইরাস ছড়াতে পারে।", "ক্ষেত ও আইল আগাছামুক্ত রাখুন।", "আক্রান্ত গাছ থেকে বীজ রাখবেন না।"],
    },
  },
  {
    id: "Gourd_Blossom_Rot", crop: "gourd", part: "fruit", healthy: false,
    name: { en: "Gourd blossom rot", bn: "লাউয়ের আগা পচা" },
    look: { en: "Soft, sunken brown rot that starts at the flower end of the fruit.", bn: "লাউয়ের ফুলের দিকের মাথা থেকে শুরু হওয়া নরম, বসে যাওয়া বাদামি পচন।" },
    advice: {
      en: ["Remove the rotten fruit.", "Water evenly. Avoid letting the soil dry out and then flooding it.", "Cover the soil with straw to hold moisture.", "Avoid too much urea and fresh manure. Ask about a soil test for calcium and pH."],
      bn: ["পচা লাউ সরিয়ে ফেলুন।", "নিয়মিত সমান পানি দিন; একবার শুকিয়ে আবার বেশি পানি দেবেন না।", "মাটির রস ধরে রাখতে খড় বিছিয়ে দিন।", "বেশি ইউরিয়া ও কাঁচা গোবর এড়িয়ে চলুন। মাটির ক্যালসিয়াম ও pH পরীক্ষার কথা জিজ্ঞেস করুন।"],
    },
  },
  {
    id: "Gourd_Downy_Mildew", crop: "gourd", part: "leaf", healthy: false,
    name: { en: "Gourd downy mildew", bn: "লাউয়ের ডাউনি মিলডিউ" },
    look: { en: "Yellow, angular spots on top of the leaf; grey-purple fuzz may grow underneath.", bn: "পাতার ওপরে কোনাকুনি হলুদ দাগ; নিচে ধূসর-বেগুনি আস্তরণ থাকতে পারে।" },
    advice: {
      en: ["Remove leaves with many spots and take them out of the field.", "Raise the vine on a frame so that air moves through it.", "Water at the base, early in the day, so leaves dry quickly.", "Act early. It spreads fast in cool, damp weather."],
      bn: ["বেশি দাগওয়ালা পাতা তুলে ক্ষেতের বাইরে নিয়ে যান।", "মাচায় তুলে দিন, যাতে বাতাস চলাচল করে।", "সকালে গোড়ায় পানি দিন, যাতে পাতা তাড়াতাড়ি শুকায়।", "শুরুতেই ব্যবস্থা নিন। ঠান্ডা, স্যাঁতসেঁতে আবহাওয়ায় এটা দ্রুত ছড়ায়।"],
    },
  },
  {
    id: "Gourd_Gray_Mold", crop: "gourd", part: "leaf", healthy: false,
    name: { en: "Gourd gray mold", bn: "লাউ পাতার ধূসর ছাতা রোগ" },
    look: { en: "Brown, drying edges and patches, sometimes with grey mould.", bn: "পাতার কিনারা ও মাঝে বাদামি, শুকিয়ে আসা ছোপ, কখনো ধূসর ছাতা।" },
    note: { en: "Named by its appearance. The fungus was not confirmed in a laboratory.", bn: "চেহারা দেখে নাম দেওয়া। ছত্রাকটি পরীক্ষাগারে নিশ্চিত করা হয়নি।" },
    advice: {
      en: ["Remove affected leaves, old flowers and fallen plant parts.", "Thin crowded vines so that air moves through them.", "Water at the base, not over the leaves.", "Handle sick plants last and wash your hands and tools."],
      bn: ["আক্রান্ত পাতা, শুকনো ফুল ও ঝরে পড়া অংশ সরিয়ে ফেলুন।", "ঘন লতা পাতলা করে দিন, যাতে বাতাস চলাচল করে।", "পাতার ওপর নয়, গোড়ায় পানি দিন।", "আক্রান্ত গাছে সবার শেষে হাত দিন, পরে হাত ও যন্ত্রপাতি ধুয়ে নিন।"],
    },
  },
  {
    id: "Gourd_Healthy", crop: "gourd", part: "fruit", healthy: true,
    name: { en: "Healthy gourd fruit", bn: "সুস্থ লাউ" },
    look: { en: "Smooth, pale green fruit without rot.", bn: "মসৃণ, হালকা সবুজ লাউ, পচন নেই।" },
  },
  {
    id: "Gourd_Healthy_Leaf", crop: "gourd", part: "leaf", healthy: true,
    name: { en: "Healthy gourd leaf", bn: "সুস্থ লাউ পাতা" },
    look: { en: "Even green leaf without spots.", bn: "সমান সবুজ পাতা, দাগ নেই।" },
  },
];

export const HEALTHY_ADVICE = {
  en: ["Nothing to treat now. Look at the plants again in a week.", "Check both sides of the leaves, above all after rain."],
  bn: ["এখন কিছু করার দরকার নেই। এক সপ্তাহ পর আবার দেখুন।", "পাতার দুই পিঠই দেখুন, বিশেষ করে বৃষ্টির পরে।"],
};
