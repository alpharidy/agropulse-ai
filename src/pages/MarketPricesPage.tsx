import React, { useEffect, useState } from 'react';
import { AlertCircle, Info, RefreshCw, Store } from 'lucide-react';
import { collection, getDocs, limit, orderBy, query } from 'firebase/firestore';
import { DashboardLayout } from '../components/DashboardLayout';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { PRIORITY_CROP_NAMES } from '../data/agriculturalKnowledge';
import { db } from '../lib/firebase';
import type { MarketPriceRecord } from '../types';

interface ApiFeedResponse {
  configured: boolean;
  available: boolean;
  providerName: string | null;
  fetchedAt: string | null;
  entries: Array<MarketPriceRecord & { sourceName?: string }>;
  message: string;
}

export const MarketPricesPage: React.FC = () => {
  const isOnline = useOnlineStatus();
  const [liveFeed, setLiveFeed] = useState<ApiFeedResponse | null>(null);
  const [verifiedDbEntries, setVerifiedDbEntries] = useState<MarketPriceRecord[]>([]);
  const [cropFilter, setCropFilter] = useState('All');
  const [stateFilter, setStateFilter] = useState('All');
  const [marketSearch, setMarketSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const loadMarketData = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (cropFilter !== 'All') params.set('crop', cropFilter);
      if (stateFilter !== 'All') params.set('state', stateFilter);
      const res = await fetch(`/api/market-prices?${params.toString()}`);
      if (res.ok) {
        setLiveFeed((await res.json()) as ApiFeedResponse);
      }
    } catch {
      setLiveFeed(null);
    }

    if (isOnline) {
      try {
        const q = query(collection(db, 'market_prices'), orderBy('recordedDate', 'desc'), limit(50));
        const snap = await getDocs(q);
        setVerifiedDbEntries(
          snap.docs
            .map((d) => {
              const data = d.data();
              return {
                id: d.id,
                crop: data.crop,
                state: data.state,
                market: data.market,
                price: data.price,
                unit: data.unit,
                currency: data.currency,
                isSampleEntry: Boolean(data.isSampleEntry),
                recordedDate: data.recordedDate,
              };
            })
            .filter((item) => !item.isSampleEntry)
        );
      } catch {
        setVerifiedDbEntries([]);
      }
    }
    setLoading(false);
  };

  useEffect(() => {
    loadMarketData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOnline]);

  const apiEntries: MarketPriceRecord[] = (liveFeed?.entries || []).map((e) => ({
    ...e,
    isSampleEntry: false,
  }));

  const combinedEntries = [...apiEntries, ...verifiedDbEntries];
  const states = Array.from(new Set(combinedEntries.map((m) => m.state)));

  const filtered = combinedEntries.filter((m) => {
    const mc = cropFilter === 'All' || m.crop === cropFilter;
    const ms = stateFilter === 'All' || m.state === stateFilter;
    const mm = !marketSearch.trim() || m.market.toLowerCase().includes(marketSearch.toLowerCase());
    const md = !dateFilter || m.recordedDate === dateFilter;
    return mc && ms && mm && md;
  });

  const isUnavailable = !loading && !liveFeed?.available && verifiedDbEntries.length === 0;

  return (
    <DashboardLayout
      title="Market Price Information"
      subtitle="Agricultural commodity price monitoring with verified external feed integration"
    >
      <div className="space-y-6">
        {/* Honest Provider Status Banner */}
        <div
          className={`p-4 rounded-xl border text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            liveFeed?.available
              ? 'bg-[#ECFDF5] border-emerald-200 text-[#14532D]'
              : 'bg-amber-50 border-amber-200 text-amber-900'
          }`}
        >
          <div className="flex items-start gap-2.5">
            <Info className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              {liveFeed?.available ? (
                <span>
                  <strong>Connected Provider:</strong> {liveFeed.providerName}
                  {liveFeed.fetchedAt ? ` · Last updated ${new Date(liveFeed.fetchedAt).toLocaleString()}` : ''}
                </span>
              ) : (
                <span>
                  <strong>Live Market Price Feed Unavailable:</strong>{' '}
                  {liveFeed?.message ||
                    'No external commodity market price provider is connected yet. AgroPulse never fabricates commodity prices.'}
                </span>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={loadMarketData}
            disabled={loading || !isOnline}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-current/25 font-semibold shrink-0 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Check Feed
          </button>
        </div>

        {/* Filters */}
        <div className="bg-white border border-stone-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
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

          <select
            value={stateFilter}
            onChange={(e) => setStateFilter(e.target.value)}
            aria-label="Filter by state"
            className="rounded-lg border border-stone-300 px-3 py-2 text-sm bg-white"
          >
            <option value="All">All States</option>
            {states.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          <input
            type="search"
            value={marketSearch}
            onChange={(e) => setMarketSearch(e.target.value)}
            placeholder="Filter by market name..."
            className="rounded-lg border border-stone-300 px-3 py-2 text-sm"
          />

          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            aria-label="Filter by recorded date"
            className="rounded-lg border border-stone-300 px-3 py-2 text-sm bg-white"
          />
        </div>

        {/* Clearly Labelled Unavailable State OR Genuine Price Table */}
        {isUnavailable ? (
          <div className="bg-white border border-stone-200 rounded-xl p-8 md:p-10 text-center space-y-4">
            <AlertCircle className="w-10 h-10 text-amber-700 mx-auto" />
            <div className="max-w-xl mx-auto space-y-2">
              <h2 className="font-display text-xl font-bold text-[#111C15]">
                Live Commodity Market Prices Are Unavailable
              </h2>
              <p className="text-sm text-stone-600 leading-relaxed">
                An external agricultural market-price API provider is not configured on this deployment, and no verified field price surveys have been published yet. Rather than displaying estimated or fabricated prices, AgroPulse keeps this feed paused until a real data source is connected.
              </p>
            </div>
            <div className="pt-2 text-xs text-stone-500 max-w-lg mx-auto border-t border-stone-100">
              To activate live market rates later, configure <code className="font-mono text-stone-700">MARKET_PRICE_API_URL</code> and <code className="font-mono text-stone-700">MARKET_PRICE_API_KEY</code> in secure server secrets, or publish verified cooperative market entries from the Admin Console.
            </div>
          </div>
        ) : (
          <div className="bg-white border border-stone-200 rounded-xl overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-stone-200 bg-[#FAFBF8] text-xs font-semibold text-stone-600">
                  <th className="py-3 px-4">Crop</th>
                  <th className="py-3 px-4">State</th>
                  <th className="py-3 px-4">Market Location</th>
                  <th className="py-3 px-4 text-right">Price</th>
                  <th className="py-3 px-4">Unit</th>
                  <th className="py-3 px-4">Last Updated</th>
                  <th className="py-3 px-4">Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-sm">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-stone-500 text-xs">
                      Checking live market feed and verified records...
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-stone-500 text-xs">
                      No verified market price records match your current filters.
                    </td>
                  </tr>
                ) : (
                  filtered.map((item) => (
                    <tr key={item.id} className="hover:bg-stone-50/70">
                      <td className="py-3 px-4 font-semibold text-[#111C15]">{item.crop}</td>
                      <td className="py-3 px-4 text-stone-700">{item.state}</td>
                      <td className="py-3 px-4 text-stone-700">
                        <span className="inline-flex items-center gap-1.5">
                          <Store className="w-3.5 h-3.5 text-[#14532D]" />
                          {item.market}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold text-[#111C15] tabular-nums">
                        {item.currency} {item.price.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-stone-600">{item.unit}</td>
                      <td className="py-3 px-4 font-mono text-xs text-stone-500 tabular-nums">
                        {item.recordedDate}
                      </td>
                      <td className="py-3 px-4 text-xs text-[#14532D] font-semibold">
                        Verified Record
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};
