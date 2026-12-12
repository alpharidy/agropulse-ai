import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Download,
  Flag,
  ImagePlus,
  Loader2,
  RefreshCw,
  Save,
  ShieldAlert,
  Trash2,
  Volume2,
  WifiOff,
  X,
} from 'lucide-react';
import { addDoc, collection, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { DashboardLayout } from '../components/DashboardLayout';
import { LanguageBar } from '../components/LanguageBar';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { PRIORITY_CROP_NAMES } from '../data/agriculturalKnowledge';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { queuePendingSync, saveScanOffline } from '../lib/offlineDb';
import type { DiagnosisResultPayload, ScanRecord } from '../types';

async function compressImageFile(
  fileOrBlob: Blob,
  maxWidth = 1024,
  quality = 0.82
): Promise<{ fullDataUrl: string; previewDataUrl: string }> {
  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read selected image file.'));
    reader.readAsDataURL(fileOrBlob);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Invalid or unsupported image file.'));
    el.src = rawDataUrl;
  });

  const scale = Math.min(1, maxWidth / img.width);
  const w = Math.round(img.width * scale);
  const h = Math.round(img.height * scale);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unsupported.');
  ctx.drawImage(img, 0, 0, w, h);
  const fullDataUrl = canvas.toDataURL('image/jpeg', quality);

  // Small thumbnail <= 150 KB for consented Firestore scan history
  const thumbScale = Math.min(1, 360 / img.width);
  const tw = Math.round(img.width * thumbScale);
  const th = Math.round(img.height * thumbScale);
  const tCanvas = document.createElement('canvas');
  tCanvas.width = tw;
  tCanvas.height = th;
  const tCtx = tCanvas.getContext('2d');
  tCtx?.drawImage(img, 0, 0, tw, th);
  const previewDataUrl = tCanvas.toDataURL('image/jpeg', 0.65);

  return { fullDataUrl, previewDataUrl };
}

export function downloadDiagnosisTextReport(data: {
  id?: string;
  cropName: string;
  plantDetected: string;
  condition: string;
  confidence: number;
  imageQuality: string;
  severity: string;
  symptoms: string[];
  possibleCauses: string[];
  recommendedActions: string[];
  preventionTips: string[];
  limitations: string[];
  analyzedAt: string;
  notes?: string;
}) {
  const lines = [
    'AGROPULSE — AI CROP HEALTH ASSESSMENT REPORT',
    '===========================================',
    `Report ID: ${data.id || 'Unsaved Assessment'}`,
    `Date & Time: ${new Date(data.analyzedAt).toLocaleString()}`,
    `Selected Crop: ${data.cropName}`,
    `Plant Detected: ${data.plantDetected}`,
    `Condition / Assessment: ${data.condition}`,
    `Severity Indicator: ${data.severity}`,
    `Image Quality: ${data.imageQuality}`,
    `Visual Confidence Assessment: ${data.confidence > 0 ? `${Math.round(data.confidence * 100)}%` : 'Undetermined'}`,
    '',
    'NOTE: Confidence reflects the AI model’s visual pattern assessment, not a clinically validated probability.',
    '',
    'OBSERVED SYMPTOMS:',
    ...(data.symptoms.length ? data.symptoms.map((s) => `- ${s}`) : ['- None clearly identified']),
    '',
    'POSSIBLE CAUSES:',
    ...(data.possibleCauses.length ? data.possibleCauses.map((c) => `- ${c}`) : ['- Not determined']),
    '',
    'RECOMMENDED MANAGEMENT ACTIONS:',
    ...(data.recommendedActions.length ? data.recommendedActions.map((a) => `- ${a}`) : ['- Consult an extension officer']),
    '',
    'PREVENTION TIPS:',
    ...(data.preventionTips.length ? data.preventionTips.map((p) => `- ${p}`) : ['- Maintain good field sanitation']),
    '',
    'LIMITATIONS & OBSERVATIONS:',
    ...(data.limitations.length ? data.limitations.map((l) => `- ${l}`) : ['- None noted']),
    ...(data.notes ? ['', 'FARMER NOTES:', data.notes] : []),
    '',
    'DISCLAIMER:',
    'AgroPulse provides AI-assisted agricultural guidance. Its predictions are not a substitute for professional diagnosis from a qualified agricultural extension officer or plant-health specialist.',
  ];

  const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `agropulse-diagnosis-${(data.cropName || 'crop').toLowerCase().replace(/\s+/g, '-')}.txt`;
  a.click();
  URL.revokeObjectURL(url);
}

