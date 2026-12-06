import os
os.environ["GRADIO_ANALYTICS_ENABLED"] = "False"

import gradio as gr
import numpy as np
from PIL import Image

MODEL_PATH = "improved_cnn_model.h5"
model = None

# Load model if available
if os.path.exists(MODEL_PATH):
    import tensorflow as tf
    try:
        model = tf.keras.models.load_model(MODEL_PATH)
        print(f"Model loaded successfully from {MODEL_PATH}")
    except Exception as e:
        print(f"Error loading model: {e}")
else:
    print(f"Model file '{MODEL_PATH}' not found. Please train the model first by running `python train.py`.")

def predict_pneumonia(img):
    if img is None:
        return None, "Please upload a chest X-Ray image."

    if model is None:
        return None, (
            "⚠️ Trained model ('improved_cnn_model.h5') not found!\n\n"
            "Please train the model first using:\n"
            "  python train.py\n"
        )

    # Re-verify and resize the image to match model input (150x150)
    img_resized = img.resize((150, 150))
    img_array = np.array(img_resized, dtype=np.float32)

    # Handle grayscale or 4-channel images
    if len(img_array.shape) == 2:
        img_array = np.stack((img_array,) * 3, axis=-1)
    elif img_array.shape[2] == 4:
        img_array = img_array[:, :, :3]

    # Normalize pixel values
    img_array = img_array / 255.0

    # Expand dimensions to fit (1, 150, 150, 3)
    img_array = np.expand_dims(img_array, axis=0)

    # Perform prediction
    prob_pneumonia = float(model.predict(img_array, verbose=0)[0][0])
    prob_normal = 1.0 - prob_pneumonia

    confidences = {
        "PNEUMONIA": prob_pneumonia,
        "NORMAL": prob_normal
    }

    if prob_pneumonia > 0.5:
        details = (
            f"🔴 DIAGNOSIS: PNEUMONIA DETECTED\n"
            f"• Confidence: {prob_pneumonia * 100:.2f}%\n"
            f"• Model Status: High probability of pneumonia consolidation patterns.\n\n"
            f"⚠️ Medical Disclaimer: This AI system is for educational/research purposes. "
            f"Always consult a qualified radiologist or physician for clinical diagnosis."
        )
    else:
        details = (
            f"🟢 DIAGNOSIS: NORMAL (CLEAR)\n"
            f"• Confidence: {prob_normal * 100:.2f}%\n"
            f"• Model Status: Radiograph appears clear of typical pneumonia patterns.\n\n"
            f"⚠️ Medical Disclaimer: This AI system is for educational/research purposes. "
            f"Always consult a qualified radiologist or physician for clinical diagnosis."
        )

    return confidences, details

# Load sample image paths for quick testing
sample_dir = "sample_images"
sample_files = []
if os.path.exists(sample_dir):
    sample_files = [
        [os.path.join(sample_dir, f)]
        for f in os.listdir(sample_dir)
        if f.lower().endswith(('.jpg', '.jpeg', '.png'))
    ]

# Custom Gradio Blocks / Interface
interface = gr.Interface(
    fn=predict_pneumonia,
    inputs=gr.Image(type="pil", label="Upload Chest X-Ray"),
    outputs=[
        gr.Label(num_top_classes=2, label="Prediction Probabilities"),
        gr.Textbox(label="Diagnostic Assessment", lines=6)
    ],
    examples=sample_files if sample_files else None,
    cache_examples=False,
    title="🫁 Smart Chest X-Ray Pneumonia Detection System",
    description="Upload a patient's chest X-ray image (or select one of the sample images below) to detect pneumonia using a fine-tuned MobileNetV2 Deep Learning model."
)

if __name__ == "__main__":
    print("Starting Gradio server...")
    interface.launch(inbrowser=True)
