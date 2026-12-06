import os
import io
import time
import base64
from datetime import datetime
from typing import Optional
from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from PIL import Image
import numpy as np
import matplotlib

# Suppress TF logs
os.environ["TF_CPP_MIN_LOG_LEVEL"] = "2"
import tensorflow as tf

app = FastAPI(
    title="PneumoScan AI - Medical Diagnostic API",
    description="Deep Learning API for Chest X-Ray Pneumonia Detection with Grad-CAM Explainable AI",
    version="2.1.0"
)

# Enable CORS for React frontend (Vite port 5173, 3000, etc.)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

MODEL_PATH = "improved_cnn_model.h5"
model = None
grad_model = None

# Load model & build Grad-CAM feature extractor
try:
    if os.path.exists(MODEL_PATH):
        model = tf.keras.models.load_model(MODEL_PATH)
        print(f"✅ Deep Learning Model loaded successfully from {MODEL_PATH}")

        # Setup Grad-CAM extractor targeting the final Conv2D layer 'Conv_1'
        last_conv_layer = "Conv_1"
        grad_model = tf.keras.models.Model(
            inputs=model.inputs,
            outputs=[model.get_layer(last_conv_layer).output, model.output]
        )
        print(f"✅ Grad-CAM feature extractor initialized targeting '{last_conv_layer}'")
    else:
        print(f"⚠️ Model file '{MODEL_PATH}' not found!")
except Exception as e:
    print(f"❌ Error loading model: {e}")

if os.path.exists("screenshots"):
    app.mount("/screenshots", StaticFiles(directory="screenshots"), name="screenshots")

SAMPLE_DIR = "sample_images"

def compute_gradcam(orig_pil_img, img_tensor):
    """
    Computes Gradient-weighted Class Activation Mapping (Grad-CAM)
    and returns base64 encoded heatmap overlay and pure heatmap.
    """
    if grad_model is None:
        return None, None

    try:
        with tf.GradientTape() as tape:
            conv_outputs, predictions = grad_model(img_tensor)
            loss = predictions[0][0]

        grads = tape.gradient(loss, conv_outputs)
        pooled_grads = tf.reduce_mean(grads, axis=(0, 1, 2))

        conv_outputs = conv_outputs[0]
        heatmap = conv_outputs @ pooled_grads[..., tf.newaxis]
        heatmap = tf.squeeze(heatmap)

        # Normalize heatmap between 0 and 1
        heatmap = tf.maximum(heatmap, 0) / (tf.math.reduce_max(heatmap) + 1e-10)
        heatmap_np = heatmap.numpy()

        # Apply Jet Colormap
        cmap = matplotlib.colormaps['jet']
        jet_colors = cmap(np.arange(256))[:, :3]
        jet_heatmap_arr = jet_colors[np.uint8(255 * heatmap_np)]
        
        # Resize to original resolution
        jet_heatmap = Image.fromarray(np.uint8(jet_heatmap_arr * 255)).resize(
            orig_pil_img.size, Image.Resampling.BILINEAR
        )

        orig_rgb = orig_pil_img.convert("RGB")
        overlay = Image.blend(orig_rgb, jet_heatmap, alpha=0.45)

        # Base64 encodings
        buf_overlay = io.BytesIO()
        overlay.save(buf_overlay, format="JPEG", quality=88)
        overlay_b64 = "data:image/jpeg;base64," + base64.b64encode(buf_overlay.getvalue()).decode("utf-8")

        buf_pure = io.BytesIO()
        jet_heatmap.save(buf_pure, format="JPEG", quality=88)
        pure_b64 = "data:image/jpeg;base64," + base64.b64encode(buf_pure.getvalue()).decode("utf-8")

        return overlay_b64, pure_b64
    except Exception as e:
        print(f"Warning: Grad-CAM generation error: {e}")
        return None, None

@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "model_loaded": model is not None,
        "gradcam_supported": grad_model is not None,
        "model_path": MODEL_PATH,
        "model_architecture": "MobileNetV2 (Class-Balanced Transfer Learning)",
        "roc_auc_score": "0.9502",
        "test_accuracy": "87.50%",
        "timestamp": datetime.now().isoformat()
    }

@app.get("/api/samples")
def get_sample_images():
    if not os.path.exists(SAMPLE_DIR):
        return []

    samples = []
    files = sorted(os.listdir(SAMPLE_DIR))
    for idx, f in enumerate(files):
        if not f.lower().endswith(('.jpg', '.jpeg', '.png')):
            continue
        is_pneumonia = "pneumonia" in f.lower()
        samples.append({
            "id": f"sample_{idx + 1}",
            "filename": f,
            "title": f"Sample X-Ray #{idx + 1}",
            "type": "PNEUMONIA" if is_pneumonia else "NORMAL",
            "url": f"/api/sample/{f}"
        })
    return samples

