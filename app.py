import json
import os
import uuid
from pathlib import Path

import cv2
import numpy as np
import tensorflow as tf
from flask import Flask, render_template, request, url_for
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

UPLOAD_FOLDER.mkdir(parents=True, exist_ok=True)
GRADCAM_FOLDER.mkdir(parents=True, exist_ok=True)
RESULTS_FOLDER.mkdir(parents=True, exist_ok=True)

app.config["UPLOAD_FOLDER"] = str(UPLOAD_FOLDER)
app.config["GRADCAM_FOLDER"] = str(GRADCAM_FOLDER)
app.config["MAX_CONTENT_LENGTH"] = 10 * 1024 * 1024  # 10 MB maximum upload size

ALLOWED_EXTENSIONS = {"jpg", "jpeg", "png"}

IMG_SIZE = (224, 224)

# Confidence logic
RELIABLE_THRESHOLD = 70.0
UNSUPPORTED_THRESHOLD = 40.0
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
# Helper Functions
# --------------------------------------------------
def beautify_class_name(class_name):
    return class_name.replace("_", " ")


def allowed_file(filename):
    return "." in filename and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS


def preprocess_image(image_path):
    """
    The EfficientNetB0 model was trained without external rescale=1./255.
    The saved model already contains EfficientNet preprocessing internally.
    So here we only convert to RGB, resize to 224x224, and add batch dimension.
    """
    img = Image.open(image_path).convert("RGB")
    img = img.resize(IMG_SIZE)

    img_array = np.array(img).astype(np.float32)
    img_array = np.expand_dims(img_array, axis=0)

    return img_array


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
        top_predictions.append({
            "class_name": CLASS_NAMES[idx],
            "display_name": beautify_class_name(CLASS_NAMES[idx]),
            "confidence": round(float(predictions[idx] * 100), 2)
        })

    return predicted_class, confidence, top_gap, top_predictions


def get_prediction_status(confidence, top_gap):
    """
    Final website logic:

    confidence >= 70%  -> Reliable Prediction
    40% to 69%         -> Uncertain Prediction
    confidence < 40%   -> Unsupported / Not clear bean-gourd leaf image
    top gap < 15%      -> Ambiguous Prediction
    """
    if confidence < UNSUPPORTED_THRESHOLD:
        return {
            "status_type": "unsupported",
            "status_title": "Unsupported Image",
            "display_prediction": "Not a clear bean or gourd leaf",
            "message": "This image does not appear to be a clear bean or gourd leaf image. Please upload a proper bean or gourd leaf image."
        }

    if confidence < RELIABLE_THRESHOLD:
        return {
            "status_type": "uncertain",
            "status_title": "Uncertain Prediction",
            "display_prediction": "Uncertain prediction",
            "message": "The model confidence is low. Please upload a clearer bean or gourd leaf image."
        }

    if top_gap < AMBIGUOUS_GAP_THRESHOLD:
        return {
            "status_type": "ambiguous",
            "status_title": "Ambiguous Prediction",
            "display_prediction": "Ambiguous prediction",
            "message": "The model found multiple similar possibilities. Please upload a clearer leaf image for a more reliable result."
        }

    return {
        "status_type": "reliable",
        "status_title": "Reliable Prediction",
        "display_prediction": None,
        "message": "Prediction completed successfully."
    }


def make_gradcam(img_array):
    """
    Robust Grad-CAM for nested EfficientNetB0 model.

    Your model structure:
    input -> efficientnetb0 -> global_average_pooling2d -> dense layers -> output

    Target layer:
    efficientnetb0 -> top_conv
    """
    try:
        base_model = model.get_layer("efficientnetb0")
        last_conv_layer = base_model.get_layer("top_conv")

        # EfficientNetB0 input to top_conv output
        last_conv_layer_model = tf.keras.models.Model(
            inputs=base_model.input,
            outputs=last_conv_layer.output
        )

        # Classifier head after efficientnetb0
        classifier_input = tf.keras.Input(shape=last_conv_layer.output.shape[1:])
        x = classifier_input

        start_classifier = False
        for layer in model.layers:
            if layer.name == "efficientnetb0":
                start_classifier = True
                continue

            if start_classifier:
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
    """
    Same overlay style as your Colab Grad-CAM:
    original image = 60%
    heatmap        = 40%
    colormap       = JET
    """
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
        classes=[beautify_class_name(c) for c in CLASS_NAMES]
    )


@app.route("/predict", methods=["POST"])
def predict():
    if "image" not in request.files:
        return render_template(
            "index.html",
            error="Please upload an image first.",
            classes=[beautify_class_name(c) for c in CLASS_NAMES]
        )

    file = request.files["image"]

    if file.filename == "":
        return render_template(
            "index.html",
            error="No image selected. Please choose a leaf image.",
            classes=[beautify_class_name(c) for c in CLASS_NAMES]
        )

    if not allowed_file(file.filename):
        return render_template(
            "index.html",
            error="Invalid file type. Please upload JPG, JPEG, or PNG image.",
            classes=[beautify_class_name(c) for c in CLASS_NAMES]
        )

    original_filename = secure_filename(file.filename)
    extension = original_filename.rsplit(".", 1)[1].lower()
    unique_name = f"{uuid.uuid4().hex}.{extension}"

    upload_path = UPLOAD_FOLDER / unique_name
    file.save(upload_path)

    img_array = preprocess_image(upload_path)

    predicted_class, confidence, top_gap, top_predictions = predict_disease(img_array)
    status_info = get_prediction_status(confidence, top_gap)

    # Grad-CAM generation
    heatmap = make_gradcam(img_array)

    gradcam_url = None
    if heatmap is not None:
        gradcam_filename = f"gradcam_{unique_name.rsplit('.', 1)[0]}.jpg"
        gradcam_path = GRADCAM_FOLDER / gradcam_filename
        overlay_heatmap(img_array, heatmap, gradcam_path)
        gradcam_url = url_for("static", filename=f"gradcam/{gradcam_filename}")

    uploaded_image_url = url_for("static", filename=f"uploads/{unique_name}")

    final_prediction = status_info["display_prediction"]
    if final_prediction is None:
        final_prediction = beautify_class_name(predicted_class)

    return render_template(
        "result.html",
        uploaded_image=uploaded_image_url,
        gradcam_image=gradcam_url,
        raw_prediction=beautify_class_name(predicted_class),
        final_prediction=final_prediction,
        confidence=round(confidence, 2),
        top_gap=round(top_gap, 2),
        status_type=status_info["status_type"],
        status_title=status_info["status_title"],
        message=status_info["message"],
        top_predictions=top_predictions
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
        "unsupported_limit": "40%"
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
        "Image resizing to 224 × 224",
        "EfficientNetB0 prediction",
        "Confidence threshold checking",
        "Grad-CAM visualization",
        "Final disease result"
    ]

    return render_template(
        "about.html",
        classes=[beautify_class_name(c) for c in CLASS_NAMES],
        workflow=workflow
    )


# --------------------------------------------------
# Run Flask App
# --------------------------------------------------
if __name__ == "__main__":
    app.run(debug=True, use_reloader=False)