import React from 'react';
import type { OutbreakRecord } from '../types';

export type OutbreakMapProviderKind = 'offline-vector' | 'mapbox';

export interface OutbreakMapProps {
  records: OutbreakRecord[];
  selectedId: string | null;
  onSelect: (record: OutbreakRecord) => void;
  provider?: OutbreakMapProviderKind;
  mapboxConfigured?: boolean;
}

// Nigeria + immediate West Africa bounding box projection:
// Longitude: 2.4°E to 14.8°E -> X: 40..560
// Latitude: 4.1°N to 14.0°N -> Y: 370..35
function projectCoords(lat: number, lng: number): { x: number; y: number } {
  const minLng = 2.4;
  const maxLng = 14.8;
  const minLat = 4.1;
  const maxLat = 14.0;
  const clampedLng = Math.max(minLng, Math.min(maxLng, lng));
  const clampedLat = Math.max(minLat, Math.min(maxLat, lat));
  const x = 40 + ((clampedLng - minLng) / (maxLng - minLng)) * 520;
  const y = 370 - ((clampedLat - minLat) / (maxLat - minLat)) * 335;
  return { x, y };
}

function severityColor(sev: OutbreakRecord['severity']): string {
  switch (sev) {
    case 'Critical':
      return '#B91C1C';
    case 'High':
      return '#D97706';
    case 'Moderate':
      return '#0F766E';
    default:
      return '#15803D';
  }
}

/**
 * Modular Outbreak Map View:
 * Currently renders the offline-resilient SVG geo-projection of Nigeria & West Africa.
 * Accepts a provider prop so Mapbox GL vector tiles can be mounted via a single provider adapter later.
 */
export const NigeriaOutbreakMap: React.FC<OutbreakMapProps> = ({
  records,
  selectedId,
  onSelect,
  provider = 'offline-vector',
  mapboxConfigured = false,
}) => {
  const referenceCities = [
    { name: 'Lagos', lat: 6.52, lng: 3.38 },
    { name: 'Ibadan', lat: 7.38, lng: 3.95 },
    { name: 'Abuja', lat: 9.08, lng: 7.4 },
    { name: 'Kano', lat: 12.0, lng: 8.59 },
    { name: 'Enugu', lat: 6.46, lng: 7.55 },
    { name: 'Makurdi', lat: 7.73, lng: 8.54 },
    { name: 'Maiduguri', lat: 11.83, lng: 13.15 },
    { name: 'Port Harcourt', lat: 4.82, lng: 7.05 },
  ];

  return (
    <div className="relative w-full bg-[#F3F6F1] border border-stone-200 rounded-xl overflow-hidden">
      <div className="px-4 py-2 bg-white border-b border-stone-200 flex items-center justify-between text-xs text-stone-600">
        <span>
          Map Engine:{' '}
          <strong className="text-[#111C15]">
            {provider === 'mapbox' && mapboxConfigured
              ? 'Mapbox Vector Provider'
              : 'Offline-Resilient Geo-Vector Canvas'}
          </strong>
        </span>
        <span className="font-mono text-[11px] text-stone-500">
          {mapboxConfigured ? 'Mapbox Token Ready' : 'Mapbox Optional · Not Configured'}
        </span>
      </div>

      <div className="relative">
        <svg
          viewBox="0 0 600 410"
          className="w-full h-auto block"
          role="img"
          aria-label="Interactive regional crop disease monitoring map of Nigeria"
        >
          {/* Subtle graticule grid */}
          {[80, 160, 240, 320].map((y) => (
            <line key={`h-${y}`} x1="20" y1={y} x2="580" y2={y} stroke="#DCE4D7" strokeWidth="1" strokeDasharray="3 4" />
          ))}
          {[120, 220, 320, 420, 520].map((x) => (
            <line key={`v-${x}`} x1={x} y1="20" x2={x} y2="390" stroke="#DCE4D7" strokeWidth="1" strokeDasharray="3 4" />
          ))}

          {/* Geo-boundary silhouette of Nigeria */}
          <path
            d="M 55 288 L 48 212 L 85 112 L 155 58 L 285 45 L 435 55 L 548 64 L 558 145 L 512 205 L 445 258 L 368 295 L 335 358 L 245 378 L 195 352 L 118 320 L 65 305 Z"
            fill="#FFFFFF"
            stroke="#A7C4A0"
            strokeWidth="2"
          />

          {/* Ecological zone labels */}
          <text x="300" y="75" textAnchor="middle" className="fill-stone-400 text-[10px] font-medium">
            Sudan &amp; Sahel Savanna Zone
          </text>
          <text x="300" y="195" textAnchor="middle" className="fill-stone-400 text-[10px] font-medium">
            Middle Belt / Guinea Savanna
          </text>
          <text x="235" y="325" textAnchor="middle" className="fill-stone-400 text-[10px] font-medium">
            Humid Forest &amp; Niger Delta Zone
          </text>

          {/* Reference agricultural hubs */}
          {referenceCities.map((c) => {
            const { x, y } = projectCoords(c.lat, c.lng);
            return (
              <g key={c.name}>
                <circle cx={x} cy={y} r="2.5" fill="#78716C" />
                <text x={x + 6} y={y + 3} className="fill-stone-500 text-[10px]">
                  {c.name}
                </text>
              </g>
            );
          })}

          {/* Verified regional outbreak markers */}
          {records.map((rec) => {
            const { x, y } = projectCoords(rec.lat, rec.lng);
            const isSelected = rec.id === selectedId;
            const color = severityColor(rec.severity);
            const radius = Math.max(8, Math.min(20, 6 + Math.sqrt(rec.reportCount) * 2));

            return (
              <g
                key={rec.id}
                onClick={() => onSelect(rec)}
                className="cursor-pointer"
                role="button"
                tabIndex={0}
                aria-label={`${rec.crop} ${rec.condition} in ${rec.state}`}
              >
                <circle cx={x} cy={y} r={radius + 6} fill={color} fillOpacity={isSelected ? 0.25 : 0.12} />
                <circle
                  cx={x}
                  cy={y}
                  r={radius}
                  fill={color}
                  stroke={isSelected ? '#111C15' : '#FFFFFF'}
                  strokeWidth={isSelected ? 2.5 : 1.5}
                />
                <text
                  x={x}
                  y={y + 3.5}
                  textAnchor="middle"
                  className="fill-white text-[10px] font-mono font-semibold pointer-events-none"
                >
                  {rec.reportCount}
                </text>
              </g>
            );
          })}
        </svg>

        {records.length === 0 && (
          <div className="px-4 py-2 bg-stone-50 border-t border-stone-200 text-center text-xs text-stone-600">
            0 verified regional outbreak markers published yet. Real extension-verified alerts will plot here automatically.
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="px-4 py-2.5 bg-white border-t border-stone-200 flex flex-wrap items-center justify-between gap-3 text-xs text-stone-600">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#15803D]" /> Low
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#0F766E]" /> Moderate
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#D97706]" /> High
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#B91C1C]" /> Critical
          </span>
        </div>
        <span className="text-stone-500">State-level aggregated reporting (farm GPS protected)</span>
      </div>
    </div>
  );
};
