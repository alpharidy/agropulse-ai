import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CloudRain,
  CloudSun,
  Compass,
  Droplets,
  MapPin,
  RefreshCw,
  Wind,
} from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { DashboardLayout } from '../components/DashboardLayout';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { NIGERIA_LOCATIONS } from '../data/agriculturalKnowledge';
import { getWeatherCacheOffline, saveWeatherCacheOffline } from '../lib/offlineDb';
import type { WeatherAdvisoryResponse } from '../types';

export const WeatherPage: React.FC = () => {
  const isOnline = useOnlineStatus();
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [customCoords, setCustomCoords] = useState<{ lat: number; lon: number; name: string } | null>(null);
  const [weather, setWeather] = useState<WeatherAdvisoryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [usingCache, setUsingCache] = useState(false);

  const activeLocation = customCoords || {
    lat: NIGERIA_LOCATIONS[selectedIdx].lat,
    lon: NIGERIA_LOCATIONS[selectedIdx].lon,
    name: `${NIGERIA_LOCATIONS[selectedIdx].city}, ${NIGERIA_LOCATIONS[selectedIdx].state}`,
  };

  const loadWeather = useCallback(async (lat: number, lon: number, name: string) => {
    setLoading(true);
    setErrorMsg(null);
    setUsingCache(false);
    const cacheKey = `${lat.toFixed(2)},${lon.toFixed(2)}`;

    if (isOnline) {
      try {
        const resp = await fetch(
          `/api/weather?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&name=${encodeURIComponent(name)}`
        );
        const data = await resp.json();
        if (resp.ok) {
          setWeather(data as WeatherAdvisoryResponse);
          await saveWeatherCacheOffline(cacheKey, data as WeatherAdvisoryResponse);
          setLoading(false);
          return;
        }
        setErrorMsg(data.error || 'Live weather provider unavailable.');
      } catch {
        setErrorMsg('Could not reach weather API endpoint.');
      }
    }

    const cached = await getWeatherCacheOffline(cacheKey);
    if (cached) {
      setWeather(cached);
      setUsingCache(true);
    } else if (!isOnline) {
      setErrorMsg('You are offline and no cached forecast is saved for this location yet.');
    }
    setLoading(false);
  }, [isOnline]);

  useEffect(() => {
    loadWeather(activeLocation.lat, activeLocation.lon, activeLocation.name);
  }, [activeLocation.lat, activeLocation.lon, activeLocation.name, loadWeather]);

  const handleUseGeolocation = () => {
    if (!navigator.geolocation) {
      setErrorMsg('Geolocation is not supported by your browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCustomCoords({
          lat: Number(pos.coords.latitude.toFixed(4)),
          lon: Number(pos.coords.longitude.toFixed(4)),
          name: 'My Current Farm Location',
        });
      },
      () => {
        setErrorMsg('Location permission denied. Please choose your state from the list.');
      },
      { timeout: 8000 }
    );
  };

  const chartData =
    weather?.daily.map((d) => ({
      day: d.date.slice(5),
      maxC: Math.round(d.tempMaxC),
      minC: Math.round(d.tempMinC),
      rainPct: d.rainProbability,
    })) || [];

  return (
    <DashboardLayout
      title="Weather & Climate Advisory"
      subtitle="Live meteorological forecast paired with planting, irrigation, and spraying guidance"
    >
      <div className="space-y-6">
        {/* Location Controls */}
        <div className="bg-white border border-stone-200 rounded-xl p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#14532D]" />
              <select
                aria-label="Select state or agricultural hub"
                value={customCoords ? 'custom' : String(selectedIdx)}
                onChange={(e) => {
                  if (e.target.value === 'custom') return;
                  setCustomCoords(null);
                  setSelectedIdx(Number(e.target.value));
                }}
                className="rounded-lg border border-stone-300 px-3 py-2 text-sm bg-white"
              >
                {NIGERIA_LOCATIONS.map((loc, idx) => (
                  <option key={loc.state} value={idx}>
                    {loc.city}, {loc.state} ({loc.region})
                  </option>
                ))}
                {customCoords && <option value="custom">{customCoords.name}</option>}
              </select>
            </div>

            <button
              type="button"
              onClick={handleUseGeolocation}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-stone-300 bg-white text-xs font-semibold text-[#111C15] hover:bg-stone-50 cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5 text-[#14532D]" />
              Use My GPS Location
            </button>
          </div>

          <button
            type="button"
            onClick={() => loadWeather(activeLocation.lat, activeLocation.lon, activeLocation.name)}
            disabled={!isOnline || loading}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#14532D] text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh Forecast
          </button>
        </div>

        {errorMsg && (
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {weather && (
          <>
            {/* Timestamp & Provider Transparency */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500">
              <span>
                Source: <strong className="text-[#111C15]">{weather.provider}</strong>
                {usingCache ? ' (Offline Cached Copy)' : ' (Live)'} · OpenWeatherMap Key:{' '}
                {weather.openWeatherConfigured ? 'Configured' : 'Not configured (using Open-Meteo)'}
              </span>
              <span className="font-mono tabular-nums">
                Last updated: {new Date(weather.fetchedAt).toLocaleString()}
              </span>
            </div>

            {/* Current Conditions Grid */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-5 rounded-xl bg-white border border-stone-200">
                <div className="flex items-center justify-between text-stone-500 text-xs">
                  <span>Temperature</span>
                  <CloudSun className="w-4 h-4 text-[#14532D]" />
                </div>
                <p className="mt-2 font-display text-3xl font-bold text-[#111C15] tabular-nums">
                  {Math.round(weather.current.temperatureC)}°C
                </p>
                <p className="mt-1 text-xs text-stone-600">{weather.current.condition}</p>
              </div>

              <div className="p-5 rounded-xl bg-white border border-stone-200">
                <div className="flex items-center justify-between text-stone-500 text-xs">
                  <span>Rain Probability</span>
                  <CloudRain className="w-4 h-4 text-[#14532D]" />
                </div>
                <p className="mt-2 font-display text-3xl font-bold text-[#111C15] tabular-nums">
                  {weather.current.rainProbability}%
                </p>
                <p className="mt-1 text-xs text-stone-600 tabular-nums">
                  Current precip: {weather.current.precipitationMm} mm
                </p>
              </div>

              <div className="p-5 rounded-xl bg-white border border-stone-200">
                <div className="flex items-center justify-between text-stone-500 text-xs">
                  <span>Relative Humidity</span>
                  <Droplets className="w-4 h-4 text-[#14532D]" />
                </div>
                <p className="mt-2 font-display text-3xl font-bold text-[#111C15] tabular-nums">
                  {weather.current.humidity}%
                </p>
                <p className="mt-1 text-xs text-stone-600">
                  {weather.current.humidity >= 80 ? 'Elevated fungal moisture' : 'Moderate canopy moisture'}
                </p>
              </div>

              <div className="p-5 rounded-xl bg-white border border-stone-200">
                <div className="flex items-center justify-between text-stone-500 text-xs">
                  <span>Wind Speed</span>
                  <Wind className="w-4 h-4 text-[#14532D]" />
                </div>
                <p className="mt-2 font-display text-3xl font-bold text-[#111C15] tabular-nums">
                  {Math.round(weather.current.windSpeedKmh)} km/h
                </p>
                <p className="mt-1 text-xs text-stone-600">
                  {weather.current.windSpeedKmh > 15 ? 'High drift risk for spraying' : 'Low spray drift'}
                </p>
              </div>
            </div>

            {/* 7-Day Forecast Chart + List */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 bg-white border border-stone-200 rounded-xl p-6">
                <h2 className="font-display text-base font-bold text-[#111C15] mb-1">
                  7-Day Temperature &amp; Rain Probability
                </h2>
                <p className="text-xs text-stone-500 mb-4">{weather.locationName}</p>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" />
                      <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#57534E' }} />
                      <YAxis tick={{ fontSize: 11, fill: '#57534E' }} />
                      <Tooltip />
                      <Area
                        type="monotone"
                        dataKey="maxC"
                        name="Max Temp (°C)"
                        stroke="#14532D"
                        fill="#14532D"
                        fillOpacity={0.12}
                      />
                      <Area
                        type="monotone"
                        dataKey="rainPct"
                        name="Rain Prob (%)"
                        stroke="#0284C7"
                        fill="#0284C7"
                        fillOpacity={0.12}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="lg:col-span-5 bg-white border border-stone-200 rounded-xl p-6">
                <h2 className="font-display text-base font-bold text-[#111C15] mb-4">7-Day Daily Breakdown</h2>
                <div className="divide-y divide-stone-100">
                  {weather.daily.map((d) => (
                    <div key={d.date} className="py-2.5 flex items-center justify-between text-xs">
                      <div>
                        <p className="font-semibold text-[#111C15] font-mono tabular-nums">{d.date}</p>
                        <p className="text-stone-500">{d.condition}</p>
                      </div>
                      <div className="text-right font-mono tabular-nums">
                        <p className="font-semibold text-[#111C15]">
                          {Math.round(d.tempMinC)}°–{Math.round(d.tempMaxC)}°C
                        </p>
                        <p className="text-stone-500">Rain: {d.rainProbability}%</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Agronomy Advisories */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="p-6 rounded-xl bg-white border border-stone-200">
                <h3 className="font-display text-base font-bold text-[#111C15] mb-2">Planting Considerations</h3>
                <ul className="space-y-2 text-sm text-stone-700 leading-relaxed">
                  {weather.advisories.plantingConsiderations.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="p-6 rounded-xl bg-white border border-stone-200">
                <h3 className="font-display text-base font-bold text-[#111C15] mb-2">Irrigation Guidance</h3>
                <ul className="space-y-2 text-sm text-stone-700 leading-relaxed">
                  {weather.advisories.irrigationGuidance.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="p-6 rounded-xl bg-white border border-stone-200">
                <h3 className="font-display text-base font-bold text-[#111C15] mb-2">
                  General Spraying Weather
                </h3>
                <ul className="space-y-2 text-sm text-stone-700 leading-relaxed">
                  {weather.advisories.sprayingGuidance.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
};
