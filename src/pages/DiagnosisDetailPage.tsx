import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Download, Save, Trash2, Volume2 } from 'lucide-react';
import { deleteDoc, doc, getDoc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { DashboardLayout } from '../components/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { db } from '../lib/firebase';
import { deleteOfflineScan, getOfflineScanById, saveScanOffline } from '../lib/offlineDb';
import { downloadDiagnosisTextReport } from './DiagnosePage';
import type { ScanRecord } from '../types';

export const DiagnosisDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { speak } = useLanguage();
  const isOnline = useOnlineStatus();

  const [scan, setScan] = useState<ScanRecord | null>(null);
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const [savingNotes, setSavingNotes] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function loadScan() {
      if (!id) return;
      setLoading(true);
      const local = await getOfflineScanById(id);
      if (local && active) {
        setScan(local);
        setNotes(local.notes || '');
        setLoading(false);
        return;
      }
      if (isOnline && user) {
        try {
          const snap = await getDoc(doc(db, 'scan_history', id));
          if (snap.exists() && active) {
            const d = snap.data();
            const loaded: ScanRecord = {
              id: snap.id,
              userId: d.userId,
              cropName: d.cropName,
              plantDetected: d.plantDetected || d.cropName,
              condition: d.condition,
              confidence: d.confidence ?? 0,
              imageQuality: d.imageQuality || 'Good',
              severity: d.severity,
              symptoms: d.symptoms || [],
              possibleCauses: d.possibleCauses || [],
              recommendedActions: d.recommendedActions || [],
              preventionTips: d.preventionTips || [],
              limitations: d.limitations || [],
              requiresExpertReview: Boolean(d.requiresExpertReview),
              imageConsentSaved: Boolean(d.imageConsentSaved),
              imagePreviewDataUrl: d.imagePreviewDataUrl,
              notes: d.notes,
              syncStatus: 'synced',
              createdAt: d.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
              updatedAt: d.updatedAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
            };
            setScan(loaded);
            setNotes(loaded.notes || '');
            await saveScanOffline(loaded);
          }
        } catch {
          // Handled via empty state
        }
      }
      if (active) setLoading(false);
    }
    loadScan();
    return () => {
      active = false;
    };
  }, [id, isOnline, user]);

  const handleSaveNotes = async () => {
    if (!scan) return;
    setSavingNotes(true);
    setStatusMsg(null);
    const updated: ScanRecord = {
      ...scan,
      notes: notes.trim(),
      updatedAt: new Date().toISOString(),
    };
    await saveScanOffline(updated);
    if (isOnline && user && scan.userId === user.uid) {
      try {
        await updateDoc(doc(db, 'scan_history', scan.id), {
          notes: notes.trim().slice(0, 2000),
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Offline / local update already saved
      }
    }
    setScan(updated);
    setSavingNotes(false);
    setStatusMsg('Notes updated.');
  };

  const handleDelete = async () => {
    if (!scan) return;
    await deleteOfflineScan(scan.id);
    if (isOnline && user && scan.userId === user.uid) {
      try {
        await deleteDoc(doc(db, 'scan_history', scan.id));
      } catch {
        // Ignore if not yet synced
      }
    }
    navigate('/history');
  };

  return (
    <DashboardLayout title="Diagnosis Report" subtitle="Saved crop health inspection details">
      {loading ? (
        <div className="p-8 bg-white border border-stone-200 rounded-xl text-sm text-stone-500">
          Loading saved report...
        </div>
      ) : !scan ? (
        <div className="p-8 bg-white border border-stone-200 rounded-xl text-center">
          <p className="text-sm font-medium text-stone-700">Diagnosis record not found on this device.</p>
          <Link to="/history" className="mt-3 inline-block text-xs font-semibold text-[#14532D] underline">
            Return to Scan History
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link to="/history" className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 hover:text-[#14532D]">
              <ArrowLeft className="w-4 h-4" /> Back to Scan History
            </Link>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  speak(`${scan.cropName}. ${scan.condition}. ${scan.recommendedActions.join('. ')}`)
                }
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-stone-300 bg-white text-xs font-semibold text-[#14532D] cursor-pointer"
              >
                <Volume2 className="w-4 h-4" /> Listen
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadDiagnosisTextReport({
                    id: scan.id,
                    cropName: scan.cropName,
                    plantDetected: scan.plantDetected,
                    condition: scan.condition,
                    confidence: scan.confidence,
                    imageQuality: scan.imageQuality,
                    severity: scan.severity,
                    symptoms: scan.symptoms,
                    possibleCauses: scan.possibleCauses,
                    recommendedActions: scan.recommendedActions,
                    preventionTips: scan.preventionTips,
                    limitations: scan.limitations,
                    analyzedAt: scan.createdAt,
                    notes: scan.notes,
                  })
                }
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-stone-300 bg-white text-xs font-semibold text-[#111C15] cursor-pointer"
              >
                <Download className="w-4 h-4" /> Download Report
              </button>
              <button
                type="button"
                onClick={handleDelete}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-red-200 bg-white text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" /> Delete
              </button>
            </div>
          </div>

          <div className="bg-white border border-stone-200 rounded-xl p-6 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
              {scan.imagePreviewDataUrl && (
                <div className="md:col-span-4 rounded-xl overflow-hidden border border-stone-200 bg-stone-100 aspect-[4/3]">
                  <img
                    src={scan.imagePreviewDataUrl}
                    alt={`Saved leaf for ${scan.cropName}`}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              <div className={scan.imagePreviewDataUrl ? 'md:col-span-8' : 'md:col-span-12'}>
                <p className="text-xs text-stone-500">
                  {scan.cropName} · Detected: {scan.plantDetected} · {new Date(scan.createdAt).toLocaleString()}
                </p>
                <h2 className="mt-1 font-display text-2xl font-bold text-[#111C15]">{scan.condition}</h2>
                <div className="mt-2 flex flex-wrap gap-3 text-xs font-medium text-stone-700">
                  <span>Severity: {scan.severity}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    Assessment Score: {scan.confidence > 0 ? `${Math.round(scan.confidence * 100)}%` : 'Undetermined'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Quality: {scan.imageQuality}</span>
                  <span aria-hidden="true">·</span>
                  <span className="capitalize">Sync: {scan.syncStatus}</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-stone-100">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-500 mb-2">Symptoms</h3>
                <ul className="space-y-1.5 text-sm text-stone-700 list-disc pl-4">
                  {scan.symptoms.length ? scan.symptoms.map((s, i) => <li key={i}>{s}</li>) : <li>None recorded</li>}
                </ul>
              </div>
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-500 mb-2">Possible Causes</h3>
                <ul className="space-y-1.5 text-sm text-stone-700 list-disc pl-4">
                  {scan.possibleCauses.length ? scan.possibleCauses.map((c, i) => <li key={i}>{c}</li>) : <li>None recorded</li>}
                </ul>
              </div>
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-500 mb-2">Management Actions</h3>
                <ul className="space-y-1.5 text-sm text-stone-700 list-disc pl-4">
                  {scan.recommendedActions.length ? scan.recommendedActions.map((a, i) => <li key={i}>{a}</li>) : <li>Consult extension officer</li>}
                </ul>
              </div>
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-500 mb-2">Prevention Tips</h3>
                <ul className="space-y-1.5 text-sm text-stone-700 list-disc pl-4">
                  {scan.preventionTips.length ? scan.preventionTips.map((p, i) => <li key={i}>{p}</li>) : <li>Standard field hygiene</li>}
                </ul>
              </div>
            </div>

            <div className="pt-4 border-t border-stone-100 space-y-2">
              <label htmlFor="detail-notes" className="block text-xs font-semibold text-[#111C15]">
                Farmer Notes
              </label>
              <textarea
                id="detail-notes"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                placeholder="Add observations or follow-up actions..."
              />
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleSaveNotes}
                  disabled={savingNotes}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#14532D] text-white text-xs font-semibold cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  {savingNotes ? 'Saving...' : 'Save Notes'}
                </button>
                {statusMsg && <span className="text-xs text-[#14532D] font-medium">{statusMsg}</span>}
              </div>
            </div>

            <div className="p-3.5 rounded-lg bg-stone-50 border border-stone-200 text-xs text-stone-600">
              AgroPulse provides AI-assisted agricultural guidance. Its predictions are not a substitute for professional diagnosis from a qualified agricultural extension officer or plant-health specialist.
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};
