import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, FileWarning, Info, MapPin } from 'lucide-react';
import { collection, getDocs, limit, orderBy, query } from 'firebase/firestore';
import { DashboardLayout } from '../components/DashboardLayout';
import { NigeriaOutbreakMap, type OutbreakMapProviderKind } from '../components/NigeriaOutbreakMap';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { PRIORITY_CROP_NAMES } from '../data/agriculturalKnowledge';
import { db } from '../lib/firebase';
import type { OutbreakRecord } from '../types';

export const OutbreaksPage: React.FC = () => {
  const isOnline = useOnlineStatus();
  const [liveOutbreaks, setLiveOutbreaks] = useState<OutbreakRecord[]>([]);
  const [cropFilter, setCropFilter] = useState('All');
  const [selectedRecord, setSelectedRecord] = useState<OutbreakRecord | null>(null);
  const [mapboxConfigured, setMapboxConfigured] = useState(false);
  const [mapProvider, setMapProvider] = useState<OutbreakMapProviderKind>('offline-vector');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadOutbreaks() {
      setLoading(true);
      try {
        const res = await fetch('/api/integrations/status');
        if (res.ok) {
          const status = await res.json();
          const hasMapbox = Boolean(status.mapbox?.configured);
          setMapboxConfigured(hasMapbox);
          setMapProvider(hasMapbox ? 'mapbox' : 'offline-vector');
        }
      } catch {
        // Keep built-in offline vector map
      }

      if (!isOnline) {
        setLoading(false);
        return;
      }

      try {
        const q = query(collection(db, 'outbreaks'), orderBy('reportedDate', 'desc'), limit(50));
        const snap = await getDocs(q);
        const list: OutbreakRecord[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              crop: data.crop,
              condition: data.condition,
              state: data.state,
              region: data.region,
              lat: data.lat,
              lng: data.lng,
              reportCount: data.reportCount,
              severity: data.severity,
              isSample: Boolean(data.isSample),
              reportedDate: data.reportedDate,
            };
          })
          .filter((item) => !item.isSample);
        setLiveOutbreaks(list);
      } catch {
        setLiveOutbreaks([]);
      } finally {
        setLoading(false);
      }
    }
    loadOutbreaks();
  }, [isOnline]);

  const filtered = liveOutbreaks.filter(
    (item) => cropFilter === 'All' || item.crop.toLowerCase() === cropFilter.toLowerCase()
  );

  return (
    <DashboardLayout
      title="Regional Disease Monitoring Map"
      subtitle="Aggregated state-level crop health patterns (private farm GPS & personal contacts are never exposed)"
    >
      <div className="space-y-6">
        <div className="p-4 rounded-xl bg-[#FAFBF8] border border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-stone-700">
          <div className="flex items-start gap-2.5">
            <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#14532D]" />
            <span>
              {loading
                ? 'Checking verified extension outbreak reports...'
                : liveOutbreaks.length === 0
                ? 'No verified regional outbreak alerts have been published yet. AgroPulse only displays verified reports—no simulated outbreaks are fabricated.'
                : `Showing ${liveOutbreaks.length} extension-verified regional outbreak record(s).`}
            </span>
          </div>
          <span className="font-mono text-[11px] text-stone-500 shrink-0">
            Map Provider: {mapboxConfigured ? 'Mapbox Configured' : 'Offline Vector Ready'}
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <label htmlFor="ob-crop" className="text-xs font-semibold text-stone-600">
              Filter Crop:
            </label>
            <select
              id="ob-crop"
              value={cropFilter}
              onChange={(e) => setCropFilter(e.target.value)}
              className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-medium"
            >
              <option value="All">All Crops</option>
              {PRIORITY_CROP_NAMES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <Link
            to="/reports"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#14532D] text-white text-xs font-semibold hover:bg-[#166534]"
          >
            <FileWarning className="w-4 h-4" /> Report a Crop Disease
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7">
            <NigeriaOutbreakMap
              records={filtered}
              selectedId={selectedRecord?.id || null}
              onSelect={setSelectedRecord}
              provider={mapProvider}
              mapboxConfigured={mapboxConfigured}
            />
          </div>

          <div className="lg:col-span-5 bg-white border border-stone-200 rounded-xl p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-[#111C15]">
              {selectedRecord ? 'Selected Regional Case' : 'Verified Outbreak Cases'}
            </h2>

            {selectedRecord && (
              <div className="p-4 rounded-xl bg-[#FAFBF8] border border-stone-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-display text-base font-bold text-[#111C15]">
                    {selectedRecord.crop} — {selectedRecord.condition}
                  </span>
                </div>
                <p className="text-xs text-stone-600">
                  {selectedRecord.state} · {selectedRecord.region}
                </p>
                <p className="text-xs text-stone-700 font-mono tabular-nums">
                  Reports: {selectedRecord.reportCount} · Severity: {selectedRecord.severity} · Date:{' '}
                  {selectedRecord.reportedDate}
                </p>
                <p className="text-xs font-semibold text-[#14532D]">Verified Extension Record</p>
              </div>
            )}

            {filtered.length === 0 ? (
              <div className="py-8 text-center space-y-3 border border-dashed border-stone-200 rounded-xl px-4">
                <AlertCircle className="w-8 h-8 text-stone-400 mx-auto" />
                <p className="text-sm font-semibold text-[#111C15]">No Active Outbreak Reports</p>
                <p className="text-xs text-stone-500 leading-relaxed">
                  Verified regional outbreak alerts appear here once agricultural extension officers verify farmer disease reports.
                </p>
                <Link
                  to="/reports"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-stone-300 text-xs font-semibold text-[#111C15] hover:bg-stone-50"
                >
                  Submit a Field Observation
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-stone-100 max-h-80 overflow-y-auto">
                {filtered.map((rec) => (
                  <button
                    key={rec.id}
                    type="button"
                    onClick={() => setSelectedRecord(rec)}
                    className="w-full text-left py-3 px-2 hover:bg-stone-50 rounded-lg flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#111C15]">
                        {rec.crop} — {rec.condition}
                      </p>
                      <p className="text-xs text-stone-500">
                        <MapPin className="w-3 h-3 inline mr-1" />
                        {rec.state} · {rec.reportedDate} · Verified
                      </p>
                    </div>
                    <span className="font-mono text-xs font-semibold text-[#14532D] tabular-nums">
                      {rec.reportCount}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};
