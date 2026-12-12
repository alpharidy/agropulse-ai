import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  BookOpen,
  Camera,
  CloudSun,
  FileWarning,
  History,
  RefreshCw,
  Sprout,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { collection, getDocs, limit, orderBy, query, where } from 'firebase/firestore';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { DashboardLayout } from '../components/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { getAllOfflineScans, getWeatherCacheOffline } from '../lib/offlineDb';
import { CROP_KNOWLEDGE_BASE, NIGERIA_LOCATIONS } from '../data/agriculturalKnowledge';
import type { DiseaseReportRecord, ScanRecord, WeatherAdvisoryResponse } from '../types';

export const DashboardPage: React.FC = () => {
  const { user, authReady, profile, pendingSyncCount, isSyncing, syncNow } = useAuth();
  const isOnline = useOnlineStatus();

  const [scans, setScans] = useState<ScanRecord[]>([]);
  const [recentReports, setRecentReports] = useState<DiseaseReportRecord[]>([]);
  const [cachedWeather, setCachedWeather] = useState<WeatherAdvisoryResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function loadDashboard() {
      setLoading(true);
      try {
        const offlineScans = await getAllOfflineScans();
        let merged = [...offlineScans];

        if (isOnline && authReady && user) {
          try {
            const q = query(
              collection(db, 'scan_history'),
              where('userId', '==', user.uid),
              orderBy('createdAt', 'desc'),
              limit(30)
            );
            const snap = await getDocs(q);
            const cloudScans: ScanRecord[] = snap.docs.map((d) => {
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
            for (const s of cloudScans) map.set(s.id, s);
            for (const s of offlineScans) {
              if (!map.has(s.id) || s.syncStatus === 'pending') map.set(s.id, s);
            }
            merged = Array.from(map.values()).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
          } catch (err) {
            handleFirestoreError(err, OperationType.LIST, 'scan_history');
          }

          try {
            const rq = query(
              collection(db, 'disease_reports'),
              where('reporterId', '==', user.uid),
              orderBy('createdAt', 'desc'),
              limit(5)
            );
            const rSnap = await getDocs(rq);
            if (active) {
              setRecentReports(
                rSnap.docs.map((d) => {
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
                    status: data.status,
                    createdAt: data.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
                    updatedAt: data.updatedAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
                  };
                })
              );
            }
          } catch {
            // Keep empty if no reports or offline
          }
        }

        if (active) setScans(merged);

        // Load cached weather or fetch for user's default location
        const defaultLoc = NIGERIA_LOCATIONS.find((l) => l.state === profile?.state) || NIGERIA_LOCATIONS[0];
        const cacheKey = `${defaultLoc.lat.toFixed(2)},${defaultLoc.lon.toFixed(2)}`;
        const cached = await getWeatherCacheOffline(cacheKey);
        if (cached && active) {
          setCachedWeather(cached);
        } else if (isOnline) {
          try {
            const resp = await fetch(
              `/api/weather?lat=${defaultLoc.lat}&lon=${defaultLoc.lon}&name=${encodeURIComponent(
                `${defaultLoc.city}, ${defaultLoc.state}`
              )}`
            );
            if (resp.ok) {
              const w = (await resp.json()) as WeatherAdvisoryResponse;
              if (active) setCachedWeather(w);
            }
          } catch {
            // Ignore offline weather fetch errors
          }
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadDashboard();
    return () => {
      active = false;
    };
  }, [authReady, user, isOnline, profile?.state]);

  const savedCrops = profile?.primaryCrops?.length ? profile.primaryCrops : ['Cassava', 'Maize'];

  // Real chart data computed strictly from saved scans
  const cropBreakdownMap = new Map<string, number>();
  for (const s of scans) {
    const key = s.cropName || 'Other';
    cropBreakdownMap.set(key, (cropBreakdownMap.get(key) || 0) + 1);
  }
  const chartData = Array.from(cropBreakdownMap.entries()).map(([crop, count]) => ({
    crop,
    scans: count,
  }));

  const quickActions = [
    { label: 'Diagnose a Leaf', to: '/diagnose', icon: Camera, primary: true },
    { label: 'My Scan History', to: '/history', icon: History },
    { label: 'Weather Advisory', to: '/weather', icon: CloudSun },
    { label: 'Crop Library', to: '/crops', icon: Sprout },
    { label: 'Farming Guides', to: '/guides', icon: BookOpen },
    { label: 'Report a Crop Disease', to: '/reports', icon: FileWarning },
  ];

  return (
    <DashboardLayout
      title={`Welcome, ${profile?.displayName || user?.displayName || 'Farmer'}`}
      subtitle="Field diagnostics, offline crop library, and climate advisory overview"
    >
      <div className="space-y-6">
        {/* Top Metrics Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 rounded-xl bg-white border border-stone-200">
            <p className="text-xs font-medium text-stone-500">Saved Scans</p>
            <p className="mt-2 font-display text-3xl font-bold text-[#111C15] tabular-nums">
              {loading ? '—' : scans.length}
            </p>
            <p className="mt-1 text-xs text-stone-500">Stored locally &amp; cloud synced</p>
          </div>

          <div className="p-5 rounded-xl bg-white border border-stone-200">
            <p className="text-xs font-medium text-stone-500">Priority Crops Tracked</p>
            <p className="mt-2 font-display text-3xl font-bold text-[#111C15] tabular-nums">
              {savedCrops.length}
            </p>
            <p className="mt-1 text-xs text-stone-600 truncate">{savedCrops.join(', ')}</p>
          </div>

          <div className="p-5 rounded-xl bg-white border border-stone-200">
            <p className="text-xs font-medium text-stone-500">Field Weather</p>
            {cachedWeather ? (
              <>
                <p className="mt-2 font-display text-3xl font-bold text-[#111C15] tabular-nums">
                  {Math.round(cachedWeather.current.temperatureC)}°C
                </p>
                <p className="mt-1 text-xs text-stone-600 truncate">
                  {cachedWeather.current.condition} · {cachedWeather.locationName}
                </p>
              </>
            ) : (
              <>
                <p className="mt-2 font-display text-xl font-bold text-stone-700">No Cached Data</p>
                <Link to="/weather" className="mt-1 inline-block text-xs text-[#14532D] underline">
                  Select farm location
                </Link>
              </>
            )}
          </div>

          <div className="p-5 rounded-xl bg-white border border-stone-200">
            <p className="text-xs font-medium text-stone-500">Connectivity &amp; Sync</p>
            <div className="mt-2 flex items-center gap-2">
              {isOnline ? (
                <Wifi className="w-5 h-5 text-[#15803D]" />
              ) : (
                <WifiOff className="w-5 h-5 text-amber-700" />
              )}
              <span className="font-display text-xl font-bold text-[#111C15]">
                {isOnline ? 'Online' : 'Offline'}
              </span>
            </div>
            <div className="mt-1 flex items-center justify-between text-xs text-stone-600">
              <span className="tabular-nums">{pendingSyncCount} pending sync</span>
              {pendingSyncCount > 0 && isOnline && user && (
                <button
                  type="button"
                  onClick={() => syncNow()}
                  disabled={isSyncing}
                  className="inline-flex items-center gap-1 font-semibold text-[#14532D] hover:underline cursor-pointer"
                >
                  <RefreshCw className={`w-3 h-3 ${isSyncing ? 'animate-spin' : ''}`} />
                  Sync
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div>
          <h2 className="font-display text-base font-bold text-[#111C15] mb-3">Quick Actions</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {quickActions.map((qa) => {
              const Icon = qa.icon;
              return (
                <Link
                  key={qa.to}
                  to={qa.to}
                  className={`p-4 rounded-xl border flex flex-col justify-between gap-3 transition-colors min-h-[100px] ${
                    qa.primary
                      ? 'bg-[#14532D] text-white border-[#14532D] hover:bg-[#166534]'
                      : 'bg-white text-[#111C15] border-stone-200 hover:border-[#14532D]/40'
                  }`}
                >
                  <Icon className={`w-5 h-5 ${qa.primary ? 'text-emerald-200' : 'text-[#14532D]'}`} />
                  <span className="text-xs font-semibold leading-snug">{qa.label}</span>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Main 2-Column Content */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Recent Crop Diagnoses */}
          <div className="lg:col-span-7 bg-white border border-stone-200 rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-base font-bold text-[#111C15]">Recent Crop Diagnoses</h2>
              <Link to="/history" className="text-xs font-semibold text-[#14532D] hover:underline">
                View all
              </Link>
            </div>

            {scans.length === 0 ? (
              <div className="py-10 text-center border border-dashed border-stone-200 rounded-xl">
                <Camera className="w-8 h-8 text-stone-400 mx-auto mb-2" />
                <p className="text-sm font-medium text-stone-700">No crop diagnoses saved yet</p>
                <p className="mt-1 text-xs text-stone-500 max-w-sm mx-auto">
                  Upload or capture a leaf photo to run AI-assisted plant health detection and save results to your farm log.
                </p>
                <Link
                  to="/diagnose"
                  className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#14532D] text-white text-xs font-semibold hover:bg-[#166534]"
                >
                  Diagnose Your First Leaf
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-stone-100">
                {scans.slice(0, 5).map((scan) => (
                  <Link
                    key={scan.id}
                    to={`/diagnosis/${scan.id}`}
                    className="py-3.5 flex items-center justify-between gap-4 hover:bg-stone-50/70 px-2 rounded-lg transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#111C15] truncate">{scan.condition}</p>
                      <p className="mt-0.5 text-xs text-stone-500 truncate">
                        {scan.cropName} · Severity: {scan.severity} · {new Date(scan.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="font-mono text-xs font-medium text-stone-700 tabular-nums">
                        {scan.confidence > 0 ? `${Math.round(scan.confidence * 100)}%` : 'N/A'}
                      </span>
                      <p className="text-[11px] text-stone-400 capitalize">{scan.syncStatus}</p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Alerts + Crop Scan Chart */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white border border-stone-200 rounded-xl p-6">
              <h2 className="font-display text-base font-bold text-[#111C15] mb-3">
                Agricultural Weather Alerts
              </h2>
              {cachedWeather?.advisories.alerts?.length ? (
                <div className="space-y-3">
                  {cachedWeather.advisories.alerts.map((al, i) => (
                    <div key={i} className="p-3.5 rounded-lg bg-[#FAFBF8] border border-stone-200">
                      <div className="flex items-center gap-2 text-xs font-semibold text-[#111C15]">
                        <AlertCircle
                          className={`w-4 h-4 shrink-0 ${
                            al.level === 'critical'
                              ? 'text-red-700'
                              : al.level === 'warning'
                              ? 'text-amber-700'
                              : 'text-[#15803D]'
                          }`}
                        />
                        <span>{al.title}</span>
                      </div>
                      <p className="mt-1.5 text-xs text-stone-600 leading-relaxed">{al.detail}</p>
                    </div>
                  ))}
                  <p className="text-[11px] text-stone-400">
                    Forecast updated: {new Date(cachedWeather.fetchedAt).toLocaleString()}
                  </p>
                </div>
              ) : (
                <p className="text-xs text-stone-500">
                  Visit Weather Advisory to load live meteorological alerts for your state.
                </p>
              )}
            </div>

            <div className="bg-white border border-stone-200 rounded-xl p-6">
              <h2 className="font-display text-base font-bold text-[#111C15] mb-1">Scans by Crop</h2>
              <p className="text-xs text-stone-500 mb-4">Calculated from your saved scan history</p>
              {chartData.length === 0 ? (
                <p className="text-xs text-stone-500 py-6 text-center border border-dashed border-stone-200 rounded-lg">
                  Scan distribution chart will appear after your first saved diagnosis.
                </p>
              ) : (
                <div className="h-44 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" />
                      <XAxis dataKey="crop" tick={{ fontSize: 11, fill: '#57534E' }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#57534E' }} />
                      <Tooltip />
                      <Bar dataKey="scans" fill="#14532D" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Saved Crops Reference + Recent Reports */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-stone-200 rounded-xl p-6">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-base font-bold text-[#111C15]">Your Priority Crops</h2>
              <Link to="/crops" className="text-xs font-semibold text-[#14532D] hover:underline">
                Full library
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {CROP_KNOWLEDGE_BASE.filter((c) => savedCrops.includes(c.name)).map((crop) => (
                <Link
                  key={crop.id}
                  to={`/crops?crop=${crop.id}`}
                  className="p-3.5 rounded-lg border border-stone-200 hover:border-[#14532D]/40 transition-colors"
                >
                  <p className="text-sm font-semibold text-[#111C15]">{crop.name}</p>
                  <p className="text-xs text-stone-500 mt-0.5">
                    {crop.category} · {crop.diseases.length} documented diseases
                  </p>
                </Link>
              ))}
            </div>
          </div>

          <div className="bg-white border border-stone-200 rounded-xl p-6">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-base font-bold text-[#111C15]">Your Submitted Disease Reports</h2>
              <Link to="/reports" className="text-xs font-semibold text-[#14532D] hover:underline">
                Submit report
              </Link>
            </div>
            {recentReports.length === 0 ? (
              <p className="text-xs text-stone-500 py-4">
                No disease reports submitted yet. You can submit field observations (even offline as drafts) for extension officer review.
              </p>
            ) : (
              <div className="divide-y divide-stone-100">
                {recentReports.map((r) => (
                  <div key={r.id} className="py-2.5 flex items-center justify-between text-xs">
                    <div>
                      <p className="font-semibold text-[#111C15]">{r.crop} — {r.condition}</p>
                      <p className="text-stone-500">{r.state} · Severity: {r.severity}</p>
                    </div>
                    <span className="font-medium capitalize text-[#14532D]">{r.status.replace('_', ' ')}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};