export const DiagnosePage: React.FC = () => {
  const { user, privateInfo, refreshProfile } = useAuth();
  const { language, t, speak } = useLanguage();
  const isOnline = useOnlineStatus();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraCaptureInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [selectedCrop, setSelectedCrop] = useState<string>('Auto-detect');
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);
  const [previewThumbUrl, setPreviewThumbUrl] = useState<string | null>(null);
  const [consentRetainImage, setConsentRetainImage] = useState<boolean>(
    privateInfo?.consentImageRetention ?? true
  );
  const [notes, setNotes] = useState('');

  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const [analyzing, setAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [result, setResult] = useState<DiagnosisResultPayload | null>(null);

  const [saving, setSaving] = useState(false);
  const [savedScanId, setSavedScanId] = useState<string | null>(null);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  const [reportWrongOpen, setReportWrongOpen] = useState(false);
  const [wrongReason, setWrongReason] = useState('');
  const [wrongSubmitted, setWrongSubmitted] = useState(false);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAnalysisError(null);
    setResult(null);
    setSavedScanId(null);
    setSaveMessage(null);

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setAnalysisError('Please choose a JPEG, PNG, or WebP leaf image.');
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      setAnalysisError('Selected file is too large. Please choose an image under 12 MB.');
      return;
    }

    try {
      const { fullDataUrl, previewDataUrl } = await compressImageFile(file);
      setImageDataUrl(fullDataUrl);
      setPreviewThumbUrl(previewDataUrl);
    } catch (err) {
      setAnalysisError(err instanceof Error ? err.message : 'Unable to process image.');
    }
  };

  const openLiveCamera = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      cameraCaptureInputRef.current?.click();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOpen(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 80);
    } catch {
      setCameraError(
        'Camera permission was denied or no live camera stream is available. You can still use the native phone camera file picker below.'
      );
      cameraCaptureInputRef.current?.click();
    }
  };

  const closeLiveCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  };

  const captureFromLiveCamera = async () => {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1024;
    canvas.height = video.videoHeight || 768;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85));
    if (blob) {
      const { fullDataUrl, previewDataUrl } = await compressImageFile(blob);
      setImageDataUrl(fullDataUrl);
      setPreviewThumbUrl(previewDataUrl);
      setResult(null);
      setSavedScanId(null);
      setSaveMessage(null);
    }
    closeLiveCamera();
  };

  const clearImage = () => {
    setImageDataUrl(null);
    setPreviewThumbUrl(null);
    setResult(null);
    setAnalysisError(null);
    setSavedScanId(null);
    setSaveMessage(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (cameraCaptureInputRef.current) cameraCaptureInputRef.current.value = '';
  };

  const runAnalysis = async () => {
    if (!imageDataUrl) return;
    if (!isOnline) {
      setAnalysisError(t.offlineNotice);
      return;
    }

    setAnalyzing(true);
    setAnalysisError(null);
    setSavedScanId(null);
    setSaveMessage(null);

    try {
      const resp = await fetch('/api/diagnose', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageDataUrl,
          selectedCrop,
          language,
        }),
      });
      const payload = await resp.json();
      if (!resp.ok) {
        setAnalysisError(payload.error || 'Unable to complete AI analysis.');
        return;
      }
      setResult(payload as DiagnosisResultPayload);
    } catch {
      setAnalysisError('Network request failed while reaching the AI diagnosis server.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSaveDiagnosis = async () => {
    if (!result) return;
    setSaving(true);
    setSaveMessage(null);
    const scanId = `scan_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const nowIso = new Date().toISOString();
    const cropName =
      selectedCrop !== 'Auto-detect'
        ? selectedCrop
        : result.plantDetected && result.plantDetected !== 'None detected'
        ? result.plantDetected
        : 'Unidentified Crop';

    const scanRecord: ScanRecord = {
      id: scanId,
      userId: user?.uid || 'local_device',
      cropName,
      plantDetected: result.plantDetected,
      condition: result.condition,
      confidence: result.confidence,
      imageQuality: result.imageQuality,
      severity: result.severity,
      symptoms: result.symptoms,
      possibleCauses: result.possibleCauses,
      recommendedActions: result.recommendedActions,
      preventionTips: result.preventionTips,
      limitations: result.limitations,
      requiresExpertReview: result.requiresExpertReview,
      imageConsentSaved: consentRetainImage,
      imagePreviewDataUrl: consentRetainImage && previewThumbUrl ? previewThumbUrl : undefined,
      notes: notes.trim() || undefined,
      syncStatus: isOnline && user && user.emailVerified ? 'synced' : 'pending',
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    try {
      await saveScanOffline(scanRecord);

      if (user && user.emailVerified) {
        if (isOnline) {
          try {
            await setDoc(doc(db, 'scan_history', scanId), {
              id: scanId,
              userId: user.uid,
              cropName: scanRecord.cropName.slice(0, 80),
              plantDetected: scanRecord.plantDetected.slice(0, 100),
              condition: scanRecord.condition.slice(0, 160),
              confidence: scanRecord.confidence,
              imageQuality: scanRecord.imageQuality.slice(0, 40),
              severity: scanRecord.severity,
              symptoms: scanRecord.symptoms.slice(0, 12),
              possibleCauses: scanRecord.possibleCauses.slice(0, 12),
              recommendedActions: scanRecord.recommendedActions.slice(0, 15),
              preventionTips: scanRecord.preventionTips.slice(0, 15),
              limitations: scanRecord.limitations.slice(0, 10),
              requiresExpertReview: scanRecord.requiresExpertReview,
              imageConsentSaved: scanRecord.imageConsentSaved,
              ...(scanRecord.imageConsentSaved && scanRecord.imagePreviewDataUrl && scanRecord.imagePreviewDataUrl.length <= 190000
                ? { imagePreviewDataUrl: scanRecord.imagePreviewDataUrl }
                : {}),
              ...(scanRecord.notes ? { notes: scanRecord.notes.slice(0, 2000) } : {}),
              syncStatus: 'synced',
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
            setSaveMessage('Diagnosis saved to your cloud account and offline device library.');
          } catch (err) {
            await queuePendingSync({ id: scanId, kind: 'scan', payload: scanRecord, queuedAt: nowIso });
            handleFirestoreError(err, OperationType.CREATE, `scan_history/${scanId}`);
          }
        } else {
          await queuePendingSync({ id: scanId, kind: 'scan', payload: scanRecord, queuedAt: nowIso });
          setSaveMessage('Saved offline on your device. Will sync automatically when connectivity returns.');
        }
      } else {
        setSaveMessage('Saved offline on this device. Sign in with Google anytime to sync to your cloud history.');
      }

      setSavedScanId(scanId);
      await refreshProfile();
    } catch {
      setSaveMessage('Saved locally on this device.');
      setSavedScanId(scanId);
    } finally {
      setSaving(false);
    }
  };

  const handleFlagIncorrect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wrongReason.trim()) return;
    if (user && user.emailVerified && isOnline) {
      const reportId = `flag_${Date.now()}`;
      try {
        await setDoc(doc(db, 'content_reports', reportId), {
          id: reportId,
          targetType: 'post',
          targetId: savedScanId || 'ai_diagnosis_feedback',
          reporterId: user.uid,
          reason: `AI Diagnosis Feedback (${result?.condition || 'unknown'}): ${wrongReason.trim()}`.slice(0, 500),
          status: 'open',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch {
        await addDoc(collection(db, 'audit_logs'), {
          id: reportId,
          actorId: user.uid,
          action: 'report_incorrect_diagnosis',
          details: wrongReason.trim().slice(0, 500),
          createdAt: serverTimestamp(),
        }).catch(() => {});
      }
    }
    setWrongSubmitted(true);
    setWrongReason('');
  };

  return (
    <DashboardLayout
      title="AI Leaf Disease Diagnosis"
      subtitle="Upload or capture a clear crop leaf photo for real-time AI visual inspection"
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <LanguageBar
            sampleSpeechText={
              result
                ? `${result.condition}. ${result.localizedSummary || ''} ${result.recommendedActions.join('. ')}`
                : undefined
            }
          />
          <Link to="/history" className="text-xs font-semibold text-[#14532D] hover:underline">
            View Saved Scan History
          </Link>
        </div>

        {/* Offline Notice */}
        {!isOnline && (
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <WifiOff className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
              <div className="text-sm text-amber-900">
                <p className="font-semibold">Cloud AI Analysis Requires Internet</p>
                <p className="mt-0.5 text-xs">{t.offlineNotice}</p>
              </div>
            </div>
            <div className="flex gap-2 shrink-0">
              <Link
                to="/guides"
                className="px-3 py-2 rounded-lg bg-white border border-amber-300 text-xs font-semibold text-amber-900"
              >
                Cached Guides
              </Link>
              <Link
                to="/reports"
                className="px-3 py-2 rounded-lg bg-amber-800 text-white text-xs font-semibold"
              >
                Save Offline Draft
              </Link>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Upload / Camera Panel */}
          <div className="lg:col-span-5 bg-white border border-stone-200 rounded-xl p-6 space-y-5">
            <div>
              <label htmlFor="crop-select" className="block text-xs font-semibold text-[#111C15] mb-1.5">
                Crop Type (Optional Hint)
              </label>
              <select
                id="crop-select"
                value={selectedCrop}
                onChange={(e) => setSelectedCrop(e.target.value)}
                className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm text-[#111C15] focus:outline-none focus:border-[#14532D]"
              >
                <option value="Auto-detect">Auto-detect plant species</option>
                {PRIORITY_CROP_NAMES.map((crop) => (
                  <option key={crop} value={crop}>
                    {crop}
                  </option>
                ))}
              </select>
            </div>

            {/* Image Dropzone / Preview */}
            {!imageDataUrl ? (
              <div className="border-2 border-dashed border-stone-300 rounded-xl p-6 text-center bg-[#FAFBF8]">
                <ImagePlus className="w-10 h-10 text-[#14532D] mx-auto mb-3" />
                <p className="text-sm font-semibold text-[#111C15]">Capture or Upload a Leaf Image</p>
                <p className="mt-1 text-xs text-stone-500">
                  Photograph one affected leaf in clear natural daylight. JPEG, PNG, or WebP.
                </p>

                <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={openLiveCamera}
                    className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-[#14532D] text-white text-xs font-semibold hover:bg-[#166534] transition-colors min-h-[44px] cursor-pointer"
                  >
                    <Camera className="w-4 h-4" />
                    Take Photo
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg border border-stone-300 bg-white text-xs font-semibold text-[#111C15] hover:bg-stone-50 transition-colors min-h-[44px] cursor-pointer"
                  >
                    <ImagePlus className="w-4 h-4 text-[#14532D]" />
                    Upload Gallery
                  </button>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <input
                  ref={cameraCaptureInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>
            ) : (
              <div className="space-y-3">
                <div className="relative rounded-xl overflow-hidden border border-stone-200 bg-stone-100 aspect-[4/3]">
                  <img src={imageDataUrl} alt="Selected crop leaf preview" className="w-full h-full object-cover" />
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-stone-300 bg-white text-xs font-medium text-stone-700 hover:bg-stone-50 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Replace
                  </button>
                  <button
                    type="button"
                    onClick={clearImage}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-stone-300 bg-white text-xs font-medium text-red-700 hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Remove
                  </button>
                </div>
              </div>
            )}

            {cameraError && (
              <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-3">
                {cameraError}
              </p>
            )}

            <label className="flex items-start gap-2.5 text-xs text-stone-600 cursor-pointer">
              <input
                type="checkbox"
                checked={consentRetainImage}
                onChange={(e) => setConsentRetainImage(e.target.checked)}
                className="mt-0.5 accent-[#14532D]"
              />
              <span>
                Retain leaf thumbnail inside my saved scan history. (Uncheck to store only the text diagnosis summary.)
              </span>
            </label>

            <button
              type="button"
              onClick={runAnalysis}
              disabled={!imageDataUrl || analyzing || !isOnline}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-lg bg-[#14532D] text-white text-sm font-semibold hover:bg-[#166534] disabled:opacity-50 transition-colors min-h-[48px] cursor-pointer"
            >
              {analyzing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Inspecting Leaf Image...
                </>
              ) : (
                <>
                  <Camera className="w-4 h-4" />
                  Analyze Leaf With AI
                </>
              )}
            </button>

            {analysisError && (
              <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{analysisError}</span>
              </div>
            )}
          </div>

          {/* Results Panel */}
          <div className="lg:col-span-7 bg-white border border-stone-200 rounded-xl p-6">
            {!result ? (
              <div className="py-12 text-center">
                <ShieldAlert className="w-10 h-10 text-stone-300 mx-auto mb-3" />
                <h2 className="font-display text-lg font-bold text-[#111C15]">
                  Structured Diagnostic Assessment
                </h2>
                <p className="mt-2 text-sm text-stone-500 max-w-md mx-auto leading-relaxed">
                  Submit a leaf photo on the left to inspect visible symptoms, plant species, severity indicators, and recommended cultural next steps. Non-plant or blurry images are honestly flagged as unable to determine.
                </p>
                <p className="mt-6 text-xs text-stone-400 max-w-md mx-auto">
                  On-device TensorFlow Lite / ONNX Runtime offline inference is planned as a future extension; current visual diagnosis uses server-side Gemini Vision when connected.
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Summary Header */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-stone-200">
                  <div>
                    <p className="text-xs text-stone-500">
                      Detected Plant: <strong className="text-[#111C15]">{result.plantDetected}</strong> · Image Quality:{' '}
                      <strong className="text-[#111C15]">{result.imageQuality}</strong> ·{' '}
                      {new Date(result.analyzedAt).toLocaleString()}
                    </p>
                    <h2 className="mt-1 font-display text-2xl font-bold text-[#111C15]">
                      {result.condition}
                    </h2>
                    <div className="mt-2 flex flex-wrap items-center gap-3 text-xs font-medium text-stone-700">
                      <span>Severity: {result.severity}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        Model Visual Assessment: {result.confidence > 0 ? `${Math.round(result.confidence * 100)}%` : 'Undetermined'}
                      </span>
                      {result.requiresExpertReview && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-amber-800 font-semibold">Extension Officer Review Recommended</span>
                        </>
                      )}
                    </div>
                  </div>

                  {result.localizedSummary && (
                    <button
                      type="button"
                      onClick={() => speak(result.localizedSummary || '')}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-stone-200 text-xs font-semibold text-[#14532D] hover:bg-stone-50 shrink-0 cursor-pointer"
                    >
                      <Volume2 className="w-4 h-4" />
                      Listen Summary
                    </button>
                  )}
                </div>

                {result.localizedSummary && (
                  <div className="p-4 rounded-xl bg-[#FAFBF8] border border-stone-200 text-sm text-[#111C15] leading-relaxed">
                    {result.localizedSummary}
                  </div>
                )}

                <p className="text-xs text-stone-500">{result.confidenceNote}</p>

                {/* Detailed Sections */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <h3 className="text-xs font-semibold text-[#111C15] uppercase tracking-wider mb-2">
                      Observed Symptoms
                    </h3>
                    <ul className="space-y-1.5 text-sm text-stone-700 list-disc pl-4">
                      {result.symptoms.length ? (
                        result.symptoms.map((s, idx) => <li key={idx}>{s}</li>)
                      ) : (
                        <li className="text-stone-400">No clear foliar symptoms identified</li>
                      )}
                    </ul>
                  </div>

                  <div>
                    <h3 className="text-xs font-semibold text-[#111C15] uppercase tracking-wider mb-2">
                      Possible Causes
                    </h3>
                    <ul className="space-y-1.5 text-sm text-stone-700 list-disc pl-4">
                      {result.possibleCauses.length ? (
                        result.possibleCauses.map((c, idx) => <li key={idx}>{c}</li>)
                      ) : (
                        <li className="text-stone-400">Insufficient evidence to isolate cause</li>
                      )}
                    </ul>
                  </div>

                  <div>
                    <h3 className="text-xs font-semibold text-[#111C15] uppercase tracking-wider mb-2">
                      Recommended Management
                    </h3>
                    <ul className="space-y-1.5 text-sm text-stone-700 list-disc pl-4">
                      {result.recommendedActions.length ? (
                        result.recommendedActions.map((a, idx) => <li key={idx}>{a}</li>)
                      ) : (
                        <li className="text-stone-400">Capture a clearer leaf photo or consult an extension officer</li>
                      )}
                    </ul>
                  </div>

                  <div>
                    <h3 className="text-xs font-semibold text-[#111C15] uppercase tracking-wider mb-2">
                      Prevention Tips
                    </h3>
                    <ul className="space-y-1.5 text-sm text-stone-700 list-disc pl-4">
                      {result.preventionTips.length ? (
                        result.preventionTips.map((p, idx) => <li key={idx}>{p}</li>)
                      ) : (
                        <li className="text-stone-400">Continue regular crop inspection</li>
                      )}
                    </ul>
                  </div>
                </div>

                {result.limitations.length > 0 && (
                  <div className="p-4 rounded-xl bg-amber-50 border border-amber-200">
                    <h3 className="text-xs font-semibold text-amber-900 mb-1.5">Assessment Limitations</h3>
                    <ul className="space-y-1 text-xs text-amber-900 list-disc pl-4">
                      {result.limitations.map((lim, i) => (
                        <li key={i}>{lim}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Farmer Notes Input */}
                <div>
                  <label htmlFor="scan-notes" className="block text-xs font-semibold text-[#111C15] mb-1.5">
                    Field Notes (Optional)
                  </label>
                  <textarea
                    id="scan-notes"
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Record plot location, crop age, or recent rainfall..."
                    className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-[#111C15] focus:outline-none focus:border-[#14532D]"
                  />
                </div>

                {/* Mandatory Disclaimer */}
                <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 text-xs text-stone-600 leading-relaxed">
                  {result.disclaimer}
                </div>

                {saveMessage && (
                  <div className="p-3 rounded-lg bg-[#ECFDF5] border border-emerald-200 text-xs text-[#14532D] flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{saveMessage}</span>
                    {savedScanId && (
                      <Link to={`/diagnosis/${savedScanId}`} className="ml-auto font-semibold underline">
                        Open Report
                      </Link>
                    )}
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex flex-wrap gap-3 pt-2">
                  <button
                    type="button"
                    onClick={handleSaveDiagnosis}
                    disabled={saving || Boolean(savedScanId)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#14532D] text-white text-xs font-semibold hover:bg-[#166534] disabled:opacity-50 cursor-pointer min-h-[44px]"
                  >
                    <Save className="w-4 h-4" />
                    {savedScanId ? 'Saved' : saving ? 'Saving...' : 'Save Diagnosis'}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      downloadDiagnosisTextReport({
                        id: savedScanId || undefined,
                        cropName: selectedCrop !== 'Auto-detect' ? selectedCrop : result.plantDetected,
                        plantDetected: result.plantDetected,
                        condition: result.condition,
                        confidence: result.confidence,
                        imageQuality: result.imageQuality,
                        severity: result.severity,
                        symptoms: result.symptoms,
                        possibleCauses: result.possibleCauses,
                        recommendedActions: result.recommendedActions,
                        preventionTips: result.preventionTips,
                        limitations: result.limitations,
                        analyzedAt: result.analyzedAt,
                        notes,
                      })
                    }
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-stone-300 bg-white text-xs font-semibold text-[#111C15] hover:bg-stone-50 cursor-pointer min-h-[44px]"
                  >
                    <Download className="w-4 h-4" />
                    Download Report
                  </button>

                  <button
                    type="button"
                    onClick={clearImage}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-stone-300 bg-white text-xs font-semibold text-[#111C15] hover:bg-stone-50 cursor-pointer min-h-[44px]"
                  >
                    <RefreshCw className="w-4 h-4" />
                    Analyze Another Leaf
                  </button>

                  <button
                    type="button"
                    onClick={() => setReportWrongOpen((v) => !v)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-stone-300 bg-white text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer min-h-[44px]"
                  >
                    <Flag className="w-4 h-4" />
                    Report Incorrect Result
                  </button>
                </div>

                {reportWrongOpen && (
                  <form onSubmit={handleFlagIncorrect} className="p-4 rounded-xl border border-stone-200 bg-[#FAFBF8] space-y-3">
                    {wrongSubmitted ? (
                      <p className="text-xs text-[#14532D] font-medium">
                        Thank you. Your feedback on this AI diagnosis has been recorded for review.
                      </p>
                    ) : (
                      <>
                        <label htmlFor="wrong-reason" className="block text-xs font-semibold text-[#111C15]">
                          Why does this diagnosis seem inaccurate?
                        </label>
                        <textarea
                          id="wrong-reason"
                          rows={2}
                          required
                          value={wrongReason}
                          onChange={(e) => setWrongReason(e.target.value)}
                          placeholder="Example: The crop is actually yam, or the spots are fertilizer burn..."
                          className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs"
                        />
                        <button
                          type="submit"
                          className="px-4 py-2 rounded-lg bg-[#14532D] text-white text-xs font-semibold cursor-pointer"
                        >
                          Submit Feedback
                        </button>
                      </>
                    )}
                  </form>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Live Camera Modal */}
        {cameraOpen && (
          <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-lg w-full overflow-hidden border border-stone-200">
              <div className="px-5 py-3.5 border-b border-stone-200 flex items-center justify-between">
                <h3 className="font-display text-base font-bold text-[#111C15]">Camera Capture</h3>
                <button
                  type="button"
                  onClick={closeLiveCamera}
                  className="p-2 text-stone-500 hover:text-stone-900 cursor-pointer"
                  aria-label="Close camera"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="bg-black aspect-[4/3]">
                <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
              </div>
              <div className="p-4 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={closeLiveCamera}
                  className="px-4 py-2.5 rounded-lg border border-stone-300 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={captureFromLiveCamera}
                  className="px-5 py-2.5 rounded-lg bg-[#14532D] text-white text-xs font-semibold cursor-pointer"
                >
                  Capture Leaf Photo
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};
