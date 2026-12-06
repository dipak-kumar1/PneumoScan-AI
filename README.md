# 🫁 PneumoScan AI — Clinical Chest X-Ray Pneumonia Detection System

[![Python Version](https://img.shields.io/badge/Python-3.13-3776AB.svg?logo=python&logoColor=white)](https://www.python.org/)
[![TensorFlow](https://img.shields.io/badge/TensorFlow-2.21-FF6F00.svg?logo=tensorflow&logoColor=white)](https://www.tensorflow.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.165-009688.svg?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/React-19-61DAFB.svg?logo=react&logoColor=black)](https://react.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-38B2AC.svg?logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![ROC-AUC](https://img.shields.io/badge/ROC--AUC-0.9502-10B981.svg)](https://github.com/)
[![License](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

---

## ⚡ Quick Summary (TL;DR)

> **PneumoScan AI** is an enterprise-grade medical imaging platform that detects **Pneumonia in Chest X-Ray (PA/AP) radiographs** using deep transfer learning and provides visual clinical explainability via **Grad-CAM heatmaps**, served through a full-stack **React + FastAPI** diagnostic workstation.

| Dimension | Details |
| :--- | :--- |
| 🎯 **Primary Purpose** | Instant triage and secondary opinion assistance for bacterial & viral pneumonia in chest radiographs. |
| 🧠 **Core Model** | **MobileNetV2** (ImageNet transfer learning) with inverted residual bottleneck blocks + custom classification head. |
| ⚖️ **Data Imbalance Solution** | Dynamic **Balanced Class Weights** (`NORMAL: 1.945x`, `PNEUMONIA: 0.673x`) eliminating false-negative bias. |
| 📊 **Key Verified Metrics** | **87.50% Test Accuracy**, **0.9502 ROC-AUC**, **93.0% Pneumonia Recall**, **87.0% Precision** on 624 unseen test scans. |
| 🔬 **Explainable AI (XAI)** | Real-time **Grad-CAM** overlay generated from layer `Conv_1` with Jet colormap projection directly onto lung opacities. |
| 💻 **Full-Stack Application** | **FastAPI** backend (port 8000) hosting REST endpoints and serving a production **React 19 + Tailwind CSS v4** dashboard. |
| 🛠️ **Clinical Tools** | DICOM-style LUT Invert, 80%–200% Zoom/Pan, Side-by-Side comparison, Opacity slider, and **One-Click Printable Radiology Reports**. |
| 🚀 **How to Run** | Run `run_dashboard.bat` (Windows) OR execute `python server.py` in terminal and visit **`http://127.0.0.1:8000`**. |

---

# 📖 Comprehensive Project Documentation & Engineering Guide

---

## 1. 🏥 Clinical Context & Problem Statement

Pneumonia remains one of the leading infectious causes of mortality worldwide, claiming millions of lives annually across pediatric and geriatric demographics. Diagnosis relies predominantly on **Chest Radiography (CXR)**. 

### Diagnostic Challenges:
- **Visual Subtlety:** Early pulmonary consolidations, interstitial infiltrates, and patchy ground-glass opacities can be extremely subtle and easily overlooked under high patient volumes.
- **Radiologist Fatigue & Shortage:** High-throughput emergency departments and resource-constrained clinics often experience delayed turnaround times for chest radiograph reviews.
- **Severe Class Imbalance in Datasets:** Real-world and public medical datasets commonly contain 3 to 4 times more pathological cases than normal scans, causing unweighted neural networks to default to predicting pneumonia while failing to reliably identify healthy lungs.

**PneumoScan AI** solves these hurdles by providing a high-sensitivity (93.0% recall), explainable deep learning pipeline integrated directly into an interactive radiologist desktop dashboard.

---

## 2. 📂 Dataset Architecture & Preprocessing

The system utilizes the landmark **Chest X-Ray Images (Pneumonia)** benchmark (Kermany et al., Kaggle: `paultimothymooney/chest-xray-pneumonia`), comprising **5,840 high-resolution anterior-posterior (AP) and posterior-anterior (PA) chest radiographs**.

### Split Distribution

| Cohort | Image Count | Percentage (%) | Purpose |
| :--- | :---: | :---: | :--- |
| 🏋️ **Training Set** | **4,173** | **71.46% (~71.5%)** | Primary feature extraction, gradient descent, weight updates |
| 🔍 **Validation Set** | **1,043** | **17.86% (~18.0%)** | Hyperparameter tuning, EarlyStopping, ReduceLROnPlateau monitoring |
| 🧪 **Test Set (Unseen)** | **624** | **10.68% (~10.5%)** | Strict, unbiased clinical evaluation on unaugmented scans |
| 📊 **Total Dataset** | **5,840** | **100.0%** | Standardized Kermany et al. cohort |

```text
Dataset Distribution (5,840 Scans Total)
├── Train: 4,173 images (71.5%) ──────────────────────────────► [Data Augmentation]
├── Val:   1,043 images (18.0%) ──────────────────────────────► [EarlyStopping / Loss Check]
└── Test:    624 images (10.5%) ──────────────────────────────► [Final Benchmark Evaluation]
```

### Addressing Class Imbalance with Dynamic Weights

In the raw training split, there are **3,100 Pneumonia scans** versus **1,073 Normal scans** (~3:1 ratio). To prevent the loss function from being dominated by the pneumonia majority class, we calculate and inject **balanced class weights**:

$$w_c = \frac{N_{\text{total}}}{2 \times N_c}$$

- **Class 0 (NORMAL):** `1.945x` multiplier (heavily penalizes misclassifying healthy lungs)
- **Class 1 (PNEUMONIA):** `0.673x` multiplier (balances total gradient contribution)

### Data Preprocessing & Augmentation Pipeline

Scans are standardized via the following pipeline during training:
1. **Resolution Normalization:** Resized to standard $150 \times 150 \times 3$ input tensors.
2. **Intensity Rescaling:** Pixel intensities mapped from $[0, 255]$ to floating-point $[0.0, 1.0]$.
3. **Stochastic Augmentations:**
   - Random Rotation: $\pm 15^\circ$
   - Width & Height Shifts: $10\%$
   - Shear Transformation: factor of $0.2$
   - Zoom Range: factor of $0.2$
   - Horizontal Flip: Enabled (anatomical symmetry)
   - Fill Mode: `nearest`

---

## 3. 🧠 Deep Learning Architecture & Training Pipeline

```text
Input Radiograph (150x150x3)
           │
           ▼
┌────────────────────────────────────────────────────────┐
│             MobileNetV2 Feature Backbone               │
│            (Pre-trained on ImageNet, Frozen)           │
│   • Depthwise Separable Convolutions                   │
│   • Inverted Residual Bottleneck Blocks                │
│   • 151 Internal Layers                                │
└──────────────────────────┬─────────────────────────────┘
                           │ Output Feature Map (7x7x1280) from layer "Conv_1"
                           ▼
┌────────────────────────────────────────────────────────┐
│         GlobalAveragePooling2D (Spatially Aggregated)  │
└──────────────────────────┬─────────────────────────────┘
                           ▼
┌────────────────────────────────────────────────────────┐
│           Dense Layer (128 units, ReLU activation)     │
└──────────────────────────┬─────────────────────────────┘
                           ▼
┌────────────────────────────────────────────────────────┐
│           Dropout Regularization (p = 0.5)             │
└──────────────────────────┬─────────────────────────────┘
                           ▼
┌────────────────────────────────────────────────────────┐
│           Dense Output Layer (1 unit, Sigmoid)         │
│               P(Pneumonia | Image) ∈ [0, 1]            │
└────────────────────────────────────────────────────────┘
```

### Architecture Specifications

1. **Backbone:** **MobileNetV2** pre-trained on ImageNet. Its inverted residual structure and depthwise separable convolutions offer state-of-the-art feature extraction while keeping parameter count low (~2.2M parameters), enabling sub-100ms inference on standard CPUs without requiring dedicated GPUs.
2. **Global Average Pooling:** Converts spatial feature maps $(7 \times 7 \times 1280)$ to a 1D vector of length 1280, drastically reducing overfitting risk compared to dense flattening.
3. **Dense Latent Layer:** 128 hidden neurons with non-linear **ReLU** activation.
4. **Dropout Regularization (0.5):** Randomly drops 50% of latent neuron connections during training, forcing redundant feature representations.
5. **Output Layer:** Single neuron with **Sigmoid** activation function:

$$\sigma(z) = \frac{1}{1 + e^{-z}}$$

Where $\hat{y} \ge 0.50$ classifies as **Pneumonia** and $\hat{y} < 0.50$ classifies as **Normal**.

### Training Hyperparameters & Convergence Callbacks

- **Optimizer:** `Adam` ($\beta_1 = 0.9, \beta_2 = 0.999$, initial learning rate $\eta = 1\times 10^{-4}$)
- **Loss Function:** Binary Cross-Entropy with balanced class weighting:
  $$\mathcal{L} = - \left[ w_1 \cdot y \log(\hat{y}) + w_0 \cdot (1 - y) \log(1 - \hat{y}) \right]$$
- **EarlyStopping:** `monitor='val_loss'`, `patience=4`, `restore_best_weights=True`
- **ReduceLROnPlateau:** `monitor='val_loss'`, `factor=0.3`, `patience=2`, `min_lr=1e-7`
- **Checkpointing:** Automatic serialization of best weights to `improved_cnn_model.h5`.

---

## 4. 🔬 Explainable AI: Grad-CAM Formulation

Deep neural networks in radiology are often criticized as opaque "black boxes." To establish clinical trust, **PneumoScan AI** integrates **Gradient-weighted Class Activation Mapping (Grad-CAM)**.

```text
                    Forward Pass
Input Image ───► Conv_1 (7x7x1280) ───► GlobalAvgPool ───► Dense ───► Output Score (y)
                     │                                                     │
                     │                 Backprop Gradients                  │
                     └◄────────────────────────────────────────────────────┘
                                        ∂y / ∂A^k
                                           │
                                           ▼
                             Channel Importance Weights (α_k)
                                           │
                                           ▼
                           ReLU ( Σ α_k * A^k )  ──► Bilinear Resize
                                           │
                                           ▼
                            Jet Colormap Superimposed Heatmap
```

### Mathematical Principle

Grad-CAM computes the gradient of the winning class score $y^c$ with respect to the feature map activations $A^k$ of the final convolutional layer (`Conv_1`, layer 151):

1. **Calculate Neuron Importance Weights ($\alpha_k^c$):**
   Global average pooling of the gradients over width $i$ and height $j$:
   $$\alpha_k^c = \frac{1}{Z} \sum_{i=1}^{u} \sum_{j=1}^{v} \frac{\partial y^c}{\partial A_{i,j}^k}$$

2. **Compute Feature Map Linear Combination & ReLU:**
   $$\mathcal{L}_{\text{Grad-CAM}}^c = \text{ReLU}\left( \sum_{k} \alpha_k^c A^k \right)$$
   *Note: The **ReLU** function ensures that only features that have a positive influence on predicting pneumonia are highlighted, filtering out inhibitory features.*

3. **Colormap Superimposition:**
   The $7 \times 7$ activation map is normalized into $[0, 1]$, upscaled via bilinear interpolation to match the original radiograph dimensions, and mapped onto the **Jet Colormap** (Blue: clear parenchyma $\rightarrow$ Green/Yellow: transitional density $\rightarrow$ Red: high-density consolidation focus).

---

## 5. 📊 Benchmark Results & Clinical Metrics

Evaluated on the official unseen **624 test radiographs** (234 Normal, 390 Pneumonia):

### Quantitative Performance Matrix

| Metric | Measured Value | Clinical Interpretation |
| :--- | :---: | :--- |
| **ROC-AUC (Area Under Curve)** | **0.9502** | Exceptional discriminative power between pathology and healthy anatomy |
| **Overall Test Accuracy** | **87.50%** | 546 out of 624 scans correctly classified |
| **Pneumonia Sensitivity / Recall** | **93.0% (361 / 390)** | Critical high sensitivity: captures 93 out of every 100 pneumonia cases |
| **Pneumonia Precision** | **88.0% (361 / 410)** | Low false positive burden for attending physicians |
| **Normal Specificity / Recall** | **79.0% (185 / 234)** | Substantial boost over unweighted models (~75% $\rightarrow$ 79%) |
| **Normal Precision** | **87.0% (185 / 214)** | High confidence when ruling out consolidation |
| **Test Loss (Binary CE)** | **0.2828** | Strong generalization with minimal cross-entropy error |
| **Inference Latency** | **~85 ms** | Real-time interactive feedback on CPU |

### Confusion Matrix Breakdown

```text
                   PREDICTED NORMAL    PREDICTED PNEUMONIA
ACTUAL NORMAL            185 (TN)              49 (FP)
ACTUAL PNEUMONIA          29 (FN)             361 (TP)
```

- **True Negatives (TN = 185):** Correctly identified clear, healthy lungs.
- **False Positives (FP = 49):** Normal scans flagged for review (safe clinical bias).
- **False Negatives (FN = 29):** Minimized thanks to the 1.945x balanced weighting.
- **True Positives (TP = 361):** Accurately localized consolidations.

---

## 6. 💻 Full-Stack Architecture (FastAPI + React 19)

The software is engineered as a unified medical desktop platform:

```text
┌─────────────────────────────────────────────────────────────┐
│                       Client Browser                        │
│               http://127.0.0.1:8000                         │
└──────────────────────────────┬──────────────────────────────┘
                               │ HTTP / JSON / Multipart
                               ▼
┌─────────────────────────────────────────────────────────────┐
│                 FastAPI Integrated Server                   │
│                       (server.py)                           │
│  ├── /api/predict          ──► Tensor Preprocessing & GradCAM│
│  ├── /api/samples          ──► Clinical Case Library         │
│  ├── /api/metrics          ──► Evaluation Benchmarks & Plots │
│  ├── /api/health           ──► Engine & Weight Diagnostics   │
│  └── /* (Static Files)     ──► Serves React 19 SPA Bundle    │
└──────────────────────────────┬──────────────────────────────┘
                               ▼
┌─────────────────────────────────────────────────────────────┐
│                 React 19 + Tailwind v4 UI                   │
│                       (frontend/)                           │
│  • DICOM-Style LUT Invert Tool     • 80%-200% Zoom & Pan    │
│  • Grad-CAM Tri-View Switcher      • Opacity Adjuster Slider│
│  • Printable Diagnostic PDF Report • Hospital Footer Bar    │
└─────────────────────────────────────────────────────────────┘
```

### Frontend Capabilities
- **Radiograph Dropzone:** Drag-and-drop or file upload for JPEG, PNG, and DICOM-exported images with instant client-side preview.
- **Pre-Loaded Clinical Test Library:** 1-click switcher to test real NORMAL and PNEUMONIA sample cases without needing local files.
- **Radiologist Viewing Controls:**
  - **Invert LUT (Negative Mode):** Flips grayscale radiograph luminance to enhance bone-soft tissue boundary differentiation.
  - **Zoom & Pan Engine:** 80% to 200% magnification with smooth viewport repositioning.
  - **Fullscreen Modal:** High-resolution inspection mode for fine detail evaluation.
- **Tri-View Display Modes:**
  1. *Original X-Ray:* High-contrast diagnostic radiograph.
  2. *Grad-CAM Overlay:* Colorized heatmap overlaid at user-controlled opacity (10% to 100%).
  3. *Side-by-Side:* Synchronized dual-pane view for direct anatomical comparison.
- **Printable Clinical Radiology Report:** One-click printer-friendly report formatted to hospital documentation standards, featuring patient ID, automated timestamp, dual radiograph plates, quantitative risk metrics, and physician signature lines.
- **Hospital AI Footer Bar:** Displays model architecture, active weights, clinical governance guidelines, and direct evaluation benchmark stats.

---

## 7. 📁 Repository File Structure

```text
Pnemonia/
├── frontend/                        # Modern React 19 + Tailwind CSS Frontend
│   ├── dist/                        # Production build served directly by FastAPI
│   │   ├── index.html
│   │   └── assets/                  # Minified JS, CSS, and SVG assets
│   ├── src/
│   │   ├── App.jsx                  # Main clinical dashboard workstation component
│   │   ├── index.css                # Tailwind CSS v4 directives & custom themes
│   │   └── main.jsx                 # Application entry point
│   ├── index.html                   # HTML template with Inter & JetBrains Mono fonts
│   ├── package.json                 # Node dependencies (React 19, Lucide, Tailwind v4)
│   └── vite.config.js               # Vite build configuration & API proxy
│
├── sample_images/                   # Pre-loaded clinical test radiographs
│   ├── NORMAL_IM-0001-0001.jpeg
│   ├── NORMAL_IM-0003-0001.jpeg
│   ├── PNEUMONIA_person100_bacteria_475.jpeg
│   └── PNEUMONIA_person100_bacteria_477.jpeg
│
├── screenshots/                     # Verified benchmark plots
│   ├── training-accuracy.png        # Training vs Validation accuracy curve
│   ├── training-loss.png            # Training vs Validation loss curve
│   └── confusion-matrix.png         # 624-scan test confusion matrix
│
├── improved_cnn_model.h5            # Serialized trained model weights (87.5% Acc, 0.9502 AUC)
├── server.py                        # High-performance FastAPI server & static SPA host
├── train.py                         # Retraining script with Balanced Class Weights & ROC-AUC
├── run_dashboard.bat                # 1-Click Windows launcher script
├── requirements.txt                 # Python dependencies
├── app.py                           # Standalone Gradio web interface (backup/legacy)
└── README.md                        # Comprehensive system documentation
```

---

## 8. 🚀 Step-by-Step Installation & Run Guide

### System Requirements
- **OS:** Windows 10/11, macOS, or Linux
- **Python:** Version 3.10 to 3.13
- **Node.js:** Optional (only needed if modifying frontend source code; `frontend/dist/` is pre-built)

---

### Method 1: One-Click Execution (Windows)

Simply double-click the included batch launcher:
```text
run_dashboard.bat
```
This script activates the virtual environment, starts the FastAPI server on port 8000, and automatically launches your web browser to **`http://127.0.0.1:8000`**.

---

### Method 2: Manual Terminal Execution (Recommended for Antigravity IDE)

1. **Open PowerShell / Command Prompt** in the project folder:
   ```powershell
   cd "c:\Users\dipak kumar\Desktop\Pnemonia"
   ```

2. **Activate the Virtual Environment:**
   ```powershell
   .\.venv\Scripts\Activate.ps1
   ```
   *(On bash/Linux/macOS: `source .venv/bin/activate`)*

3. **Install Dependencies (if running on a new machine):**
   ```powershell
   pip install -r requirements.txt
   ```

4. **Launch the FastAPI Server:**
   ```powershell
   python server.py
   ```
   *(Or direct: `.\.venv\Scripts\python.exe server.py`)*

5. **Open the Dashboard in your Browser:**
   👉 **`http://127.0.0.1:8000`**

---

### Method 3: Retraining the Model

To retrain the neural network with balanced class weights, evaluate the 624-scan test set, and regenerate all performance charts:

```powershell
python train.py --epochs 8 --batch-size 32
```

This pipeline will:
1. Download or load the Kaggle Chest X-Ray dataset.
2. Calculate balanced class weights (`NORMAL: 1.945x`, `PNEUMONIA: 0.673x`).
3. Train MobileNetV2 with transfer learning and early stopping.
4. Run full test set evaluation and print the scikit-learn classification report.
5. Save the updated model to `improved_cnn_model.h5`.
6. Regenerate and save all plots in `screenshots/`.

---

## 9. 🌐 REST API Reference

The FastAPI server provides high-speed endpoints for seamless integration with electronic health records (EHR) and PACS systems:

### Endpoints Overview

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Health check, model architecture specs, and benchmark verification stats |
| `GET` | `/api/samples` | List of pre-loaded sample radiographs available for instant testing |
| `GET` | `/api/sample/{filename}` | Serves the raw JPEG radiograph file for a selected sample |
| `GET` | `/api/metrics` | Returns paths/URLs for accuracy curves, loss curves, and confusion matrix |
| `POST` | `/api/predict` | Accepts multipart radiograph upload; returns prediction, confidence, and base64 Grad-CAM |
| `GET` | `/` | Serves the production React 19 dashboard application |

### Sample `POST /api/predict` Response

```json
{
  "prediction": "PNEUMONIA",
  "confidence": 98.42,
  "confidence_raw": 0.9842,
  "heatmap_base64": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQ...",
  "pure_heatmap_base64": "data:image/jpeg;base64,/9j/4AAQSkZJRg...",
  "model_version": "MobileNetV2-Balanced-GradCAM",
  "target_layer": "Conv_1",
  "latency_ms": 84.6
}
```

---

## 10. ⚖️ Clinical Governance & Ethical Disclaimer

> [!WARNING]
> **Investigational & Educational Use Only:**
> 
> PneumoScan AI is an investigational decision-support tool designed for medical research, triage workflow acceleration, and educational demonstration. It is **not** certified as a Software as a Medical Device (SaMD) by the FDA, CE, or CDSCO.
> 
> - **Physician Verification:** Outputted confidence scores and Grad-CAM localized heatmaps must always be reviewed and confirmed by a licensed medical practitioner or certified radiologist before initiating any patient treatment or antibiotic therapy.
> - **Negative Predication Caution:** A "NORMAL" classification does not eliminate the possibility of non-consolidation pulmonary pathologies (such as pneumothorax, pulmonary embolism, atelectasis, or early viral ground-glass opacities).
> - **Patient Privacy:** This software processes radiographs locally on premise. No protected health information (PHI) or radiograph data is transmitted to external cloud servers.

---

## 👨‍💻 Project Credits & Acknowledgments

- **Original Foundation:** Ziad Said ([@ziaddsaid90-prog](https://github.com/ziaddsaid90-prog))
- **Full-Stack, Balanced Weighting & Grad-CAM Architecture:** Modernized with **Google DeepMind Antigravity**, TensorFlow 2.21, FastAPI, and React 19.
- **Dataset Authors:** Kermany et al. (Cell 2018) / Paul Mooney via [Kaggle Chest X-Ray Images (Pneumonia)](https://www.kaggle.com/datasets/paultimothymooney/chest-xray-pneumonia).
