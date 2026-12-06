# 🫁 PneumoScan AI — Clinical Chest X-Ray Pneumonia Detection System

Please refer to the main **[README.md](README.md)** for comprehensive documentation, system architecture, benchmark metrics, API endpoints, and setup guides.

---

## ⚡ Quick Summary

- **Architecture:** MobileNetV2 Transfer Learning with Balanced Class Weighting
- **Explainability:** Real-time Grad-CAM Infection Localization Heatmaps
- **Benchmark:** 87.50% Test Accuracy, 0.9502 ROC-AUC Score, 93.0% Pneumonia Recall
- **Frontend:** React 19 + Tailwind CSS Clinical Medical Dashboard
- **Backend:** FastAPI REST API (Single-port deployment on port 8000)
- **Dataset Split:** 71.5% Train (4,173) / 17.9% Val (1,043) / 10.7% Test (624)

### How to Run:
Double-click `run_dashboard.bat` or run in terminal:
```powershell
.\.venv\Scripts\python.exe server.py
```
Then visit: **http://127.0.0.1:8000**
