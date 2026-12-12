import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCircle2, Search, ShieldAlert, Volume2 } from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import { useLanguage } from '../context/LanguageContext';
import { CROP_KNOWLEDGE_BASE } from '../data/agriculturalKnowledge';
import { cacheCropsOffline, getCachedCropsOffline } from '../lib/offlineDb';
import type { CropKnowledgeItem } from '../types';

export const CropsPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { speak } = useLanguage();

  const [crops, setCrops] = useState<CropKnowledgeItem[]>(CROP_KNOWLEDGE_BASE);
  const [search, setSearch] = useState('');
  const [cachedConfirm, setCachedConfirm] = useState(false);

  const selectedCropId = searchParams.get('crop') || crops[0]?.id || 'cassava';

  useEffect(() => {
    async function syncOfflineCrops() {
      try {
        await cacheCropsOffline(CROP_KNOWLEDGE_BASE);
        setCachedConfirm(true);
      } catch {
        const cached = await getCachedCropsOffline();
        if (cached.length) setCrops(cached);
      }
    }
    syncOfflineCrops();
  }, []);

  const filteredCrops = crops.filter(
    (c) =>
      !search.trim() ||
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.diseases.some((d) => d.name.toLowerCase().includes(search.toLowerCase()))
  );

  const activeCrop = crops.find((c) => c.id === selectedCropId) || filteredCrops[0] || crops[0];

  return (
    <DashboardLayout
      title="Crop & Treatment Library"
      subtitle="West African crop disease identification, cultural practices, and safe management guidance"
    >
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search crops or diseases (e.g. Cassava, Blight, Blast)..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-stone-300 bg-white text-sm"
            />
          </div>
          {cachedConfirm && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#14532D]">
              <CheckCircle2 className="w-4 h-4" />
              All 10 priority crops cached for offline field access
            </span>
          )}
        </div>

        {/* Interactive Crop Selector Tabs */}
        <div className="flex flex-wrap gap-2">
          {filteredCrops.map((crop) => {
            const active = crop.id === activeCrop.id;
            return (
              <button
                key={crop.id}
                type="button"
                onClick={() => setSearchParams({ crop: crop.id })}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer min-h-[40px] ${
                  active
                    ? 'bg-[#14532D] text-white'
                    : 'bg-white border border-stone-200 text-stone-700 hover:bg-stone-50'
                }`}
              >
                {crop.name}
              </button>
            );
          })}
        </div>

        {/* Active Crop Detail */}
        {activeCrop && (
          <div className="space-y-6">
            <div className="bg-white border border-stone-200 rounded-xl p-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              <div className={activeCrop.imageUrl ? 'md:col-span-8' : 'md:col-span-12'}>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs text-stone-500">
                      {activeCrop.category} · <span className="italic">{activeCrop.scientificName}</span>
                    </p>
                    <h2 className="mt-1 font-display text-2xl font-bold text-[#111C15]">{activeCrop.name}</h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => speak(`${activeCrop.name}. ${activeCrop.summary}`)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-stone-200 text-xs font-semibold text-[#14532D] cursor-pointer"
                  >
                    <Volume2 className="w-4 h-4" /> Listen
                  </button>
                </div>
                <p className="mt-3 text-sm text-stone-700 leading-relaxed">{activeCrop.summary}</p>
                <p className="mt-3 text-xs text-stone-600">
                  <strong>Optimal Growing Conditions:</strong> {activeCrop.optimalConditions}
                </p>
              </div>

              {activeCrop.imageUrl && (
                <div className="md:col-span-4 h-44 rounded-xl overflow-hidden border border-stone-200">
                  <img
                    src={activeCrop.imageUrl}
                    alt={activeCrop.name}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>
              )}
            </div>

            {/* Diseases List */}
            <div className="space-y-5">
              {activeCrop.diseases.map((d) => (
                <div key={d.name} className="bg-white border border-stone-200 rounded-xl p-6 space-y-5">
                  <div className="border-b border-stone-100 pb-4">
                    <h3 className="font-display text-xl font-bold text-[#111C15]">{d.name}</h3>
                    <p className="text-xs text-stone-500 mt-1">Pathogen / Vector: {d.pathogenType}</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-stone-500 mb-2">
                        Recognisable Symptoms
                      </h4>
                      <ul className="space-y-1.5 text-sm text-stone-700 list-disc pl-4">
                        {d.symptoms.map((s, idx) => (
                          <li key={idx}>{s}</li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-stone-500 mb-2">
                        Possible Causes
                      </h4>
                      <ul className="space-y-1.5 text-sm text-stone-700 list-disc pl-4">
                        {d.causes.map((c, idx) => (
                          <li key={idx}>{c}</li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-stone-500 mb-2">
                        Prevention Methods
                      </h4>
                      <ul className="space-y-1.5 text-sm text-stone-700 list-disc pl-4">
                        {d.prevention.map((p, idx) => (
                          <li key={idx}>{p}</li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-stone-500 mb-2">
                        Management Recommendations
                      </h4>
                      <ul className="space-y-1.5 text-sm text-stone-700 list-disc pl-4">
                        {d.management.map((m, idx) => (
                          <li key={idx}>{m}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2.5 text-xs text-amber-900">
                    <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
                    <div>
                      <p className="font-semibold">Crop Protection &amp; Pesticide Safety Guidance</p>
                      <p className="mt-1 leading-relaxed">{d.pesticideSafetyNote}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};