@app.get("/api/sample/{filename}")
def serve_sample_image(filename: str):
    file_path = os.path.join(SAMPLE_DIR, filename)
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="Sample image not found")
    return FileResponse(file_path)

@app.get("/api/metrics")
def get_metrics():
    plots = {
        "accuracy_plot": "/screenshots/training-accuracy.png" if os.path.exists("screenshots/training-accuracy.png") else None,
        "loss_plot": "/screenshots/training-loss.png" if os.path.exists("screenshots/training-loss.png") else None,
        "confusion_matrix": "/screenshots/confusion-matrix.png" if os.path.exists("screenshots/confusion-matrix.png") else None,
    }
    return {
        "test_accuracy": 87.50,
        "roc_auc": 0.9502,
        "test_loss": 0.2828,
        "recall_pneumonia": 93.0,
        "recall_normal": 79.0,
        "precision_normal": 87.0,
        "precision_pneumonia": 88.0,
        "plots": plots
    }

@app.post("/api/predict")
async def predict_xray(file: UploadFile = File(...)):
    if model is None:
        raise HTTPException(
            status_code=503,
            detail="Model is not loaded. Please train the model first with 'python train.py'."
        )

    valid_extensions = [".jpg", ".jpeg", ".png", ".webp"]
    ext = os.path.splitext(file.filename or "")[1].lower()
    if ext not in valid_extensions:
        raise HTTPException(status_code=400, detail="Invalid image format. Supported formats: JPG, JPEG, PNG, WEBP.")

    try:
        content = await file.read()
        orig_img = Image.open(io.BytesIO(content))
        
        # Preprocessing: resize to (150, 150)
        img_resized = orig_img.resize((150, 150))
        img_array = np.array(img_resized, dtype=np.float32)

        if len(img_array.shape) == 2:
            img_array = np.stack((img_array,) * 3, axis=-1)
        elif img_array.shape[2] == 4:
            img_array = img_array[:, :, :3]

        img_array = img_array / 255.0
        img_tensor = np.expand_dims(img_array, axis=0)

        # Run Prediction
        start_time = time.time()
        raw_pred = float(model.predict(img_tensor, verbose=0)[0][0])
        inference_time_ms = round((time.time() - start_time) * 1000, 2)

        is_pneumonia = raw_pred > 0.5
        prob_pneumonia = round(raw_pred, 4)
        prob_normal = round(1.0 - raw_pred, 4)

        # Generate Grad-CAM Heatmap
        gradcam_overlay, gradcam_pure = compute_gradcam(orig_img, img_tensor)

        if is_pneumonia:
            prediction = "PNEUMONIA"
            confidence = round(prob_pneumonia * 100, 2)
            risk_level = "High" if confidence > 85 else "Moderate"
            summary = (
                "Radiographic evidence indicates opacity and consolidation patterns "
                "consistent with pulmonary infection (Pneumonia). Heatmap highlights the focus of infiltration."
            )
            recommendations = [
                "Urgent clinical correlation by a pulmonologist/radiologist recommended.",
                "Review complete blood count (CBC) and inflammatory markers (CRP/ESR).",
                "Assess oxygen saturation levels (SpO2) and respiratory vitals.",
                "Consider high-resolution CT (HRCT) scan if clinical symptoms persist."
            ]
        else:
            prediction = "NORMAL"
            confidence = round(prob_normal * 100, 2)
            risk_level = "Low"
            summary = (
                "Chest radiograph demonstrates clear lung parenchyma without visible "
                "infiltrates, pleural effusion, or acute consolidations."
            )
            recommendations = [
                "No acute radiographic signs of pneumonia detected.",
                "Continue routine clinical observation if symptomatic.",
                "Repeat imaging in 7-10 days only if symptoms worsen or persist."
            ]

        return {
            "filename": file.filename,
            "prediction": prediction,
            "confidence": confidence,
            "inference_time_ms": inference_time_ms,
            "probabilities": {
                "PNEUMONIA": prob_pneumonia,
                "NORMAL": prob_normal
            },
            "risk_level": risk_level,
            "summary": summary,
            "recommendations": recommendations,
            "heatmap_overlay": gradcam_overlay,
            "pure_heatmap": gradcam_pure,
            "timestamp": datetime.now().strftime("%d %b %Y, %I:%M %p"),
            "disclaimer": "This AI assessment is an investigational assistive tool. It does not substitute clinical diagnosis by a licensed healthcare provider."
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Inference error: {str(e)}")

# Mount React frontend for production serving
if os.path.exists("frontend/dist"):
    app.mount("/", StaticFiles(directory="frontend/dist", html=True), name="frontend")

if __name__ == "__main__":
    import uvicorn
    print("🚀 Starting PneumoScan AI API Server at http://127.0.0.1:8000 ...")
    uvicorn.run("server:app", host="127.0.0.1", port=8000, reload=False)
