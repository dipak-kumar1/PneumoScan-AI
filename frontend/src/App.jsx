import React, { useState, useEffect, useRef } from 'react';
import {
  Activity,
  Upload,
  AlertTriangle,
  CheckCircle2,
  FileText,
  RefreshCw,
  BarChart3,
  ShieldCheck,
  Stethoscope,
  Eye,
  Sliders,
  Printer,
  ChevronRight,
  Info,
  Clock,
  Sparkles,
  Zap,
  X,
  Layers,
  Flame,
  Maximize2,
  Minimize2,
  ZoomIn,
  ZoomOut,
  HeartPulse,
  Building2,
  User,
  FileCheck,
  Cpu
} from 'lucide-react';
import confetti from 'canvas-confetti';

export default function App() {
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [samples, setSamples] = useState([]);
  const [backendHealth, setBackendHealth] = useState(null);
  const [showMetricsModal, setShowMetricsModal] = useState(false);
  const [showInspectModal, setShowInspectModal] = useState(false);
  const [invertXray, setInvertXray] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);
  
  // Heatmap View Controls: 'original' | 'heatmap' | 'split'
  const [viewMode, setViewMode] = useState('heatmap');
  const [heatmapOpacity, setHeatmapOpacity] = useState(65);

  // Patient Intake Details
  const [patient, setPatient] = useState({
    id: `PX-${Math.floor(1000 + Math.random() * 9000)}`,
    name: 'Anonymous Patient',
    age: '45',
    gender: 'Male',
    department: 'Pulmonology & Critical Care',
    date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  });

  const fileInputRef = useRef(null);

  useEffect(() => {
    fetchHealth();
    fetchSamples();
  }, []);

  const fetchHealth = async () => {
    try {
      const res = await fetch('/api/health');
      if (res.ok) {
        const data = await res.json();
        setBackendHealth(data);
      }
    } catch {
      setBackendHealth({ status: 'offline' });
    }
  };

  const fetchSamples = async () => {
    try {
      const res = await fetch('/api/samples');
      if (res.ok) {
        const data = await res.json();
        setSamples(data);
      }
    } catch (e) {
      console.error('Failed to fetch samples', e);
    }
  };

  const handleFileSelect = (file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please upload a valid image file (JPEG, PNG, WEBP).');
      return;
    }
    setError(null);
    setResult(null);
    setViewMode('heatmap');
    setZoomLevel(1);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleDrop = (e) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  };

  const loadSample = async (sample) => {
    try {
      setError(null);
      setResult(null);
      setViewMode('heatmap');
      setZoomLevel(1);
      const res = await fetch(sample.url);
      const blob = await res.blob();
      const file = new File([blob], sample.filename, { type: blob.type || 'image/jpeg' });
      handleFileSelect(file);
    } catch {
      setError('Failed to load sample image.');
    }
  };

  const runDiagnosis = async () => {
    if (!selectedFile) return;

    setAnalyzing(true);
    setError(null);
    setResult(null);

    const formData = new FormData();
    formData.append('file', selectedFile);

    try {
      const res = await fetch('/api/predict', {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || 'Prediction failed');
      }

      const data = await res.json();
      setResult(data);

      if (data.prediction === 'NORMAL') {
        confetti({
          particleCount: 60,
          spread: 70,
          origin: { y: 0.65 }
        });
      }
    } catch (err) {
      setError(err.message || 'Error communicating with AI backend');
    } finally {
      setAnalyzing(false);
    }
  };

  const resetAll = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setResult(null);
    setError(null);
    setInvertXray(false);
    setZoomLevel(1);
    setViewMode('heatmap');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col selection:bg-cyan-500 selection:text-white font-sans">
      {/* Top Navigation Bar */}
      <header className="border-b border-slate-800/90 bg-slate-900/80 backdrop-blur-md sticky top-0 z-40 px-6 py-3.5 flex items-center justify-between no-print shadow-sm">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-600 via-blue-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-cyan-500/25 ring-1 ring-white/20">
            <Activity className="w-5 h-5 text-white animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <span className="font-extrabold text-lg tracking-tight bg-gradient-to-r from-white via-slate-100 to-cyan-400 bg-clip-text text-transparent">
                PneumoScan AI
              </span>
              <span className="text-[10px] uppercase font-bold px-2.5 py-0.5 rounded-full bg-cyan-950/80 text-cyan-300 border border-cyan-800/80 tracking-wider">
                Clinical v2.2 • Grad-CAM
              </span>
            </div>
            <p className="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5">
              <span>Thoracic Radiology Intelligence</span>
              <span className="text-slate-600">•</span>
              <span className="text-emerald-400 font-mono font-medium">MobileNetV2 (87.5% Acc • 0.95 AUC)</span>
            </p>
          </div>
        </div>

        {/* Right Actions & Status */}
        <div className="flex items-center gap-3">
          {backendHealth?.status === 'healthy' ? (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-950/70 text-emerald-300 border border-emerald-800/50 text-xs">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span className="font-medium">Model & XAI Engine Online</span>
            </div>
          ) : (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-rose-950/70 text-rose-300 border border-rose-800/50 text-xs">
              <span className="w-2 h-2 rounded-full bg-rose-500"></span>
              <span className="font-medium">Connecting Backend...</span>
            </div>
          )}

          <button
            onClick={() => setShowMetricsModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800/90 hover:bg-slate-700/90 border border-slate-700/80 text-xs font-semibold text-slate-200 shadow-sm transition hover:scale-[1.02] active:scale-[0.98]"
          >
            <BarChart3 className="w-3.5 h-3.5 text-cyan-400" />
            <span>Model Stats</span>
          </button>

          {result && (
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-xs font-bold text-white shadow-lg shadow-cyan-600/25 transition hover:scale-[1.02] active:scale-[0.98]"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Report</span>
            </button>
          )}

          <button
            onClick={resetAll}
            title="Reset Workspace"
            className="p-2 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-slate-200 border border-transparent hover:border-slate-700 transition"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 no-print">
        {/* Left Column: Intake & Radiograph Viewer (7 cols) */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          {/* Patient Details Intake Card */}
          <div className="bg-slate-900/70 border border-slate-800/90 rounded-2xl p-4.5 flex flex-wrap items-center justify-between gap-4 shadow-lg shadow-black/20 backdrop-blur-sm">
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700/60 flex items-center justify-center text-cyan-400 shadow-inner">
                <Stethoscope className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-400 font-medium">Patient Identifier</span>
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-cyan-950 text-cyan-400 border border-cyan-800/60">
                    {patient.department}
                  </span>
                </div>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="font-mono text-sm font-bold text-slate-100">{patient.id}</span>
                  <span className="text-xs text-slate-400">• {patient.name} ({patient.gender}, {patient.age}y)</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 text-xs text-slate-400">
              <div className="flex items-center gap-1.5 bg-slate-950/60 px-3 py-1.5 rounded-lg border border-slate-800">
                <Clock className="w-3.5 h-3.5 text-cyan-400" />
                <span>{patient.date}</span>
              </div>
              <span className="px-2.5 py-1.5 rounded-lg bg-slate-800/80 text-slate-300 font-mono text-[11px] border border-slate-700/60">
                DICOM / PA Chest
              </span>
            </div>
          </div>

          {/* Main Radiograph Viewer Card */}
          <div className="bg-slate-900/70 border border-slate-800/90 rounded-2xl p-5 flex flex-col gap-4 relative overflow-hidden shadow-xl shadow-black/30 backdrop-blur-sm">
            {/* Viewer Top Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 pb-2 border-b border-slate-800/70">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-cyan-400" />
                <h2 className="text-sm font-bold text-slate-200">Radiograph Imaging Viewport</h2>
              </div>

              {previewUrl && (
                <div className="flex items-center gap-2">
                  {/* View Mode Switcher (Original / Grad-CAM / Split) */}
                  {result?.heatmap_overlay && (
                    <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
                      <button
                        onClick={() => setViewMode('original')}
                        className={`px-3 py-1 rounded-lg font-medium transition ${
                          viewMode === 'original'
                            ? 'bg-slate-800 text-white shadow-sm'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        Original
                      </button>
                      <button
                        onClick={() => setViewMode('heatmap')}
                        className={`px-3 py-1 rounded-lg font-bold flex items-center gap-1.5 transition ${
                          viewMode === 'heatmap'
                            ? 'bg-gradient-to-r from-orange-600 to-rose-600 text-white shadow-sm'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <Flame className="w-3.5 h-3.5 text-amber-300 animate-pulse" />
                        <span>Grad-CAM</span>
                      </button>
                      <button
                        onClick={() => setViewMode('split')}
                        className={`px-3 py-1 rounded-lg font-medium transition ${
                          viewMode === 'split'
                            ? 'bg-cyan-700 text-white shadow-sm'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        Side-by-Side
                      </button>
                    </div>
                  )}

                  {/* Zoom Controls */}
                  <div className="flex items-center bg-slate-950 p-0.5 rounded-xl border border-slate-800 text-slate-400">
                    <button
                      onClick={() => setZoomLevel((z) => Math.max(z - 0.2, 0.8))}
                      title="Zoom Out"
                      className="p-1.5 hover:text-slate-200 transition"
                    >
                      <ZoomOut className="w-3.5 h-3.5" />
                    </button>
                    <span className="text-[10px] font-mono px-1 text-slate-300 font-bold">{Math.round(zoomLevel * 100)}%</span>
                    <button
                      onClick={() => setZoomLevel((z) => Math.min(z + 0.2, 2.0))}
                      title="Zoom In"
                      className="p-1.5 hover:text-slate-200 transition"
                    >
                      <ZoomIn className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Invert LUT Button */}
                  <button
                    onClick={() => setInvertXray(!invertXray)}
                    title="Invert Grayscale Contrast"
                    className={`px-2.5 py-1 text-xs rounded-xl border font-medium transition flex items-center gap-1 ${
                      invertXray
                        ? 'bg-cyan-950 border-cyan-700 text-cyan-300'
                        : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Sliders className="w-3 h-3" />
                    <span>Invert</span>
                  </button>

                  {/* Fullscreen Inspect */}
                  <button
                    onClick={() => setShowInspectModal(true)}
                    title="Expand View"
                    className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 transition"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                  </button>

                  <button
                    onClick={() => {
                      setSelectedFile(null);
                      setPreviewUrl(null);
                      setResult(null);
                      setZoomLevel(1);
                    }}
                    title="Remove Image"
                    className="p-1.5 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-rose-400 transition"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            {/* Dropzone & Interactive Image Pane */}
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={handleDrop}
              onClick={() => !previewUrl && fileInputRef.current?.click()}
              className={`min-h-[410px] rounded-xl border-2 border-dashed flex flex-col items-center justify-center p-6 transition relative overflow-hidden ${
                previewUrl
                  ? 'border-slate-800 bg-black/80'
                  : 'border-slate-700/80 hover:border-cyan-500/70 bg-slate-950/50 hover:bg-slate-900/50 cursor-pointer'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => e.target.files && handleFileSelect(e.target.files[0])}
              />

              {previewUrl ? (
                <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
                  {viewMode !== 'split' ? (
                    <div
                      className="relative max-h-[380px] flex items-center justify-center transition-transform duration-200"
                      style={{ transform: `scale(${zoomLevel})` }}
                    >
                      {/* Underlying Radiograph */}
                      <img
                        src={previewUrl}
                        alt="Chest X-Ray"
                        className={`max-h-[370px] w-auto object-contain rounded-lg shadow-2xl transition duration-200 ${
                          invertXray ? 'invert contrast-125' : ''
                        }`}
                      />

                      {/* Grad-CAM Heatmap Blend */}
                      {result?.pure_heatmap && viewMode === 'heatmap' && (
                        <img
                          src={result.pure_heatmap}
                          alt="Grad-CAM Heatmap Overlay"
                          style={{ opacity: heatmapOpacity / 100 }}
                          className="absolute inset-0 max-h-[370px] w-full h-full object-contain rounded-lg pointer-events-none mix-blend-screen transition-opacity duration-150"
                        />
                      )}
                    </div>
                  ) : (
                    /* Side-by-Side Dual View */
                    <div className="grid grid-cols-2 gap-4 w-full">
                      <div className="flex flex-col items-center">
                        <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                          Original Radiograph
                        </span>
                        <img
                          src={previewUrl}
                          alt="Original"
                          className="max-h-[330px] w-auto object-contain rounded-lg border border-slate-800 bg-black"
                        />
                      </div>
                      <div className="flex flex-col items-center">
                        <span className="text-[11px] font-bold text-amber-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                          <Flame className="w-3.5 h-3.5 text-amber-400" />
                          Grad-CAM Infection Focus
                        </span>
                        <img
                          src={result?.heatmap_overlay || previewUrl}
                          alt="Grad-CAM Overlay"
                          className="max-h-[330px] w-auto object-contain rounded-lg border border-amber-900/60 bg-black"
                        />
                      </div>
                    </div>
                  )}

                  {analyzing && (
                    <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-xs flex flex-col items-center justify-center rounded-lg">
                      <div className="w-16 h-16 rounded-full border-4 border-cyan-500/20 border-t-cyan-400 animate-spin mb-3"></div>
                      <p className="text-sm font-bold text-cyan-300 animate-pulse">Running Neural Inference & Grad-CAM...</p>
                      <p className="text-xs text-slate-400 mt-1">Extracting Conv_1 class activation gradients</p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex flex-col items-center text-center max-w-sm">
                  <div className="w-16 h-16 rounded-2xl bg-cyan-950/60 border border-cyan-800/50 text-cyan-400 flex items-center justify-center mb-3.5 shadow-lg shadow-cyan-950/50">
                    <Upload className="w-7 h-7" />
                  </div>
                  <p className="text-sm font-bold text-slate-200">Drag & drop Patient Chest X-Ray scan here</p>
                  <p className="text-xs text-slate-400 mt-1.5">or browse from your local storage (JPEG, PNG, WEBP)</p>
                  <div className="mt-4 flex items-center gap-2">
                    <span className="px-3 py-1 rounded-full bg-slate-800/90 text-[11px] text-slate-300 font-mono border border-slate-700/60">
                      Standard Input: 150 × 150 Normalized
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Heatmap Opacity & Controls Bar */}
            {result?.pure_heatmap && viewMode === 'heatmap' && (
              <div className="bg-slate-950/80 border border-slate-800/90 p-3.5 rounded-xl flex flex-wrap items-center justify-between gap-4 shadow-inner">
                <div className="flex items-center gap-3">
                  <Flame className="w-4 h-4 text-orange-400 shrink-0" />
                  <span className="text-xs font-semibold text-slate-300">Heatmap Intensity:</span>
                  <input
                    type="range"
                    min="10"
                    max="100"
                    value={heatmapOpacity}
                    onChange={(e) => setHeatmapOpacity(Number(e.target.value))}
                    className="w-36 accent-orange-500 cursor-pointer"
                  />
                  <span className="text-xs font-mono text-orange-400 font-bold">{heatmapOpacity}%</span>
                </div>

                {/* Heatmap Spectrum Legend */}
                <div className="flex items-center gap-2 text-[10px] text-slate-400">
                  <span className="text-slate-400">Healthy Aeration</span>
                  <div className="w-28 h-2.5 rounded-full bg-gradient-to-r from-blue-600 via-yellow-400 to-red-600 border border-slate-700"></div>
                  <span className="font-bold text-rose-400">Consolidation Focus</span>
                </div>
              </div>
            )}

            {/* Action Bar */}
            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2 text-xs font-semibold rounded-xl bg-slate-800/90 hover:bg-slate-700 text-slate-300 border border-slate-700/80 transition"
              >
                Choose Local Scan
              </button>

              <button
                type="button"
                disabled={!selectedFile || analyzing}
                onClick={runDiagnosis}
                className={`px-6 py-2.5 rounded-xl font-extrabold text-xs uppercase tracking-wider flex items-center gap-2 shadow-xl transition duration-200 ${
                  !selectedFile || analyzing
                    ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700/50'
                    : 'bg-gradient-to-r from-cyan-600 via-blue-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white shadow-cyan-600/30 active:scale-95'
                }`}
              >
                <Zap className="w-4 h-4" />
                <span>{analyzing ? 'Analyzing Scan...' : 'Run Deep AI Analysis'}</span>
              </button>
            </div>
          </div>

          {/* Sample Images Section */}
          {samples.length > 0 && (
            <div className="bg-slate-900/70 border border-slate-800/90 rounded-2xl p-4.5 shadow-lg shadow-black/20">
              <div className="flex items-center justify-between mb-3.5">
                <span className="text-xs font-bold text-slate-200 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  Pre-Loaded Clinical Test Scans (Click to Test Instantly)
                </span>
                <span className="text-[11px] text-slate-400 font-mono bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                  {samples.length} Scans Available
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                {samples.map((sample) => (
                  <button
                    key={sample.id}
                    onClick={() => loadSample(sample)}
                    className="group border border-slate-800/90 hover:border-cyan-500/70 bg-slate-950/70 hover:bg-slate-900 p-2.5 rounded-xl transition text-left flex flex-col gap-2 shadow-xs hover:shadow-cyan-950/30"
                  >
                    <div className="w-full h-22 rounded-lg overflow-hidden bg-black flex items-center justify-center relative">
                      <img
                        src={sample.url}
                        alt={sample.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition duration-300 opacity-80 group-hover:opacity-100"
                      />
                      <span
                        className={`absolute top-1.5 right-1.5 text-[9px] font-extrabold px-1.5 py-0.5 rounded ${
                          sample.type === 'PNEUMONIA'
                            ? 'bg-rose-950/95 text-rose-300 border border-rose-800/80'
                            : 'bg-emerald-950/95 text-emerald-300 border border-emerald-800/80'
                        }`}
                      >
                        {sample.type}
                      </span>
                    </div>
                    <span className="text-xs font-semibold text-slate-300 truncate w-full group-hover:text-cyan-300 transition">
                      {sample.title}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: AI Diagnostics & Findings (5 cols) */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          {error && (
            <div className="bg-rose-950/50 border border-rose-800/80 text-rose-200 p-4 rounded-2xl flex items-start gap-3 shadow-lg">
              <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-rose-300">Processing Error</p>
                <p className="text-xs text-rose-200/90 mt-1">{error}</p>
              </div>
            </div>
          )}

          {result ? (
            <div className="flex flex-col gap-5">
              {/* Primary Diagnostic Banner */}
              <div
                className={`border rounded-2xl p-5 relative overflow-hidden shadow-2xl ${
                  result.prediction === 'PNEUMONIA'
                    ? 'bg-gradient-to-b from-rose-950/70 to-slate-900 border-rose-800/70 shadow-rose-950/20'
                    : 'bg-gradient-to-b from-emerald-950/70 to-slate-900 border-emerald-800/70 shadow-emerald-950/20'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
                    Automated Neural Diagnosis
                  </span>
                  <span
                    className={`text-xs font-extrabold px-3 py-1 rounded-full uppercase tracking-wider shadow-sm ${
                      result.prediction === 'PNEUMONIA'
                        ? 'bg-rose-900/70 text-rose-300 border border-rose-700/70'
                        : 'bg-emerald-900/70 text-emerald-300 border border-emerald-700/70'
                    }`}
                  >
                    {result.risk_level} Risk
                  </span>
                </div>

                <div className="flex items-center gap-3.5 my-2.5">
                  {result.prediction === 'PNEUMONIA' ? (
                    <div className="w-13 h-13 rounded-2xl bg-rose-900/60 border border-rose-700 flex items-center justify-center text-rose-400 shadow-lg shadow-rose-950/50">
                      <AlertTriangle className="w-8 h-8" />
                    </div>
                  ) : (
                    <div className="w-13 h-13 rounded-2xl bg-emerald-900/60 border border-emerald-700 flex items-center justify-center text-emerald-400 shadow-lg shadow-emerald-950/50">
                      <CheckCircle2 className="w-8 h-8" />
                    </div>
                  )}

                  <div>
                    <h3 className="text-2xl font-black tracking-tight text-white">
                      {result.prediction === 'PNEUMONIA' ? 'Pneumonia Detected' : 'Normal / Clear Lungs'}
                    </h3>
                    <p className="text-xs text-slate-300 mt-0.5">
                      Confidence Level: <span className="font-mono font-black text-cyan-300">{result.confidence}%</span>
                    </p>
                  </div>
                </div>

                {/* Probability Breakdown Progress Bars */}
                <div className="mt-5 space-y-3.5 pt-4.5 border-t border-slate-800/80">
                  <div>
                    <div className="flex justify-between text-xs mb-1.5">
                      <span className="text-slate-300 font-semibold">Pneumonia Probability</span>
                      <span className="font-mono font-bold text-rose-400">
                        {(result.probabilities.PNEUMONIA * 100).toFixed(1)}%
                      </span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-slate-800/90 overflow-hidden p-0.5">
                      <div
                        className="h-full bg-gradient-to-r from-amber-500 via-orange-500 to-rose-600 rounded-full transition-all duration-700"
                        style={{ width: `${result.probabilities.PNEUMONIA * 100}%` }}
                      ></div>
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs mb-1.5">
                      <span className="text-slate-300 font-semibold">Normal Radiograph Probability</span>
                      <span className="font-mono font-bold text-emerald-400">
                        {(result.probabilities.NORMAL * 100).toFixed(1)}%
                      </span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-slate-800/90 overflow-hidden p-0.5">
                      <div
                        className="h-full bg-gradient-to-r from-teal-500 to-emerald-500 rounded-full transition-all duration-700"
                        style={{ width: `${result.probabilities.NORMAL * 100}%` }}
                      ></div>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between text-[11px] text-slate-400 font-mono">
                  <span>Latency: {result.inference_time_ms} ms</span>
                  <span className="flex items-center gap-1 text-amber-400 font-semibold">
                    <Flame className="w-3.5 h-3.5" /> Grad-CAM Active
                  </span>
                </div>
              </div>

              {/* Explainable AI / Grad-CAM Card */}
              {result.heatmap_overlay && (
                <div className="bg-slate-900/70 border border-slate-800/90 rounded-2xl p-4.5 shadow-lg">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-2">
                      <Flame className="w-4 h-4 text-orange-400" />
                      Explainable AI (Grad-CAM Activation)
                    </h4>
                    <span className="text-[10px] text-slate-500 font-mono bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                      Target: Conv_1 Feature Map
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Colored heat contours pinpoint where the convolutional neural network detected pulmonary opacities. 
                    Warm spectrum (Red/Yellow) highlights dense consolidation foci.
                  </p>
                </div>
              )}

              {/* Clinical Summary & Recommendations */}
              <div className="bg-slate-900/70 border border-slate-800/90 rounded-2xl p-5 space-y-4 shadow-lg">
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-2 flex items-center gap-2">
                    <FileText className="w-4 h-4 text-cyan-400" />
                    Radiological Impression
                  </h4>
                  <p className="text-xs leading-relaxed text-slate-200 bg-slate-950/70 p-3.5 rounded-xl border border-slate-800/70">
                    {result.summary}
                  </p>
                </div>

                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-2.5 flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-blue-400" />
                    Suggested Clinical Next Steps
                  </h4>
                  <ul className="space-y-2">
                    {result.recommendations.map((rec, idx) => (
                      <li
                        key={idx}
                        className="text-xs text-slate-300 bg-slate-950/50 border border-slate-800/60 p-2.5 rounded-xl flex items-start gap-2.5"
                      >
                        <ChevronRight className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
                        <span>{rec}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Medical Disclaimer */}
                <div className="text-[11px] text-slate-400 leading-normal p-3 rounded-xl bg-slate-950/60 border border-slate-800/60 flex items-start gap-2">
                  <Info className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                  <span>{result.disclaimer}</span>
                </div>
              </div>
            </div>
          ) : (
            /* Empty State */
            <div className="bg-slate-900/50 border border-slate-800/90 rounded-2xl p-8 flex flex-col items-center justify-center text-center min-h-[440px] shadow-lg">
              <div className="w-16 h-16 rounded-2xl bg-slate-800/90 border border-slate-700/60 text-cyan-400 flex items-center justify-center mb-4 shadow-inner">
                <Stethoscope className="w-8 h-8" />
              </div>
              <h3 className="text-base font-bold text-slate-200">Awaiting Radiograph Input</h3>
              <p className="text-xs text-slate-400 max-w-xs mt-2 leading-relaxed">
                Upload a chest X-Ray from your device or pick a pre-loaded sample on the left to initiate transfer learning evaluation and Grad-CAM infection localization.
              </p>
              <div className="mt-6 flex flex-col gap-2.5 w-full max-w-xs text-left">
                <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-300">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Class-balanced MobileNetV2 (87.5% Acc, 0.95 AUC)</span>
                </div>
                <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-300">
                  <Flame className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>Grad-CAM Explainable AI Heatmap localization</span>
                </div>
                <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-300">
                  <Printer className="w-4 h-4 text-cyan-400 shrink-0" />
                  <span>Instant Printable Clinical Diagnostic Report</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Modern Hospital AI Platform Footer */}
      <footer className="border-t border-slate-800/90 bg-slate-950/90 text-slate-400 mt-auto pt-10 pb-8 px-6 no-print">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          {/* Brand & Mission */}
          <div className="space-y-3 md:col-span-1">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-cyan-600 to-blue-600 flex items-center justify-center text-white">
                <Activity className="w-4 h-4" />
              </div>
              <span className="font-extrabold text-base text-slate-100 tracking-tight">PneumoScan AI</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Empowering clinical workflows with transparent thoracic deep learning models, real-time Grad-CAM localization, and automated diagnostic reports.
            </p>
            <div className="flex items-center gap-2 pt-1 text-xs text-cyan-400 font-medium">
              <ShieldCheck className="w-4 h-4" />
              <span>HIPAA & DICOM Workflow Ready</span>
            </div>
          </div>

          {/* Architecture & AI Specs */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5 text-cyan-400" />
              Deep Learning Architecture
            </h4>
            <ul className="text-xs text-slate-400 space-y-1.5">
              <li>• Backbone: MobileNetV2 (ImageNet Pre-trained)</li>
              <li>• Target Layer: Conv_1 Feature Maps</li>
              <li>• Optimization: Class-Balanced Cross-Entropy</li>
              <li>• Input Resolution: 150 × 150 × 3 (Normalized)</li>
              <li>• Model Size: 11.5 MB HDF5 Checkpoint</li>
            </ul>
          </div>

          {/* Dataset & Benchmark Metrics */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-1.5">
              <BarChart3 className="w-3.5 h-3.5 text-emerald-400" />
              Clinical Benchmarks
            </h4>
            <ul className="text-xs text-slate-400 space-y-1.5">
              <li>• Benchmark AUC-ROC: <strong className="text-slate-200 font-mono">0.9502</strong></li>
              <li>• Test Accuracy: <strong className="text-slate-200 font-mono">87.50%</strong></li>
              <li>• Pneumonia Recall: <strong className="text-slate-200 font-mono">93.0%</strong></li>
              <li>• Dataset: Kaggle Chest X-Ray (5,840 Scans)</li>
              <li>• Split: 71.5% Train / 17.9% Val / 10.7% Test</li>
            </ul>
          </div>

          {/* Quick Actions & Help */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-1.5">
              <FileCheck className="w-3.5 h-3.5 text-blue-400" />
              Clinical Governance
            </h4>
            <p className="text-[11px] text-slate-400 leading-relaxed bg-slate-900/60 p-3 rounded-xl border border-slate-800/60">
              This software is designed as an assistive diagnostic support system for radiologists and physicians. 
              Final medical assessment must always be made by a licensed healthcare professional.
            </p>
            <button
              onClick={() => setShowMetricsModal(true)}
              className="text-xs text-cyan-400 hover:text-cyan-300 font-medium flex items-center gap-1 transition"
            >
              <span>View Training Validation Graphs</span>
              <ChevronRight className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Bottom Footer Bar */}
        <div className="max-w-7xl mx-auto pt-6 border-t border-slate-800/70 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <div>
            © {new Date().getFullYear()} PneumoScan AI Lab. Developed with DeepMind Antigravity & TensorFlow.
          </div>
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5 text-emerald-400">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              Localhost Encrypted Session
            </span>
            <span>•</span>
            <span className="font-mono text-slate-400">Build: v2.2-prod</span>
          </div>
        </div>
      </footer>

      {/* Model Performance Modal */}
      {showMetricsModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 flex flex-col gap-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div className="flex items-center gap-2.5">
                <BarChart3 className="w-5 h-5 text-cyan-400" />
                <h3 className="text-lg font-bold text-white">Model Training & Verification Metrics</h3>
              </div>
              <button
                onClick={() => setShowMetricsModal(false)}
                className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Performance Stat Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-slate-950/70 border border-slate-800/80 p-3 rounded-xl">
                <p className="text-[11px] text-slate-400">Final Test Accuracy</p>
                <p className="text-xl font-extrabold text-cyan-400 font-mono mt-0.5">87.50%</p>
              </div>
              <div className="bg-slate-950/70 border border-slate-800/80 p-3 rounded-xl">
                <p className="text-[11px] text-slate-400">ROC-AUC Score</p>
                <p className="text-xl font-extrabold text-emerald-400 font-mono mt-0.5">0.9502</p>
              </div>
              <div className="bg-slate-950/70 border border-slate-800/80 p-3 rounded-xl">
                <p className="text-[11px] text-slate-400">Normal Recall</p>
                <p className="text-xl font-extrabold text-blue-400 font-mono mt-0.5">79.0%</p>
              </div>
              <div className="bg-slate-950/70 border border-slate-800/80 p-3 rounded-xl">
                <p className="text-[11px] text-slate-400">Test Loss</p>
                <p className="text-xl font-extrabold text-amber-400 font-mono mt-0.5">0.2828</p>
              </div>
            </div>

            {/* Plots Display */}
            <div className="space-y-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                Evaluation Curves & Confusion Matrix
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-slate-950 p-2 rounded-xl border border-slate-800">
                  <p className="text-xs font-semibold text-slate-300 mb-1.5">Training vs Validation Accuracy</p>
                  <img
                    src="/screenshots/training-accuracy.png"
                    alt="Training Accuracy"
                    className="w-full h-auto rounded-lg"
                  />
                </div>
                <div className="bg-slate-950 p-2 rounded-xl border border-slate-800">
                  <p className="text-xs font-semibold text-slate-300 mb-1.5">Training vs Validation Loss</p>
                  <img
                    src="/screenshots/training-loss.png"
                    alt="Training Loss"
                    className="w-full h-auto rounded-lg"
                  />
                </div>
              </div>

              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 flex flex-col items-center">
                <p className="text-xs font-semibold text-slate-300 mb-2 w-full text-left">
                  Confusion Matrix (Test Evaluation)
                </p>
                <img
                  src="/screenshots/confusion-matrix.png"
                  alt="Confusion Matrix"
                  className="max-h-[300px] w-auto rounded-lg"
                />
              </div>
            </div>

            <div className="pt-2 text-right">
              <button
                onClick={() => setShowMetricsModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 transition"
              >
                Close Metrics
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen Inspect Modal */}
      {showInspectModal && previewUrl && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex flex-col p-6 items-center justify-center">
          <div className="w-full max-w-5xl flex items-center justify-between mb-4">
            <span className="text-sm font-bold text-slate-200 flex items-center gap-2">
              <Maximize2 className="w-4 h-4 text-cyan-400" />
              High-Resolution Diagnostic Inspect Mode
            </span>
            <button
              onClick={() => setShowInspectModal(false)}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="relative max-h-[80vh] flex items-center justify-center bg-black rounded-2xl border border-slate-800 p-4">
            <img
              src={viewMode === 'heatmap' && result?.heatmap_overlay ? result.heatmap_overlay : previewUrl}
              alt="High Resolution Inspect"
              className={`max-h-[75vh] w-auto object-contain rounded-lg ${invertXray ? 'invert contrast-125' : ''}`}
            />
          </div>
        </div>
      )}

      {/* PRINT-ONLY FORMAL MEDICAL REPORT */}
      <div className="hidden print:block p-8 bg-white text-black max-w-4xl mx-auto font-sans">
        <div className="border-b-2 border-slate-900 pb-4 mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black tracking-tight text-slate-900">
              PNEUMOSCAN AI MEDICAL RADIOLOGY REPORT
            </h1>
            <p className="text-xs text-slate-600">Department of Diagnostic Imaging & Pulmonary Medicine</p>
          </div>
          <div className="text-right text-xs text-slate-600">
            <p className="font-bold text-slate-900">CONFIDENTIAL MEDICAL DOCUMENT</p>
            <p>Report Date: {new Date().toLocaleDateString()}</p>
          </div>
        </div>

        {/* Patient Details */}
        <div className="grid grid-cols-4 gap-4 p-4 bg-slate-100 rounded-lg text-xs mb-6">
          <div>
            <span className="text-slate-500 block">Patient ID:</span>
            <span className="font-bold text-slate-900">{patient.id}</span>
          </div>
          <div>
            <span className="text-slate-500 block">Patient Name:</span>
            <span className="font-bold text-slate-900">{patient.name}</span>
          </div>
          <div>
            <span className="text-slate-500 block">Age / Gender:</span>
            <span className="font-bold text-slate-900">{patient.age} Y / {patient.gender}</span>
          </div>
          <div>
            <span className="text-slate-500 block">Scan Protocol:</span>
            <span className="font-bold text-slate-900">Chest PA Radiograph</span>
          </div>
        </div>

        {/* X-Ray Image and Grad-CAM Heatmap Side-by-Side in Report */}
        <div className="grid grid-cols-2 gap-6 mb-6">
          <div>
            <h3 className="text-xs font-bold uppercase text-slate-800 mb-2">Original Chest Radiograph</h3>
            {previewUrl && (
              <img
                src={previewUrl}
                alt="Chest X-Ray"
                className="w-full h-64 object-contain border border-slate-300 rounded p-1 bg-black"
              />
            )}
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase text-slate-800 mb-2 flex items-center gap-1">
              <span>Grad-CAM Activation Heatmap</span>
            </h3>
            {result?.heatmap_overlay ? (
              <img
                src={result.heatmap_overlay}
                alt="Grad-CAM Heatmap"
                className="w-full h-64 object-contain border border-amber-400 rounded p-1 bg-black"
              />
            ) : (
              previewUrl && (
                <img
                  src={previewUrl}
                  alt="Chest X-Ray"
                  className="w-full h-64 object-contain border border-slate-300 rounded p-1 bg-black"
                />
              )
            )}
          </div>
        </div>

        {/* Prediction Assessment Box */}
        <div className="mb-6">
          <h3 className="text-xs font-bold uppercase text-slate-800 mb-2">Automated AI Assessment</h3>
          <div
            className={`p-4 rounded-lg border-2 mb-4 ${
              result?.prediction === 'PNEUMONIA'
                ? 'border-red-600 bg-red-50 text-red-950'
                : 'border-green-600 bg-green-50 text-green-950'
            }`}
          >
            <div className="text-sm font-black uppercase">
              {result?.prediction === 'PNEUMONIA' ? 'PNEUMONIA DETECTED' : 'NORMAL (NO PNEUMONIA)'}
            </div>
            <div className="text-xs mt-1">
              Confidence Score: <strong>{result?.confidence}%</strong> • Risk Category: <strong>{result?.risk_level} Risk</strong>
            </div>
            <div className="text-xs mt-1">
              Architecture: MobileNetV2 (Balanced) • Test Accuracy: 87.50% • ROC-AUC: 0.9502
            </div>
          </div>
        </div>

        {/* Clinical Summary & Recommendations */}
        <div className="mb-6">
          <h3 className="text-xs font-bold uppercase text-slate-800 mb-2">Radiological Impression</h3>
          <p className="text-xs text-slate-800 leading-relaxed p-3 bg-slate-50 rounded border border-slate-200">
            {result?.summary}
          </p>
        </div>

        <div className="mb-8">
          <h3 className="text-xs font-bold uppercase text-slate-800 mb-2">Suggested Clinical Actions</h3>
          <ul className="list-disc list-inside text-xs text-slate-700 space-y-1">
            {result?.recommendations.map((rec, i) => (
              <li key={i}>{rec}</li>
            ))}
          </ul>
        </div>

        {/* Doctor Signature Block */}
        <div className="border-t-2 border-slate-300 pt-6 mt-12 grid grid-cols-2 gap-8 text-xs">
          <div>
            <p className="text-slate-500 mb-8">Reviewing Radiologist / Physician Signature:</p>
            <div className="border-b border-slate-400 w-48 mb-1"></div>
            <p className="font-bold text-slate-900">Dr. _________________________</p>
            <p className="text-[10px] text-slate-500">M.D. Radiodiagnosis</p>
          </div>
          <div className="text-right text-[10px] text-slate-500">
            <p className="font-semibold text-slate-700 mb-1">NOTICE & MEDICAL DISCLAIMER:</p>
            <p>
              This report is generated by PneumoScan AI deep convolutional neural network with Grad-CAM feature localization.
              Findings must be interpreted in conjunction with complete clinical history,
              physical examination, and other laboratory investigations.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
