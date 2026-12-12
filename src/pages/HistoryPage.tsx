import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Camera, Download, Search, Trash2 } from 'lucide-react';
import { collection, deleteDoc, doc, getDocs, limit, orderBy, query, where } from 'firebase/firestore';
import { DashboardLayout } from '../components/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { PRIORITY_CROP_NAMES } from '../data/agriculturalKnowledge';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { deleteOfflineScan, getAllOfflineScans } from '../lib/offlineDb';
import { downloadDiagnosisTextReport } from './DiagnosePage';
import type { ScanRecord } from '../types';

export const HistoryPage: React.FC = () => {
  const { user, authReady } = useAuth();
  const isOnline = useOnlineStatus();

  const [scans, setScans] = useState<ScanRecord[]>([]);
  const [search, setSearch] = useState('');
  const [cropFilter, setCropFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function loadHistory() {
      setLoading(true);
      const local = await getAllOfflineScans();
      let combined = [...local];

      if (isOnline && authReady && user) {
        try {
          const q = query(
            collection(db, 'scan_history'),
            where('userId', '==', user.uid),
            orderBy('createdAt', 'desc'),
            limit(50)
          );
          const snap = await getDocs(q);
          const cloud: ScanRecord[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              userId: data.userId,
              cropName: data.cropName,
              plantDetected: data.plantDetected || data.cropName,
              condition: data.condition,
              confidence: data.confidence ?? 0,
              imageQuality: data.imageQuality || 'Good',
              severity: data.severity,
              symptoms: data.symptoms || [],
              possibleCauses: data.possibleCauses || [],
              recommendedActions: data.recommendedActions || [],
              preventionTips: data.preventionTips || [],
              limitations: data.limitations || [],
              requiresExpertReview: Boolean(data.requiresExpertReview),
              imageConsentSaved: Boolean(data.imageConsentSaved),
              imagePreviewDataUrl: data.imagePreviewDataUrl,
              notes: data.notes,
              syncStatus: 'synced',
              createdAt: data.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
              updatedAt: data.updatedAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
            };
          });
          const map = new Map<string, ScanRecord>();
          for (const s of cloud) map.set(s.id, s);
          for (const s of local) {
            if (!map.has(s.id) || s.syncStatus === 'pending') map.set(s.id, s);
          }
          combined = Array.from(map.values()).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
        } catch (err) {
          handleFirestoreError(err, OperationType.LIST, 'scan_history');
        }
      }

      if (active) {
        setScans(combined);
        setLoading(false);
      }
    }
    loadHistory();
    return () => {
      active = false;
    };
  }, [authReady, user, isOnline]);

  const filtered = scans.filter((s) => {
    const matchesSearch =
      !search.trim() ||
      s.condition.toLowerCase().includes(search.toLowerCase()) ||
      s.cropName.toLowerCase().includes(search.toLowerCase()) ||
      (s.notes || '').toLowerCase().includes(search.toLowerCase());
    const matchesCrop = cropFilter === 'All' || s.cropName.toLowerCase() === cropFilter.toLowerCase();
    const matchesDate = !dateFilter || s.createdAt.slice(0, 10) === dateFilter;
    return matchesSearch && matchesCrop && matchesDate;
  });

  const handleDelete = async (scan: ScanRecord) => {
    await deleteOfflineScan(scan.id);
    setScans((prev) => prev.filter((item) => item.id !== scan.id));
    if (isOnline && user && scan.userId === user.uid) {
      try {
        await deleteDoc(doc(db, 'scan_history', scan.id));
      } catch {
        // Ignore if local only
      }
    }
  };

  const exportCsv = () => {
    const headers = ['Scan ID', 'Crop', 'Detected Plant', 'Condition', 'Severity', 'Confidence', 'Sync Status', 'Date', 'Notes'];
    const escapeCell = (val: string) => `"${String(val).replace(/"/g, '""')}"`;
    const rows = filtered.map((s) => [
      s.id,
      s.cropName,
      s.plantDetected,
      s.condition,
      s.severity,
      s.confidence > 0 ? `${Math.round(s.confidence * 100)}%` : 'Undetermined',
      s.syncStatus,
      s.createdAt,
      s.notes || '',
    ]);
    const csvContent = [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `agropulse-scan-history-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <DashboardLayout
      title="Scan History"
      subtitle="Search, filter, export CSV, and access saved diagnoses online or offline"
    >
      <div className="space-y-5">
        {/* Filters & Export Bar */}
        <div className="bg-white border border-stone-200 rounded-xl p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          <div className="flex flex-1 flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by disease, crop, or notes..."
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-stone-300 text-sm focus:outline-none focus:border-[#14532D]"
              />
            </div>

            <select
              value={cropFilter}
              onChange={(e) => setCropFilter(e.target.value)}
              aria-label="Filter by crop"
              className="rounded-lg border border-stone-300 px-3 py-2 text-sm bg-white"
            >
              <option value="All">All Crops</option>
              {PRIORITY_CROP_NAMES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              aria-label="Filter by date"
              className="rounded-lg border border-stone-300 px-3 py-2 text-sm bg-white"
            />
          </div>

          <div className="flex gap-2 shrink-0">
            <button
              type="button"
              onClick={exportCsv}
              disabled={filtered.length === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-stone-300 bg-white text-xs font-semibold text-[#111C15] hover:bg-stone-50 disabled:opacity-50 cursor-pointer"
            >
              <Download className="w-4 h-4" /> Export CSV
            </button>
            <Link
              to="/diagnose"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#14532D] text-white text-xs font-semibold hover:bg-[#166534]"
            >
              <Camera className="w-4 h-4" /> New Scan
            </Link>
          </div>
        </div>

        {/* Table / Cards */}
        <div className="bg-white border border-stone-200 rounded-xl overflow-hidden">
          {loading ? (
            <div className="p-8 text-sm text-stone-500">Loading scan history...</div>
          ) : filtered.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm font-medium text-stone-700">No matching scans found.</p>
              <p className="mt-1 text-xs text-stone-500">
                Save a diagnosis from the Leaf Scanner to view and export records here—even offline.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-stone-100">
              {filtered.map((s) => (
                <div
                  key={s.id}
                  className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-stone-50/70 transition-colors"
                >
                  <div className="flex items-start gap-4 min-w-0">
                    {s.imagePreviewDataUrl && (
                      <img
                        src={s.imagePreviewDataUrl}
                        alt={s.cropName}
                        className="w-14 h-14 rounded-lg object-cover border border-stone-200 shrink-0"
                      />
                    )}
                    <div className="min-w-0">
                      <Link
                        to={`/diagnosis/${s.id}`}
                        className="font-display text-base font-bold text-[#111C15] hover:text-[#14532D] block truncate"
                      >
                        {s.condition}
                      </Link>
                      <p className="mt-0.5 text-xs text-stone-500">
                        {s.cropName} · Severity: {s.severity} · Confidence:{' '}
                        <span className="font-mono tabular-nums">
                          {s.confidence > 0 ? `${Math.round(s.confidence * 100)}%` : 'N/A'}
                        </span>{' '}
                        · {new Date(s.createdAt).toLocaleDateString()} · <span className="capitalize">{s.syncStatus}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Link
                      to={`/diagnosis/${s.id}`}
                      className="px-3 py-1.5 rounded-lg border border-stone-200 text-xs font-semibold text-[#111C15] hover:bg-stone-100"
                    >
                      View
                    </Link>
                    <button
                      type="button"
                      onClick={() =>
                        downloadDiagnosisTextReport({
                          id: s.id,
                          cropName: s.cropName,
                          plantDetected: s.plantDetected,
                          condition: s.condition,
                          confidence: s.confidence,
                          imageQuality: s.imageQuality,
                          severity: s.severity,
                          symptoms: s.symptoms,
                          possibleCauses: s.possibleCauses,
                          recommendedActions: s.recommendedActions,
                          preventionTips: s.preventionTips,
                          limitations: s.limitations,
                          analyzedAt: s.createdAt,
                          notes: s.notes,
                        })
                      }
                      className="p-2 rounded-lg border border-stone-200 text-stone-600 hover:text-[#14532D] cursor-pointer"
                      aria-label="Download individual report"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(s)}
                      className="p-2 rounded-lg border border-stone-200 text-stone-500 hover:text-red-700 cursor-pointer"
                      aria-label="Delete scan record"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};
