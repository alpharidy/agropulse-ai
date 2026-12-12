import React, { useEffect, useState } from 'react';
import { CheckCircle2, FileWarning, WifiOff } from 'lucide-react';
import { collection, doc, getDocs, limit, orderBy, query, serverTimestamp, setDoc, where } from 'firebase/firestore';
import { DashboardLayout } from '../components/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { NIGERIA_LOCATIONS, PRIORITY_CROP_NAMES } from '../data/agriculturalKnowledge';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  getDraftReportsOffline,
  queuePendingSync,
  saveDraftReportOffline,
} from '../lib/offlineDb';
import type { DiseaseReportRecord } from '../types';

export const ReportsPage: React.FC = () => {
  const { user, authReady, profile, refreshProfile, signInWithGoogle } = useAuth();
  const isOnline = useOnlineStatus();

  const [crop, setCrop] = useState(PRIORITY_CROP_NAMES[0]);
  const [condition, setCondition] = useState('');
  const [severity, setSeverity] = useState<'Low' | 'Moderate' | 'High' | 'Critical'>('Moderate');
  const [stateName, setStateName] = useState(profile?.state || 'Oyo');
  const [symptomsObserved, setSymptomsObserved] = useState('');
  const [notes, setNotes] = useState('');

  const [reports, setReports] = useState<DiseaseReportRecord[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function loadReports() {
      const drafts = await getDraftReportsOffline();
      let list = [...drafts];
      if (isOnline && authReady && user) {
        try {
          const q = query(
            collection(db, 'disease_reports'),
            where('reporterId', '==', user.uid),
            orderBy('createdAt', 'desc'),
            limit(25)
          );
          const snap = await getDocs(q);
          const cloud: DiseaseReportRecord[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              reporterId: data.reporterId,
              reporterName: data.reporterName,
              crop: data.crop,
              condition: data.condition,
              severity: data.severity,
              state: data.state,
              region: data.region,
              symptomsObserved: data.symptomsObserved,
              notes: data.notes,
              status: data.status,
              officerNotes: data.officerNotes,
              officerRecommendation: data.officerRecommendation,
              syncStatus: 'synced',
              createdAt: data.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
              updatedAt: data.updatedAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
            };
          });
          const map = new Map<string, DiseaseReportRecord>();
          for (const c of cloud) map.set(c.id, c);
          for (const dr of drafts) {
            if (!map.has(dr.id)) map.set(dr.id, dr);
          }
          list = Array.from(map.values()).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
        } catch (err) {
          handleFirestoreError(err, OperationType.LIST, 'disease_reports');
        }
      }
      if (active) setReports(list);
    }
    loadReports();
    return () => {
      active = false;
    };
  }, [authReady, user, isOnline]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!condition.trim() || !symptomsObserved.trim()) return;
    setSubmitting(true);
    setStatusMessage(null);

    const id = `rep_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const nowIso = new Date().toISOString();
    const loc = NIGERIA_LOCATIONS.find((l) => l.state === stateName);

    const report: DiseaseReportRecord = {
      id,
      reporterId: user?.uid || 'local_device',
      reporterName: profile?.displayName || user?.displayName || 'Farmer',
      crop,
      condition: condition.trim().slice(0, 140),
      severity,
      state: stateName,
      region: loc?.region || 'Nigeria',
      symptomsObserved: symptomsObserved.trim().slice(0, 2000),
      notes: notes.trim().slice(0, 2000) || undefined,
      status: 'submitted',
      syncStatus: isOnline && user && user.emailVerified ? 'synced' : 'pending',
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    try {
      await saveDraftReportOffline(report);

      if (isOnline && user && user.emailVerified) {
        await setDoc(doc(db, 'disease_reports', id), {
          id,
          reporterId: user.uid,
          reporterName: report.reporterName,
          crop: report.crop,
          condition: report.condition,
          severity: report.severity,
          state: report.state,
          region: report.region,
          symptomsObserved: report.symptomsObserved,
          ...(report.notes ? { notes: report.notes } : {}),
          status: 'submitted',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setStatusMessage('Report submitted to extension officers for review.');
      } else {
        if (user) {
          await queuePendingSync({ id, kind: 'report', payload: report, queuedAt: nowIso });
        }
        setStatusMessage(
          isOnline
            ? 'Saved as an offline draft. Sign in with Google to submit to extension officers.'
            : 'Saved offline on this device. Will sync automatically when connectivity returns.'
        );
      }

      setReports((prev) => [report, ...prev]);
      setCondition('');
      setSymptomsObserved('');
      setNotes('');
      await refreshProfile();
    } catch (err) {
      setStatusMessage('Saved locally as draft.');
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout
      title="Farmer Crop Disease Reports"
      subtitle="Submit field observations for extension officer review (state & region only—farm GPS is kept private)"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form onSubmit={handleSubmit} className="lg:col-span-5 bg-white border border-stone-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-[#111C15]">New Disease Report</h2>
            {!isOnline && (
              <span className="inline-flex items-center gap-1 text-xs text-amber-700 font-medium">
                <WifiOff className="w-3.5 h-3.5" /> Draft Mode
              </span>
            )}
          </div>

          {!user && (
            <div className="p-3 rounded-lg bg-stone-50 border border-stone-200 text-xs text-stone-600 flex items-center justify-between gap-2">
              <span>Sign in to send reports directly to extension officers.</span>
              <button
                type="button"
                onClick={() => signInWithGoogle()}
                className="font-semibold text-[#14532D] underline shrink-0 cursor-pointer"
              >
                Sign In
              </button>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="rep-crop" className="block text-xs font-semibold text-[#111C15] mb-1">
                Crop
              </label>
              <select
                id="rep-crop"
                value={crop}
                onChange={(e) => setCrop(e.target.value)}
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm bg-white"
              >
                {PRIORITY_CROP_NAMES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="rep-sev" className="block text-xs font-semibold text-[#111C15] mb-1">
                Severity
              </label>
              <select
                id="rep-sev"
                value={severity}
                onChange={(e) => setSeverity(e.target.value as 'Low' | 'Moderate' | 'High' | 'Critical')}
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm bg-white"
              >
                <option value="Low">Low</option>
                <option value="Moderate">Moderate</option>
                <option value="High">High</option>
                <option value="Critical">Critical</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="rep-state" className="block text-xs font-semibold text-[#111C15] mb-1">
              State / Region (Broad Area Only)
            </label>
            <select
              id="rep-state"
              value={stateName}
              onChange={(e) => setStateName(e.target.value)}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm bg-white"
            >
              {NIGERIA_LOCATIONS.map((l) => (
                <option key={l.state} value={l.state}>
                  {l.state} ({l.region})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="rep-cond" className="block text-xs font-semibold text-[#111C15] mb-1">
              Suspected Condition
            </label>
            <input
              id="rep-cond"
              type="text"
              required
              value={condition}
              onChange={(e) => setCondition(e.target.value)}
              placeholder="e.g. Yellow mosaic mottling on cassava leaves"
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="rep-sym" className="block text-xs font-semibold text-[#111C15] mb-1">
              Symptoms Observed
            </label>
            <textarea
              id="rep-sym"
              rows={3}
              required
              value={symptomsObserved}
              onChange={(e) => setSymptomsObserved(e.target.value)}
              placeholder="Describe leaf spots, curling, wilting, and how many stands are affected..."
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="rep-notes" className="block text-xs font-semibold text-[#111C15] mb-1">
              Additional Field Notes (Optional)
            </label>
            <textarea
              id="rep-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Planting date, variety name, or nearby plots..."
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-[#14532D] text-white text-xs font-semibold hover:bg-[#166534] cursor-pointer min-h-[44px]"
          >
            <FileWarning className="w-4 h-4" />
            {submitting ? 'Saving...' : isOnline && user ? 'Submit Disease Report' : 'Save Offline Draft'}
          </button>

          {statusMessage && (
            <div className="p-3 rounded-lg bg-[#ECFDF5] border border-emerald-200 text-xs text-[#14532D] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{statusMessage}</span>
            </div>
          )}
        </form>

        {/* Submitted Reports */}
        <div className="lg:col-span-7 bg-white border border-stone-200 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-base font-bold text-[#111C15]">Your Reports &amp; Extension Feedback</h2>
          {reports.length === 0 ? (
            <p className="text-sm text-stone-500 py-8 text-center">
              No crop disease reports saved yet.
            </p>
          ) : (
            <div className="space-y-4">
              {reports.map((r) => (
                <div key={r.id} className="p-4 rounded-xl border border-stone-200 bg-[#FAFBF8] space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-base font-bold text-[#111C15]">
                      {r.crop} — {r.condition}
                    </h3>
                    <span className="text-xs font-semibold capitalize text-[#14532D]">
                      Status: {r.status.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="text-xs text-stone-500">
                    {r.state} · Severity: {r.severity} · {new Date(r.createdAt).toLocaleDateString()} · Sync:{' '}
                    {r.syncStatus || 'synced'}
                  </p>
                  <p className="text-sm text-stone-700">{r.symptomsObserved}</p>
                  {r.officerRecommendation && (
                    <div className="mt-2 p-3 rounded-lg bg-white border border-emerald-200 text-xs text-[#111C15]">
                      <p className="font-semibold text-[#14532D]">Extension Officer Recommendation:</p>
                      <p className="mt-1">{r.officerRecommendation}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};
