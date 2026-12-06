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
  Sliders,
  Printer,
  ChevronRight,
  Info,
  Sparkles,
  Zap,
  X,
  Flame,
  Maximize2,
  ZoomIn,
  ZoomOut,
  HeartPulse,
  Palette,
  Pencil,
  Check,
  Sun,
  Moon
} from 'lucide-react';
import confetti from 'canvas-confetti';

const MEDICAL_THEMES = [
  {
    id: 'clinical-teal',
    name: 'Medical Teal',
    subtitle: 'Clean Light',
    isDark: false,
    bgPreview: '#f1f7f7',
    accentPreview: '#0d9488',
  },
  {
    id: 'biolab-emerald',
    name: 'Health Mint',
    subtitle: 'Soft Green',
    isDark: false,
    bgPreview: '#f3faf6',
    accentPreview: '#059669',
  },
  {
    id: 'pacs-obsidian',
    name: 'Dark Teal',
    subtitle: 'Radiology Room',
    isDark: true,
    bgPreview: '#071114',
    accentPreview: '#14b8a6',
  },
  {
    id: 'cardiac-navy',
    name: 'Hospital Blue',
    subtitle: 'Night Mode',
    isDark: true,
    bgPreview: '#080f1e',
    accentPreview: '#0ea5e9',
  },
];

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
  const [editingPatient, setEditingPatient] = useState(false);

  // Theme State (persisted in localStorage)
  const [themeId, setThemeId] = useState(() => {
    try {
      return localStorage.getItem('pneumoscan_theme') || 'clinical-teal';
    } catch {
      return 'clinical-teal';
    }
  });

  const activeTheme = MEDICAL_THEMES.find((t) => t.id === themeId) || MEDICAL_THEMES[0];
  const isDark = activeTheme.isDark;

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', themeId);
    try {
      localStorage.setItem('pneumoscan_theme', themeId);
    } catch {
      // ignore storage errors
    }
  }, [themeId]);

  // Heatmap View Controls: 'original' | 'heatmap' | 'split'
  const [viewMode, setViewMode] = useState('heatmap');
  const [heatmapOpacity, setHeatmapOpacity] = useState(65);

  // Patient Details
  const [patient, setPatient] = useState({
    id: `PX-${Math.floor(1000 + Math.random() * 9000)}`,
    name: 'Guest Patient',
    age: '45',
    gender: 'Male',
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
      setError('Please upload a valid X-Ray image (JPG or PNG).');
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
      setError('Could not load sample X-Ray.');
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
        throw new Error(err.detail || 'Could not analyze image');
      }

      const data = await res.json();
      setResult(data);

      if (data.prediction === 'NORMAL') {
        confetti({
          particleCount: 55,
          spread: 65,
          origin: { y: 0.65 }
        });
      }
    } catch (err) {
      setError(err.message || 'Server connection error');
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

  const cardStyle = {
    backgroundColor: 'var(--card-bg)',
    borderColor: 'var(--border-main)',
  };

  const subtleCardStyle = {
    backgroundColor: 'var(--card-subtle)',
    borderColor: 'var(--border-main)',
  };

  return (
    <div
      className="min-h-screen flex flex-col font-sans transition-colors duration-300"
      style={{
        backgroundColor: 'var(--app-bg)',
        backgroundImage: 'var(--app-bg-accent)',
        color: 'var(--text-main)',
      }}
    >
      {/* SIMPLE CLEAN HEADER */}
      <header
        className="border-b backdrop-blur-md sticky top-0 z-40 no-print shadow-2xs transition-colors duration-300"
        style={{
          backgroundColor: 'var(--header-bg)',
          borderColor: 'var(--border-main)',
        }}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          {/* Brand Logo + Simple Title */}
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center shadow-sm text-white shrink-0"
              style={{
                background: `linear-gradient(135deg, var(--accent), var(--accent-secondary))`,
              }}
            >
              <HeartPulse className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-lg tracking-tight" style={{ color: 'var(--text-main)' }}>
                  PneumoScan <span style={{ color: 'var(--accent)' }}>AI</span>
                </span>
                <span
                  className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    backendHealth?.status === 'healthy'
                      ? isDark
                        ? 'bg-emerald-950 text-emerald-400'
                        : 'bg-emerald-50 text-emerald-700'
                      : isDark
                        ? 'bg-rose-950 text-rose-400'
                        : 'bg-rose-50 text-rose-700'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      backendHealth?.status === 'healthy' ? 'bg-emerald-500' : 'bg-rose-500'
                    }`}
                  />
                  {backendHealth?.status === 'healthy' ? 'Ready' : 'Offline'}
                </span>
              </div>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Chest X-Ray Pneumonia Checker
              </p>
            </div>
          </div>

          {/* Right Controls: Theme Color Option + Simple Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Medical Theme Selector */}
            <div
              className="flex items-center gap-1 px-2 py-1 rounded-xl border"
              style={subtleCardStyle}
              title="Change Theme Color"
            >
              <Palette className="w-3.5 h-3.5 mr-1 shrink-0" style={{ color: 'var(--accent)' }} />
              {MEDICAL_THEMES.map((theme) => {
                const selected = theme.id === themeId;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => setThemeId(theme.id)}
                    title={theme.name}
                    className={`flex items-center gap-1.5 px-2 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                      selected ? 'shadow-2xs' : 'opacity-70 hover:opacity-100'
                    }`}
                    style={
                      selected
                        ? {
                            backgroundColor: 'var(--card-bg)',
                            border: `1px solid var(--accent)`,
                            color: 'var(--text-main)',
                          }
                        : {
                            border: '1px solid transparent',
                            color: 'var(--text-muted)',
                          }
                    }
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-black/20 shrink-0"
                      style={{
                        background: `linear-gradient(135deg, ${theme.bgPreview} 45%, ${theme.accentPreview} 45%)`,
                      }}
                    />
                    <span className="hidden md:inline">{theme.name}</span>
                  </button>
                );
              })}
            </div>

            <button
              onClick={() => setShowMetricsModal(true)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition cursor-pointer"
              style={{
                backgroundColor: 'var(--card-bg)',
                borderColor: 'var(--border-main)',
                color: 'var(--text-main)',
              }}
            >
              <BarChart3 className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
              <span className="hidden sm:inline">Accuracy</span>
            </button>

            {result && (
              <button
                onClick={handlePrint}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-white shadow-sm transition cursor-pointer"
                style={{
                  background: `linear-gradient(135deg, var(--accent), var(--accent-secondary))`,
                }}
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print</span>
              </button>
            )}

            <button
              onClick={resetAll}
              title="Start Over"
              className="p-2 rounded-xl border transition cursor-pointer"
              style={{
                backgroundColor: 'var(--card-bg)',
                borderColor: 'var(--border-main)',
                color: 'var(--text-muted)',
              }}
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 flex flex-col gap-5 no-print">
        {/* SIMPLE HOME WELCOME STRIP */}
        <section
          className="rounded-2xl border px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          style={{
            background: 'var(--hero-bg)',
            borderColor: 'var(--border-main)',
          }}
        >
          <div>
            <h1 className="text-lg sm:text-xl font-extrabold" style={{ color: 'var(--text-main)' }}>
              Check Chest X-Ray for <span style={{ color: 'var(--accent)' }}>Pneumonia</span>
            </h1>
            <p className="text-xs sm:text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>
              Upload an X-Ray photo to see if lungs look healthy or show signs of infection.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="px-3 py-2 rounded-xl border text-center" style={cardStyle}>
              <div className="text-sm font-extrabold font-mono" style={{ color: 'var(--accent)' }}>
                87.5%
              </div>
              <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                Accuracy
              </div>
            </div>
            <div className="px-3 py-2 rounded-xl border text-center" style={cardStyle}>
              <div
                className={`text-sm font-extrabold font-mono ${
                  isDark ? 'text-emerald-400' : 'text-emerald-700'
                }`}
              >
                &lt; 1 sec
              </div>
              <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                Fast Result
              </div>
            </div>
          </div>
        </section>

        {/* TWO-COLUMN WORKSPACE */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* LEFT: X-RAY UPLOAD & VIEWER (7 cols) */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            {/* Compact Patient Bar */}
            <div className="border rounded-2xl px-4 py-3 shadow-2xs" style={cardStyle}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 text-xs">
                  <Stethoscope className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
                  <span className="font-bold" style={{ color: 'var(--text-main)' }}>
                    {patient.name}
                  </span>
                  <span style={{ color: 'var(--text-muted)' }}>
                    • {patient.age} yrs • {patient.gender}
                  </span>
                  <span className="hidden sm:inline font-mono text-[11px]" style={{ color: 'var(--text-soft)' }}>
                    ({patient.id})
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setEditingPatient(!editingPatient)}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition cursor-pointer"
                  style={
                    editingPatient
                      ? {
                          backgroundColor: 'var(--accent)',
                          borderColor: 'var(--accent)',
                          color: '#ffffff',
                        }
                      : {
                          backgroundColor: 'var(--card-subtle)',
                          borderColor: 'var(--border-main)',
                          color: 'var(--text-muted)',
                        }
                  }
                >
                  {editingPatient ? <Check className="w-3 h-3" /> : <Pencil className="w-3 h-3" />}
                  <span>{editingPatient ? 'Done' : 'Edit Info'}</span>
                </button>
              </div>

              {editingPatient && (
                <div
                  className="mt-3 pt-3 border-t grid grid-cols-2 sm:grid-cols-4 gap-2.5"
                  style={{ borderColor: 'var(--border-main)' }}
                >
                  <input
                    type="text"
                    placeholder="Patient ID"
                    value={patient.id}
                    onChange={(e) => setPatient({ ...patient, id: e.target.value })}
                    className="px-2.5 py-1.5 rounded-lg border text-xs font-mono outline-none"
                    style={{
                      backgroundColor: 'var(--input-bg)',
                      borderColor: 'var(--border-strong)',
                      color: 'var(--text-main)',
                    }}
                  />
                  <input
                    type="text"
                    placeholder="Name"
                    value={patient.name}
                    onChange={(e) => setPatient({ ...patient, name: e.target.value })}
                    className="px-2.5 py-1.5 rounded-lg border text-xs outline-none"
                    style={{
                      backgroundColor: 'var(--input-bg)',
                      borderColor: 'var(--border-strong)',
                      color: 'var(--text-main)',
                    }}
                  />
                  <input
                    type="text"
                    placeholder="Age"
                    value={patient.age}
                    onChange={(e) => setPatient({ ...patient, age: e.target.value })}
                    className="px-2.5 py-1.5 rounded-lg border text-xs outline-none"
                    style={{
                      backgroundColor: 'var(--input-bg)',
                      borderColor: 'var(--border-strong)',
                      color: 'var(--text-main)',
                    }}
                  />
                  <select
                    value={patient.gender}
                    onChange={(e) => setPatient({ ...patient, gender: e.target.value })}
                    className="px-2.5 py-1.5 rounded-lg border text-xs outline-none"
                    style={{
                      backgroundColor: 'var(--input-bg)',
                      borderColor: 'var(--border-strong)',
                      color: 'var(--text-main)',
                    }}
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              )}
            </div>

            {/* X-Ray Box */}
            <div className="border rounded-2xl p-4 sm:p-5 flex flex-col gap-4 shadow-2xs" style={cardStyle}>
              {/* Toolbar (shows controls when image is selected) */}
              {previewUrl && (
                <div
                  className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b"
                  style={{ borderColor: 'var(--border-main)' }}
                >
                  {result?.heatmap_overlay ? (
                    <div className="flex items-center p-1 rounded-xl border text-xs" style={subtleCardStyle}>
                      <button
                        onClick={() => setViewMode('original')}
                        className="px-2.5 py-1 rounded-lg font-medium transition cursor-pointer"
                        style={
                          viewMode === 'original'
                            ? { backgroundColor: 'var(--card-bg)', color: 'var(--text-main)' }
                            : { color: 'var(--text-muted)' }
                        }
                      >
                        Normal View
                      </button>
                      <button
                        onClick={() => setViewMode('heatmap')}
                        className={`px-2.5 py-1 rounded-lg font-bold flex items-center gap-1 transition cursor-pointer ${
                          viewMode === 'heatmap' ? 'bg-orange-600 text-white' : ''
                        }`}
                        style={viewMode !== 'heatmap' ? { color: 'var(--text-muted)' } : undefined}
                      >
                        <Flame className="w-3.5 h-3.5" />
                        <span>Heatmap</span>
                      </button>
                      <button
                        onClick={() => setViewMode('split')}
                        className="px-2.5 py-1 rounded-lg font-medium transition cursor-pointer"
                        style={
                          viewMode === 'split'
                            ? { backgroundColor: 'var(--accent)', color: '#ffffff' }
                            : { color: 'var(--text-muted)' }
                        }
                      >
                        Compare
                      </button>
                    </div>
                  ) : (
                    <span className="text-xs font-bold" style={{ color: 'var(--text-main)' }}>
                      Selected X-Ray
                    </span>
                  )}

                  <div className="flex items-center gap-1.5">
                    <div className="flex items-center p-0.5 rounded-lg border" style={subtleCardStyle}>
                      <button
                        onClick={() => setZoomLevel((z) => Math.max(z - 0.2, 0.8))}
                        title="Zoom Out"
                        className="p-1 cursor-pointer"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        <ZoomOut className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-[10px] font-mono px-1 font-bold" style={{ color: 'var(--text-main)' }}>
                        {Math.round(zoomLevel * 100)}%
                      </span>
                      <button
                        onClick={() => setZoomLevel((z) => Math.min(z + 0.2, 2.0))}
                        title="Zoom In"
                        className="p-1 cursor-pointer"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        <ZoomIn className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <button
                      onClick={() => setInvertXray(!invertXray)}
                      title="Invert Colors"
                      className="px-2 py-1 text-xs rounded-lg border font-medium flex items-center gap-1 cursor-pointer"
                      style={
                        invertXray
                          ? {
                              backgroundColor: 'var(--accent-soft)',
                              borderColor: 'var(--accent)',
                              color: 'var(--accent-text)',
                            }
                          : {
                              backgroundColor: 'var(--card-subtle)',
                              borderColor: 'var(--border-main)',
                              color: 'var(--text-muted)',
                            }
                      }
                    >
                      <Sliders className="w-3 h-3" />
                      <span>Invert</span>
                    </button>

                    <button
                      onClick={() => setShowInspectModal(true)}
                      title="Full Screen"
                      className="p-1.5 rounded-lg border cursor-pointer"
                      style={{
                        backgroundColor: 'var(--card-subtle)',
                        borderColor: 'var(--border-main)',
                        color: 'var(--text-main)',
                      }}
                    >
                      <Maximize2 className="w-3.5 h-3.5" />
                    </button>

                    <button
                      onClick={resetAll}
                      title="Remove"
                      className="p-1.5 rounded-lg hover:text-rose-500 cursor-pointer"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* Upload Dropzone / Viewer */}
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleDrop}
                onClick={() => !previewUrl && fileInputRef.current?.click()}
                className={`min-h-[360px] rounded-xl border-2 border-dashed flex flex-col items-center justify-center p-5 transition relative overflow-hidden ${
                  previewUrl ? 'bg-[#05090c]' : 'cursor-pointer'
                }`}
                style={
                  previewUrl
                    ? { borderColor: 'var(--border-strong)' }
                    : {
                        backgroundColor: 'var(--card-subtle)',
                        borderColor: 'var(--border-strong)',
                      }
                }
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
                        className="relative max-h-[340px] flex items-center justify-center transition-transform duration-200"
                        style={{ transform: `scale(${zoomLevel})` }}
                      >
                        <img
                          src={previewUrl}
                          alt="Chest X-Ray"
                          className={`max-h-[330px] w-auto object-contain rounded-lg transition duration-200 ${
                            invertXray ? 'invert contrast-125' : ''
                          }`}
                        />
                        {result?.pure_heatmap && viewMode === 'heatmap' && (
                          <img
                            src={result.pure_heatmap}
                            alt="Infection Heatmap"
                            style={{ opacity: heatmapOpacity / 100 }}
                            className="absolute inset-0 max-h-[330px] w-full h-full object-contain rounded-lg pointer-events-none mix-blend-screen transition-opacity duration-150"
                          />
                        )}
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-3 w-full">
                        <div className="flex flex-col items-center">
                          <span className="text-[11px] font-bold text-slate-300 mb-1.5">Original X-Ray</span>
                          <img
                            src={previewUrl}
                            alt="Original"
                            className="max-h-[300px] w-auto object-contain rounded-lg border border-slate-800 bg-black"
                          />
                        </div>
                        <div className="flex flex-col items-center">
                          <span className="text-[11px] font-bold text-amber-400 mb-1.5 flex items-center gap-1">
                            <Flame className="w-3.5 h-3.5" /> Affected Areas
                          </span>
                          <img
                            src={result?.heatmap_overlay || previewUrl}
                            alt="Heatmap"
                            className="max-h-[300px] w-auto object-contain rounded-lg border border-amber-900/60 bg-black"
                          />
                        </div>
                      </div>
                    )}

                    {analyzing && (
                      <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-xs flex flex-col items-center justify-center rounded-lg">
                        <div
                          className="w-12 h-12 rounded-full border-4 border-white/15 animate-spin mb-3"
                          style={{ borderTopColor: 'var(--accent)' }}
                        />
                        <p className="text-sm font-bold text-white">Checking X-Ray...</p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-col items-center text-center max-w-xs">
                    <div
                      className="w-14 h-14 rounded-2xl border flex items-center justify-center mb-3"
                      style={{
                        backgroundColor: 'var(--accent-soft)',
                        borderColor: 'var(--accent-border)',
                        color: 'var(--accent)',
                      }}
                    >
                      <Upload className="w-6 h-6" />
                    </div>
                    <p className="text-sm font-bold" style={{ color: 'var(--text-main)' }}>
                      Upload Chest X-Ray Photo
                    </p>
                    <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                      Click here or drop a JPG / PNG file
                    </p>
                  </div>
                )}
              </div>

              {/* Simple Heatmap Brightness Bar */}
              {result?.pure_heatmap && viewMode === 'heatmap' && (
                <div
                  className="border p-3 rounded-xl flex flex-wrap items-center justify-between gap-3"
                  style={subtleCardStyle}
                >
                  <div className="flex items-center gap-2.5">
                    <Flame className="w-4 h-4 text-orange-500 shrink-0" />
                    <span className="text-xs font-semibold" style={{ color: 'var(--text-main)' }}>
                      Heatmap Brightness:
                    </span>
                    <input
                      type="range"
                      min="10"
                      max="100"
                      value={heatmapOpacity}
                      onChange={(e) => setHeatmapOpacity(Number(e.target.value))}
                      className="w-28 accent-orange-500 cursor-pointer"
                    />
                    <span className="text-xs font-mono font-bold text-orange-500">{heatmapOpacity}%</span>
                  </div>

                  <div className="flex items-center gap-2 text-[11px]">
                    <span style={{ color: 'var(--text-muted)' }}>Healthy</span>
                    <div className="w-24 h-2 rounded-full bg-gradient-to-r from-blue-600 via-yellow-400 to-red-600" />
                    <span className={`font-bold ${isDark ? 'text-rose-400' : 'text-rose-600'}`}>Infected Area</span>
                  </div>
                </div>
              )}

              {/* Primary Action Row */}
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-4 py-2 text-xs font-semibold rounded-xl border transition cursor-pointer"
                  style={{
                    backgroundColor: 'var(--card-subtle)',
                    borderColor: 'var(--border-main)',
                    color: 'var(--text-main)',
                  }}
                >
                  Browse File
                </button>

                <button
                  type="button"
                  disabled={!selectedFile || analyzing}
                  onClick={runDiagnosis}
                  className="px-6 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wide flex items-center gap-2 shadow-sm transition cursor-pointer disabled:cursor-not-allowed"
                  style={
                    !selectedFile || analyzing
                      ? {
                          backgroundColor: 'var(--input-bg)',
                          color: 'var(--text-soft)',
                          border: `1px solid var(--border-main)`,
                        }
                      : {
                          background: `linear-gradient(135deg, var(--accent), var(--accent-secondary))`,
                          color: '#ffffff',
                        }
                  }
                >
                  <Zap className="w-4 h-4" />
                  <span>{analyzing ? 'Checking...' : 'Check X-Ray'}</span>
                </button>
              </div>
            </div>

            {/* Sample Images */}
            {samples.length > 0 && (
              <div className="border rounded-2xl p-4 shadow-2xs" style={cardStyle}>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-bold flex items-center gap-1.5" style={{ color: 'var(--text-main)' }}>
                    <Sparkles className="w-4 h-4 text-amber-500" />
                    Try a Sample X-Ray
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {samples.map((sample) => (
                    <button
                      key={sample.id}
                      onClick={() => loadSample(sample)}
                      className="group border p-2 rounded-xl transition text-left flex flex-col gap-1.5 cursor-pointer hover:scale-[1.02]"
                      style={subtleCardStyle}
                    >
                      <div className="w-full h-20 rounded-lg overflow-hidden bg-black relative">
                        <img
                          src={sample.url}
                          alt={sample.title}
                          className="w-full h-full object-cover opacity-85 group-hover:opacity-100 transition"
                        />
                        <span
                          className={`absolute top-1 right-1 text-[9px] font-bold px-1.5 py-0.5 rounded ${
                            sample.type === 'PNEUMONIA'
                              ? 'bg-rose-950/95 text-rose-300'
                              : 'bg-emerald-950/95 text-emerald-300'
                          }`}
                        >
                          {sample.type === 'PNEUMONIA' ? 'Infected' : 'Normal'}
                        </span>
                      </div>
                      <span className="text-[11px] font-semibold truncate w-full" style={{ color: 'var(--text-main)' }}>
                        {sample.title}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* RIGHT: SIMPLE RESULT OR HOW-IT-WORKS PANEL (5 cols) */}
          <div className="lg:col-span-5 flex flex-col gap-4">
            {error && (
              <div
                className={`border p-4 rounded-2xl flex items-start gap-3 ${
                  isDark
                    ? 'bg-rose-950/50 border-rose-800/80 text-rose-200'
                    : 'bg-rose-50 border-rose-200 text-rose-900'
                }`}
              >
                <AlertTriangle className={`w-5 h-5 shrink-0 ${isDark ? 'text-rose-400' : 'text-rose-600'}`} />
                <p className="text-xs">{error}</p>
              </div>
            )}

            {result ? (
              <div className="flex flex-col gap-4">
                {/* Main Result Card */}
                <div
                  className={`border rounded-2xl p-5 shadow-sm ${
                    result.prediction === 'PNEUMONIA'
                      ? isDark
                        ? 'bg-gradient-to-b from-rose-950/75 to-slate-900 border-rose-800/70'
                        : 'bg-gradient-to-b from-rose-50 to-white border-rose-200'
                      : isDark
                        ? 'bg-gradient-to-b from-emerald-950/75 to-slate-900 border-emerald-800/70'
                        : 'bg-gradient-to-b from-emerald-50 to-white border-emerald-200'
                  }`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                      Scan Result
                    </span>
                    <span
                      className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${
                        result.prediction === 'PNEUMONIA'
                          ? isDark
                            ? 'bg-rose-900/70 text-rose-300 border-rose-700'
                            : 'bg-rose-100 text-rose-700 border-rose-300'
                          : isDark
                            ? 'bg-emerald-900/70 text-emerald-300 border-emerald-700'
                            : 'bg-emerald-100 text-emerald-700 border-emerald-300'
                      }`}
                    >
                      {result.risk_level} Risk
                    </span>
                  </div>

                  <div className="flex items-center gap-3.5 my-2">
                    {result.prediction === 'PNEUMONIA' ? (
                      <div
                        className={`w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0 ${
                          isDark
                            ? 'bg-rose-900/60 border-rose-700 text-rose-400'
                            : 'bg-rose-100 border-rose-300 text-rose-600'
                        }`}
                      >
                        <AlertTriangle className="w-7 h-7" />
                      </div>
                    ) : (
                      <div
                        className={`w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0 ${
                          isDark
                            ? 'bg-emerald-900/60 border-emerald-700 text-emerald-400'
                            : 'bg-emerald-100 border-emerald-300 text-emerald-600'
                        }`}
                      >
                        <CheckCircle2 className="w-7 h-7" />
                      </div>
                    )}

                    <div>
                      <h3 className="text-xl sm:text-2xl font-black" style={{ color: 'var(--text-main)' }}>
                        {result.prediction === 'PNEUMONIA' ? 'Pneumonia Found' : 'Lungs Look Normal'}
                      </h3>
                      <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                        Confidence:{' '}
                        <span className="font-mono font-bold" style={{ color: 'var(--accent)' }}>
                          {result.confidence}%
                        </span>
                      </p>
                    </div>
                  </div>

                  {/* Simple Probability Bars */}
                  <div className="mt-4 space-y-3 pt-4 border-t" style={{ borderColor: 'var(--border-main)' }}>
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="font-semibold" style={{ color: 'var(--text-main)' }}>
                          Pneumonia Chance
                        </span>
                        <span className={`font-mono font-bold ${isDark ? 'text-rose-400' : 'text-rose-600'}`}>
                          {(result.probabilities.PNEUMONIA * 100).toFixed(1)}%
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--input-bg)' }}>
                        <div
                          className="h-full bg-rose-500 rounded-full transition-all duration-700"
                          style={{ width: `${result.probabilities.PNEUMONIA * 100}%` }}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="font-semibold" style={{ color: 'var(--text-main)' }}>
                          Healthy Lung Chance
                        </span>
                        <span className={`font-mono font-bold ${isDark ? 'text-emerald-400' : 'text-emerald-700'}`}>
                          {(result.probabilities.NORMAL * 100).toFixed(1)}%
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--input-bg)' }}>
                        <div
                          className="h-full bg-emerald-500 rounded-full transition-all duration-700"
                          style={{ width: `${result.probabilities.NORMAL * 100}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Short Explanation & Next Steps */}
                <div className="border rounded-2xl p-4.5 space-y-4 shadow-2xs" style={cardStyle}>
                  <div>
                    <h4 className="text-xs font-bold mb-1.5 flex items-center gap-1.5" style={{ color: 'var(--text-main)' }}>
                      <FileText className="w-4 h-4" style={{ color: 'var(--accent)' }} />
                      Summary
                    </h4>
                    <p
                      className="text-xs leading-relaxed p-3 rounded-xl border"
                      style={{ ...subtleCardStyle, color: 'var(--text-main)' }}
                    >
                      {result.summary}
                    </p>
                  </div>

                  <div>
                    <h4 className="text-xs font-bold mb-2 flex items-center gap-1.5" style={{ color: 'var(--text-main)' }}>
                      <ShieldCheck className="w-4 h-4" style={{ color: 'var(--accent-secondary)' }} />
                      Recommended Next Steps
                    </h4>
                    <ul className="space-y-1.5">
                      {result.recommendations.slice(0, 3).map((rec, idx) => (
                        <li
                          key={idx}
                          className="text-xs border p-2.5 rounded-xl flex items-start gap-2"
                          style={{ ...subtleCardStyle, color: 'var(--text-main)' }}
                        >
                          <ChevronRight className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: 'var(--accent)' }} />
                          <span>{rec}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div
                    className="text-[11px] p-2.5 rounded-xl border flex items-start gap-2"
                    style={{ ...subtleCardStyle, color: 'var(--text-muted)' }}
                  >
                    <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>AI screening help only. Please confirm with a doctor.</span>
                  </div>
                </div>
              </div>
            ) : (
              /* SIMPLE HOME GUIDE BEFORE SCAN */
              <div className="border rounded-2xl p-6 flex flex-col justify-between gap-5 shadow-2xs h-full" style={cardStyle}>
                <div>
                  <div className="flex items-center gap-3 pb-4 border-b" style={{ borderColor: 'var(--border-main)' }}>
                    <div
                      className="w-10 h-10 rounded-xl border flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: 'var(--accent-soft)',
                        borderColor: 'var(--accent-border)',
                        color: 'var(--accent)',
                      }}
                    >
                      <HeartPulse className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-extrabold" style={{ color: 'var(--text-main)' }}>
                        How It Works
                      </h3>
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        3 easy steps to check an X-Ray
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 space-y-3">
                    <div className="flex items-center gap-3 p-3.5 rounded-xl border" style={subtleCardStyle}>
                      <span
                        className="w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center text-white shrink-0"
                        style={{ backgroundColor: 'var(--accent)' }}
                      >
                        1
                      </span>
                      <p className="text-xs font-medium" style={{ color: 'var(--text-main)' }}>
                        Upload an X-Ray image or choose a sample scan
                      </p>
                    </div>

                    <div className="flex items-center gap-3 p-3.5 rounded-xl border" style={subtleCardStyle}>
                      <span
                        className="w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center text-white shrink-0"
                        style={{ backgroundColor: 'var(--accent-secondary)' }}
                      >
                        2
                      </span>
                      <p className="text-xs font-medium" style={{ color: 'var(--text-main)' }}>
                        Click <strong>Check X-Ray</strong> to run the AI scan
                      </p>
                    </div>

                    <div className="flex items-center gap-3 p-3.5 rounded-xl border" style={subtleCardStyle}>
                      <span className="w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center text-white bg-orange-600 shrink-0">
                        3
                      </span>
                      <p className="text-xs font-medium" style={{ color: 'var(--text-main)' }}>
                        See the result &amp; red heatmap showing affected spots
                      </p>
                    </div>
                  </div>

                  {samples.length > 0 && (
                    <div className="mt-5 pt-4 border-t" style={{ borderColor: 'var(--border-main)' }}>
                      <p className="text-xs font-bold mb-2.5" style={{ color: 'var(--text-muted)' }}>
                        Quick Demo:
                      </p>
                      <div className="grid grid-cols-2 gap-2.5">
                        {samples.slice(0, 2).map((sample) => (
                          <button
                            key={sample.id}
                            type="button"
                            onClick={() => loadSample(sample)}
                            className="px-3 py-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition hover:scale-[1.02] cursor-pointer"
                            style={{
                              backgroundColor: 'var(--accent-soft)',
                              borderColor: 'var(--accent-border)',
                              color: 'var(--accent-text)',
                            }}
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>{sample.type === 'PNEUMONIA' ? 'Try Pneumonia' : 'Try Normal'}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div
                  className="text-[11px] p-3 rounded-xl border flex items-start gap-2"
                  style={{ ...subtleCardStyle, color: 'var(--text-muted)' }}
                >
                  <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--accent)' }} />
                  <span>For screening support only. Always verify results with a qualified doctor.</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* SIMPLE CLEAN FOOTER */}
      <footer
        className="border-t mt-auto py-5 px-6 no-print transition-colors duration-300"
        style={{
          backgroundColor: 'var(--footer-bg)',
          borderColor: 'var(--border-main)',
          color: 'var(--text-muted)',
        }}
      >
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-2">
            <HeartPulse className="w-4 h-4" style={{ color: 'var(--accent)' }} />
            <span className="font-bold" style={{ color: 'var(--text-main)' }}>
              PneumoScan AI
            </span>
            <span>• Chest X-Ray Screening Tool</span>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <button
              onClick={() => setShowMetricsModal(true)}
              className="font-semibold cursor-pointer hover:underline"
              style={{ color: 'var(--accent-text)' }}
            >
              View Model Accuracy Charts
            </button>
            <span className="flex items-center gap-1 font-mono text-[11px]">
              {isDark ? <Moon className="w-3 h-3" /> : <Sun className="w-3 h-3" />}
              {activeTheme.name}
            </span>
          </div>
        </div>
      </footer>

      {/* Model Performance Modal */}
      {showMetricsModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            className="border rounded-3xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 flex flex-col gap-5 shadow-2xl"
            style={cardStyle}
          >
            <div className="flex items-center justify-between border-b pb-4" style={{ borderColor: 'var(--border-main)' }}>
              <div className="flex items-center gap-2.5">
                <BarChart3 className="w-5 h-5" style={{ color: 'var(--accent)' }} />
                <h3 className="text-lg font-bold" style={{ color: 'var(--text-main)' }}>
                  AI Model Accuracy &amp; Test Charts
                </h3>
              </div>
              <button
                onClick={() => setShowMetricsModal(false)}
                className="p-1.5 rounded-lg transition cursor-pointer"
                style={{ color: 'var(--text-muted)' }}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="border p-3 rounded-xl" style={subtleCardStyle}>
                <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Test Accuracy</p>
                <p className="text-xl font-extrabold font-mono mt-0.5" style={{ color: 'var(--accent)' }}>87.50%</p>
              </div>
              <div className="border p-3 rounded-xl" style={subtleCardStyle}>
                <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>ROC-AUC</p>
                <p className={`text-xl font-extrabold font-mono mt-0.5 ${isDark ? 'text-emerald-400' : 'text-emerald-700'}`}>0.9502</p>
              </div>
              <div className="border p-3 rounded-xl" style={subtleCardStyle}>
                <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Pneumonia Recall</p>
                <p className={`text-xl font-extrabold font-mono mt-0.5 ${isDark ? 'text-sky-400' : 'text-sky-700'}`}>93.0%</p>
              </div>
              <div className="border p-3 rounded-xl" style={subtleCardStyle}>
                <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Normal Recall</p>
                <p className={`text-xl font-extrabold font-mono mt-0.5 ${isDark ? 'text-amber-400' : 'text-amber-700'}`}>79.0%</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-2 rounded-xl border" style={subtleCardStyle}>
                <p className="text-xs font-semibold mb-1.5" style={{ color: 'var(--text-main)' }}>Accuracy Curve</p>
                <img src="/screenshots/training-accuracy.png" alt="Training Accuracy" className="w-full h-auto rounded-lg" />
              </div>
              <div className="p-2 rounded-xl border" style={subtleCardStyle}>
                <p className="text-xs font-semibold mb-1.5" style={{ color: 'var(--text-main)' }}>Loss Curve</p>
                <img src="/screenshots/training-loss.png" alt="Training Loss" className="w-full h-auto rounded-lg" />
              </div>
            </div>

            <div className="p-3 rounded-xl border flex flex-col items-center" style={subtleCardStyle}>
              <p className="text-xs font-semibold mb-2 w-full text-left" style={{ color: 'var(--text-main)' }}>
                Confusion Matrix (624 Test Scans)
              </p>
              <img src="/screenshots/confusion-matrix.png" alt="Confusion Matrix" className="max-h-[300px] w-auto rounded-lg" />
            </div>

            <div className="text-right">
              <button
                onClick={() => setShowMetricsModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-white transition cursor-pointer"
                style={{ backgroundColor: 'var(--accent)' }}
              >
                Close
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
              <Maximize2 className="w-4 h-4" style={{ color: 'var(--accent)' }} />
              X-Ray Fullscreen View
            </span>
            <button
              onClick={() => setShowInspectModal(false)}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="relative max-h-[80vh] flex items-center justify-center bg-black rounded-2xl border border-slate-800 p-4">
            <img
              src={viewMode === 'heatmap' && result?.heatmap_overlay ? result.heatmap_overlay : previewUrl}
              alt="Fullscreen X-Ray"
              className={`max-h-[75vh] w-auto object-contain rounded-lg ${invertXray ? 'invert contrast-125' : ''}`}
            />
          </div>
        </div>
      )}

      {/* PRINT-ONLY MEDICAL REPORT */}
      <div className="hidden print:block p-8 bg-white text-black max-w-4xl mx-auto font-sans">
        <div className="border-b-2 border-slate-900 pb-4 mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black tracking-tight text-slate-900">
              PNEUMOSCAN AI CHEST X-RAY REPORT
            </h1>
            <p className="text-xs text-slate-600">Automated Pneumonia Screening Summary</p>
          </div>
          <div className="text-right text-xs text-slate-600">
            <p className="font-bold text-slate-900">SCREENING REPORT</p>
            <p>Date: {new Date().toLocaleDateString()}</p>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-4 p-4 bg-slate-100 rounded-lg text-xs mb-6">
          <div>
            <span className="text-slate-500 block">Patient ID:</span>
            <span className="font-bold text-slate-900">{patient.id}</span>
          </div>
          <div>
            <span className="text-slate-500 block">Name:</span>
            <span className="font-bold text-slate-900">{patient.name}</span>
          </div>
          <div>
            <span className="text-slate-500 block">Age / Gender:</span>
            <span className="font-bold text-slate-900">{patient.age} Y / {patient.gender}</span>
          </div>
          <div>
            <span className="text-slate-500 block">Scan Type:</span>
            <span className="font-bold text-slate-900">Chest X-Ray</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-6 mb-6">
          <div>
            <h3 className="text-xs font-bold uppercase text-slate-800 mb-2">Original X-Ray</h3>
            {previewUrl && (
              <img
                src={previewUrl}
                alt="Chest X-Ray"
                className="w-full h-64 object-contain border border-slate-300 rounded p-1 bg-black"
              />
            )}
          </div>
          <div>
            <h3 className="text-xs font-bold uppercase text-slate-800 mb-2">Affected Area Heatmap</h3>
            {result?.heatmap_overlay ? (
              <img
                src={result.heatmap_overlay}
                alt="Heatmap"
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

        <div className="mb-6">
          <div
            className={`p-4 rounded-lg border-2 ${
              result?.prediction === 'PNEUMONIA'
                ? 'border-red-600 bg-red-50 text-red-950'
                : 'border-green-600 bg-green-50 text-green-950'
            }`}
          >
            <div className="text-sm font-black uppercase">
              {result?.prediction === 'PNEUMONIA' ? 'PNEUMONIA FOUND' : 'LUNGS LOOK NORMAL'}
            </div>
            <div className="text-xs mt-1">
              Confidence: <strong>{result?.confidence}%</strong> • Risk Level: <strong>{result?.risk_level} Risk</strong>
            </div>
          </div>
        </div>

        <div className="mb-6">
          <h3 className="text-xs font-bold uppercase text-slate-800 mb-2">Summary</h3>
          <p className="text-xs text-slate-800 leading-relaxed p-3 bg-slate-50 rounded border border-slate-200">
            {result?.summary}
          </p>
        </div>

        <div className="mb-8">
          <h3 className="text-xs font-bold uppercase text-slate-800 mb-2">Suggested Next Steps</h3>
          <ul className="list-disc list-inside text-xs text-slate-700 space-y-1">
            {result?.recommendations.map((rec, i) => (
              <li key={i}>{rec}</li>
            ))}
          </ul>
        </div>

        <div className="border-t-2 border-slate-300 pt-6 mt-12 grid grid-cols-2 gap-8 text-xs">
          <div>
            <p className="text-slate-500 mb-8">Doctor Signature:</p>
            <div className="border-b border-slate-400 w-48 mb-1"></div>
            <p className="font-bold text-slate-900">Dr. _________________________</p>
          </div>
          <div className="text-right text-[10px] text-slate-500">
            <p className="font-semibold text-slate-700 mb-1">DISCLAIMER:</p>
            <p>
              This AI report is for screening assistance only. Final diagnosis must be made by a licensed physician.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
