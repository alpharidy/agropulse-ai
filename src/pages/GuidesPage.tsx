import React, { useEffect, useState } from 'react';
import { Bookmark, BookmarkCheck, Search, Volume2 } from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import { useLanguage } from '../context/LanguageContext';
import { AGRICULTURAL_GUIDES } from '../data/agriculturalKnowledge';
import {
  getSavedGuidesOffline,
  removeSavedGuideOffline,
  saveGuideOffline,
} from '../lib/offlineDb';
import type { AgriculturalGuideItem } from '../types';

const GUIDE_CATEGORIES = [
  'All',
  'Crop diseases',
  'Pest management',
  'Soil health',
  'Irrigation',
  'Climate-smart agriculture',
  'Planting guides',
  'Harvesting',
  'Post-harvest management',
  'Sustainable agriculture',
] as const;

export const GuidesPage: React.FC = () => {
  const { speak } = useLanguage();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string>('All');
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [onlyOfflineSaved, setOnlyOfflineSaved] = useState(false);

  useEffect(() => {
    async function loadSaved() {
      const saved = await getSavedGuidesOffline();
      setSavedIds(new Set(saved.map((g) => g.id)));
    }
    loadSaved();
  }, []);

  const toggleSaveOffline = async (guide: AgriculturalGuideItem) => {
    if (savedIds.has(guide.id)) {
      await removeSavedGuideOffline(guide.id);
      setSavedIds((prev) => {
        const next = new Set(prev);
        next.delete(guide.id);
        return next;
      });
    } else {
      await saveGuideOffline(guide);
      setSavedIds((prev) => new Set(prev).add(guide.id));
    }
  };

  const filtered = AGRICULTURAL_GUIDES.filter((g) => {
    const matchCat = category === 'All' || g.category === category;
    const matchSaved = !onlyOfflineSaved || savedIds.has(g.id);
    const matchQuery =
      !search.trim() ||
      g.title.toLowerCase().includes(search.toLowerCase()) ||
      g.crop.toLowerCase().includes(search.toLowerCase()) ||
      g.introduction.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSaved && matchQuery;
  });

  return (
    <DashboardLayout
      title="Agricultural Knowledge Library"
      subtitle="Search practical extension guides and save articles offline for low-connectivity field visits"
    >
      <div className="space-y-6">
        <div className="bg-white border border-stone-200 rounded-xl p-4 space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 justify-between">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search farming guides by topic, crop, or practice..."
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-stone-300 text-sm"
              />
            </div>
            <button
              type="button"
              onClick={() => setOnlyOfflineSaved((v) => !v)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold border cursor-pointer ${
                onlyOfflineSaved
                  ? 'bg-[#14532D] text-white border-[#14532D]'
                  : 'bg-white text-stone-700 border-stone-300'
              }`}
            >
              <BookmarkCheck className="w-4 h-4" />
              Saved Offline ({savedIds.size})
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {GUIDE_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  category === cat
                    ? 'bg-[#14532D] text-white'
                    : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filtered.map((guide) => {
            const isSaved = savedIds.has(guide.id);
            return (
              <article
                key={guide.id}
                className="bg-white border border-stone-200 rounded-xl p-6 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-stone-500">
                        {guide.category} · {guide.crop} · Updated {guide.updatedAt}
                      </p>
                      <h2 className="mt-1 font-display text-lg font-bold text-[#111C15] leading-snug">
                        {guide.title}
                      </h2>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          speak(`${guide.title}. ${guide.introduction} ${guide.recommendations.join('. ')}`)
                        }
                        className="p-2 rounded-lg border border-stone-200 text-stone-600 hover:text-[#14532D] cursor-pointer"
                        aria-label="Listen to guide"
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleSaveOffline(guide)}
                        className={`p-2 rounded-lg border cursor-pointer ${
                          isSaved
                            ? 'bg-[#ECFDF5] border-[#14532D]/30 text-[#14532D]'
                            : 'border-stone-200 text-stone-600 hover:text-[#14532D]'
                        }`}
                        aria-label={isSaved ? 'Remove offline guide' : 'Save guide offline'}
                        title={isSaved ? 'Saved for offline access' : 'Save for offline access'}
                      >
                        {isSaved ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <p className="text-sm text-stone-700 leading-relaxed">{guide.introduction}</p>

                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-500 mb-1.5">
                      Key Information
                    </h3>
                    <ul className="space-y-1 text-sm text-stone-700 list-disc pl-4">
                      {guide.keyPoints.map((kp, i) => (
                        <li key={i}>{kp}</li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-500 mb-1.5">
                      Practical Recommendations
                    </h3>
                    <ul className="space-y-1 text-sm text-stone-700 list-disc pl-4">
                      {guide.recommendations.map((rec, i) => (
                        <li key={i}>{rec}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="pt-3 border-t border-stone-100 text-xs text-stone-500">
                  References: {guide.references.join(' · ')}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </DashboardLayout>
  );
};
