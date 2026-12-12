import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Lock, MapPin, UserCheck } from 'lucide-react';
import {
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { DashboardLayout } from '../components/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import { NIGERIA_LOCATIONS, PRIORITY_CROP_NAMES } from '../data/agriculturalKnowledge';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import type { DiseaseReportRecord } from '../types';

export const OfficerPage: React.FC = () => {
  const { user, role, authReady } = useAuth();
  const isAuthorized = role === 'extension_officer' || role === 'admin';

  const [reports, setReports] = useState<DiseaseReportRecord[]>([]);
  const [selectedReport, setSelectedReport] = useState<DiseaseReportRecord | null>(null);
  const [officerNotes, setOfficerNotes] = useState('');
  const [officerRec, setOfficerRec] = useState('');
  const [nextStatus, setNextStatus] = useState<'under_review' | 'verified' | 'resolved'>('under_review');
  const [saving, setSaving] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  // Publish verified regional outbreak
  const [obCrop, setObCrop] = useState(PRIORITY_CROP_NAMES[0]);
  const [obCond, setObCond] = useState('');
  const [obState, setObState] = useState(NIGERIA_LOCATIONS[0].state);
  const [obCount, setObCount] = useState(1);
  const [obSev, setObSev] = useState<'Low' | 'Moderate' | 'High' | 'Critical'>('Moderate');

  const loadReports = useCallback(async () => {
    if (!authReady || !user || !isAuthorized) return;
    try {
      const q = query(collection(db, 'disease_reports'), orderBy('createdAt', 'desc'), limit(50));
      const snap = await getDocs(q);
      setReports(
        snap.docs.map((d) => {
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
            reviewedBy: data.reviewedBy,
            createdAt: data.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
            updatedAt: data.updatedAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
          };
        })
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'disease_reports');
    }
  }, [authReady, user, isAuthorized]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  if (!isAuthorized) {
    return (
      <DashboardLayout title="Extension Officer Desk" subtitle="Role-protected agricultural extension workspace">
        <div className="bg-white border border-stone-200 rounded-xl p-10 text-center max-w-lg mx-auto">
          <Lock className="w-10 h-10 text-stone-400 mx-auto mb-3" />
          <h2 className="font-display text-xl font-bold text-[#111C15]">Restricted Access</h2>
          <p className="mt-2 text-sm text-stone-600 leading-relaxed">
            This workspace is strictly reserved for verified Agricultural Extension Officers and Platform Administrators. Contact an administrator if your account requires officer elevation.
          </p>
        </div>
      </DashboardLayout>
    );
  }

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReport || !user) return;
    setSaving(true);
    setFeedbackMsg(null);
    try {
      await updateDoc(doc(db, 'disease_reports', selectedReport.id), {
        status: nextStatus,
        officerNotes: officerNotes.trim().slice(0, 2000),
        officerRecommendation: officerRec.trim().slice(0, 2000),
        reviewedBy: user.uid,
        updatedAt: serverTimestamp(),
      });
      setFeedbackMsg('Officer review saved and report status updated.');
      setSelectedReport(null);
      await loadReports();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `disease_reports/${selectedReport.id}`);
    } finally {
      setSaving(false);
    }
  };

  const handlePublishOutbreak = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !obCond.trim()) return;
    const loc = NIGERIA_LOCATIONS.find((l) => l.state === obState) || NIGERIA_LOCATIONS[0];
    const obId = `ob_${Date.now()}`;
    try {
      await setDoc(doc(db, 'outbreaks', obId), {
        id: obId,
        crop: obCrop,
        condition: obCond.trim().slice(0, 140),
        state: loc.state,
        region: loc.region,
        lat: loc.lat,
        lng: loc.lon,
        reportCount: Number(obCount) || 1,
        severity: obSev,
        isSample: false,
        reportedDate: new Date().toISOString().slice(0, 10),
        updatedBy: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setObCond('');
      setFeedbackMsg('Verified outbreak case published to the Regional Disease Monitoring Map.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `outbreaks/${obId}`);
    }
  };

  return (
    <DashboardLayout
      title="Extension Officer Dashboard"
      subtitle="Review farmer-submitted disease reports, log field recommendations, and monitor outbreak patterns"
    >
      <div className="space-y-6">
        {feedbackMsg && (
          <div className="p-3.5 rounded-lg bg-[#ECFDF5] border border-emerald-200 text-xs text-[#14532D] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>{feedbackMsg}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Farmer Reports Queue */}
          <div className="lg:col-span-7 bg-white border border-stone-200 rounded-xl p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-[#111C15] flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-[#14532D]" />
              Farmer Disease Reports ({reports.length})
            </h2>
            {reports.length === 0 ? (
              <p className="text-sm text-stone-500 py-8 text-center">No farmer disease reports queued.</p>
            ) : (
              <div className="divide-y divide-stone-100">
                {reports.map((rep) => (
                  <div key={rep.id} className="py-4 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-semibold text-sm text-[#111C15]">
                        {rep.crop} — {rep.condition}
                      </h3>
                      <span className="text-xs font-semibold capitalize text-[#14532D]">
                        {rep.status.replace('_', ' ')}
                      </span>
                    </div>
                    <p className="text-xs text-stone-500">
                      Farmer: {rep.reporterName} · {rep.state} · Severity: {rep.severity}
                    </p>
                    <p className="text-xs text-stone-700">{rep.symptomsObserved}</p>
                    {rep.status !== 'resolved' && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedReport(rep);
                          setOfficerNotes(rep.officerNotes || '');
                          setOfficerRec(rep.officerRecommendation || '');
                          setNextStatus(rep.status === 'submitted' ? 'under_review' : (rep.status as 'under_review' | 'verified' | 'resolved'));
                        }}
                        className="px-3 py-1.5 rounded-lg border border-stone-300 text-xs font-semibold text-[#111C15] hover:bg-stone-50 cursor-pointer"
                      >
                        Review &amp; Advise
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Review Panel + Outbreak Publisher */}
          <div className="lg:col-span-5 space-y-6">
            {selectedReport && (
              <form onSubmit={handleReviewSubmit} className="bg-white border border-stone-200 rounded-xl p-6 space-y-3">
                <h2 className="font-display text-base font-bold text-[#111C15]">
                  Review: {selectedReport.crop} ({selectedReport.state})
                </h2>
                <select
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value as 'under_review' | 'verified' | 'resolved')}
                  className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="under_review">Under Review</option>
                  <option value="verified">Verified</option>
                  <option value="resolved">Resolved (locks further edits)</option>
                </select>
                <textarea
                  rows={2}
                  value={officerNotes}
                  onChange={(e) => setOfficerNotes(e.target.value)}
                  placeholder="Expert observations..."
                  className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                />
                <textarea
                  rows={3}
                  required
                  value={officerRec}
                  onChange={(e) => setOfficerRec(e.target.value)}
                  placeholder="Management recommendation sent back to farmer..."
                  className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                />
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-4 py-2 rounded-lg bg-[#14532D] text-white text-xs font-semibold cursor-pointer"
                  >
                    {saving ? 'Updating...' : 'Save Officer Review'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedReport(null)}
                    className="px-4 py-2 rounded-lg border border-stone-300 text-xs font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            <form onSubmit={handlePublishOutbreak} className="bg-white border border-stone-200 rounded-xl p-6 space-y-3">
              <h2 className="font-display text-base font-bold text-[#111C15] flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#14532D]" />
                Log Verified Regional Outbreak
              </h2>
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={obCrop}
                  onChange={(e) => setObCrop(e.target.value)}
                  className="rounded-lg border border-stone-300 px-3 py-2 text-sm bg-white"
                >
                  {PRIORITY_CROP_NAMES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <select
                  value={obState}
                  onChange={(e) => setObState(e.target.value)}
                  className="rounded-lg border border-stone-300 px-3 py-2 text-sm bg-white"
                >
                  {NIGERIA_LOCATIONS.map((l) => (
                    <option key={l.state} value={l.state}>
                      {l.state}
                    </option>
                  ))}
                </select>
              </div>
              <input
                type="text"
                required
                value={obCond}
                onChange={(e) => setObCond(e.target.value)}
                placeholder="Confirmed disease / pest condition"
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  min={1}
                  value={obCount}
                  onChange={(e) => setObCount(Number(e.target.value))}
                  aria-label="Case count"
                  className="rounded-lg border border-stone-300 px-3 py-2 text-sm"
                />
                <select
                  value={obSev}
                  onChange={(e) => setObSev(e.target.value as 'Low' | 'Moderate' | 'High' | 'Critical')}
                  className="rounded-lg border border-stone-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="Low">Low</option>
                  <option value="Moderate">Moderate</option>
                  <option value="High">High</option>
                  <option value="Critical">Critical</option>
                </select>
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-lg bg-[#14532D] text-white text-xs font-semibold cursor-pointer"
              >
                Publish Verified Outbreak
              </button>
            </form>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};
