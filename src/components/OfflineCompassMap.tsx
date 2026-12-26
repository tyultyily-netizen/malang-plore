import { Compass, Download, Navigation, Trash2 } from 'lucide-react';
import { bearingDegrees, cardinalDirection, DEFAULT_CENTER, haversineKm } from '../lib/geo';
import { Translations } from '../i18n/translations';
import { LatLngLiteral, RouteStop, SavedGem } from '../types';

interface OfflineCompassMapProps {
  gems: SavedGem[];
  routeStops: RouteStop[];
  userLocation: LatLngLiteral | null;
  syncedAt: string | null;
  onSyncNow: () => void;
  onStartGps: () => void;
  gpsActive: boolean;
  onRemoveGem: (id: string) => void;
  t: Translations;
}

// Bounding box covering Malang City, Batu, Dau, and Tumpang / Bromo foothills
const BOUNDS = {
  minLat: -8.12,
  maxLat: -7.76,
  minLng: 112.43,
  maxLng: 112.90,
};

function project(coord: LatLngLiteral, width: number, height: number) {
  const x = ((coord.lng - BOUNDS.minLng) / (BOUNDS.maxLng - BOUNDS.minLng)) * width;
  const y = ((BOUNDS.maxLat - coord.lat) / (BOUNDS.maxLat - BOUNDS.minLat)) * height;
  return {
    x: Math.max(24, Math.min(width - 24, x)),
    y: Math.max(24, Math.min(height - 24, y)),
  };
}

const REFERENCE_PEAKS = [
  { label: 'Batu', lat: -7.8671, lng: 112.5239 },
  { label: 'Malang', lat: -7.9778, lng: 112.6341 },
  { label: 'Lowokwaru', lat: -7.9467, lng: 112.6157 },
  { label: 'Tumpang', lat: -8.0079, lng: 112.7654 },
  { label: 'Mt. Arjuno dir.', lat: -7.78, lng: 112.59 },
  { label: 'Mt. Bromo dir.', lat: -7.942, lng: 112.87 },
];

export function OfflineCompassMap({
  gems,
  routeStops,
  userLocation,
  syncedAt,
  onSyncNow,
  onStartGps,
  gpsActive,
  onRemoveGem,
  t,
}: OfflineCompassMapProps) {
  const W = 760;
  const H = 440;
  const refOrigin = userLocation || DEFAULT_CENTER;

  const routePathPoints = routeStops
    .map((s) => {
      const p = project(s.location, W, H);
      return `${p.x},${p.y}`;
    })
    .join(' ');

  return (
    <div className="rounded-xl border border-[#E2E6E4] bg-white overflow-hidden">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[#E2E6E4] p-5">
        <div>
          <h3 className="font-display text-lg font-semibold text-[#14211E] flex items-center gap-2">
            <Compass className="h-5 w-5 text-[#0D6E52]" aria-hidden="true" />
            {t.offlineMapTitle}
          </h3>
          <p className="mt-1 text-sm text-[#566561] max-w-2xl">
            {t.offlineMapSubtitle}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onStartGps}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E6E4] bg-white px-3 py-2 text-xs font-medium text-[#14211E] hover:bg-[#F7F8F7] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Navigation className="h-3.5 w-3.5 text-[#0D6E52]" aria-hidden="true" />
            {gpsActive ? t.gpsStop : t.gpsTrack}
          </button>
          <button
            type="button"
            onClick={onSyncNow}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0D6E52] px-3 py-2 text-xs font-medium text-white hover:bg-[#095640] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            {t.offlineCacheNow}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Offline SVG Coordinate Map */}
        <div className="lg:col-span-8 bg-[#EFF3F1] p-4 relative flex flex-col justify-center">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="w-full h-auto rounded-lg border border-[#D8DFDC] bg-[#F7F9F8]"
            role="img"
            aria-label={t.offlineMapTitle}
          >
            {/* Topographic coordinate graticule */}
            {[0.2, 0.4, 0.6, 0.8].map((frac) => (
              <g key={`grid-${frac}`}>
                <line
                  x1={W * frac}
                  y1={0}
                  x2={W * frac}
                  y2={H}
                  stroke="#E2E8E5"
                  strokeDasharray="4 6"
                  strokeWidth="1"
                />
                <line
                  x1={0}
                  y1={H * frac}
                  x2={W}
                  y2={H * frac}
                  stroke="#E2E8E5"
                  strokeDasharray="4 6"
                  strokeWidth="1"
                />
              </g>
            ))}

            {/* Subtle elevation ring hints */}
            <circle cx={project({ lat: -7.84, lng: 112.52 }, W, H).x} cy={project({ lat: -7.84, lng: 112.52 }, W, H).y} r={90} fill="none" stroke="#CFE0D9" strokeWidth="1" />
            <circle cx={project({ lat: -7.84, lng: 112.52 }, W, H).x} cy={project({ lat: -7.84, lng: 112.52 }, W, H).y} r={140} fill="none" stroke="#DCE7E2" strokeWidth="1" />
            <circle cx={project({ lat: -7.95, lng: 112.87 }, W, H).x} cy={project({ lat: -7.95, lng: 112.87 }, W, H).y} r={85} fill="none" stroke="#CFE0D9" strokeWidth="1" />

            {/* Route polyline */}
            {routeStops.length >= 2 && (
              <polyline
                points={routePathPoints}
                fill="none"
                stroke="#0D6E52"
                strokeWidth="2.5"
                strokeDasharray="6 4"
                strokeLinejoin="round"
              />
            )}

            {/* District reference labels */}
            {REFERENCE_PEAKS.map((ref) => {
              const p = project(ref, W, H);
              return (
                <g key={ref.label}>
                  <circle cx={p.x} cy={p.y} r={3} fill="#9AA7A2" />
                  <text
                    x={p.x + 7}
                    y={p.y + 4}
                    fontSize="11"
                    fill="#566561"
                    fontFamily="Plus Jakarta Sans, sans-serif"
                  >
                    {ref.label}
                  </text>
                </g>
              );
            })}

            {/* Saved Gems & Pins */}
            {gems.map((gem, idx) => {
              const p = project({ lat: gem.lat, lng: gem.lng }, W, H);
              const fill = gem.isHiddenGem ? '#B47B2B' : '#0D6E52';
              return (
                <g key={gem.id}>
                  <circle cx={p.x} cy={p.y} r={9} fill={fill} stroke="#FFFFFF" strokeWidth="2.5" />
                  <text
                    x={p.x}
                    y={p.y + 3.5}
                    textAnchor="middle"
                    fontSize="9"
                    fontWeight="700"
                    fill="#FFFFFF"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {idx + 1}
                  </text>
                  <text
                    x={p.x}
                    y={p.y - 13}
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="600"
                    fill="#14211E"
                    fontFamily="Plus Jakarta Sans, sans-serif"
                  >
                    {gem.title.length > 22 ? `${gem.title.slice(0, 20)}…` : gem.title}
                  </text>
                </g>
              );
            })}

            {/* Live GPS position marker */}
            {userLocation && (
              (() => {
                const u = project(userLocation, W, H);
                return (
                  <g>
                    <circle cx={u.x} cy={u.y} r={14} fill="#0D6E52" fillOpacity="0.18" />
                    <circle cx={u.x} cy={u.y} r={6} fill="#0D6E52" stroke="#FFFFFF" strokeWidth="2" />
                  </g>
                );
              })()
            )}

            {/* North arrow */}
            <g transform={`translate(${W - 42}, 36)`}>
              <circle cx="0" cy="0" r="18" fill="#FFFFFF" stroke="#D8DFDC" />
              <path d="M0 -11 L5 4 L0 1 L-5 4 Z" fill="#0D6E52" />
              <text x="0" y="13" textAnchor="middle" fontSize="8" fontWeight="700" fill="#14211E">N</text>
            </g>
          </svg>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#566561]">
            <span>{t.offlineModeNote}</span>
            {syncedAt && (
              <span className="font-mono tabular-nums">
                {t.offlineCachedAt}: {new Date(syncedAt).toLocaleString()}
              </span>
            )}
          </div>
        </div>

        {/* Waypoint Bearing List */}
        <div className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-[#E2E6E4] p-5 flex flex-col">
          <div className="text-xs font-medium text-[#566561] mb-3">
            {gems.length} waypoints · {userLocation ? 'GPS active' : 'Origin: Malang Center'}
          </div>
          {gems.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-8 text-sm text-[#566561]">
              <p>{t.noSavedGems}</p>
              <p className="mt-1 text-xs">{t.noSavedGemsHint}</p>
            </div>
          ) : (
            <ul className="divide-y divide-[#EEF1EF] overflow-y-auto max-h-[340px] atlas-scroll">
              {gems.map((gem, idx) => {
                const dist = haversineKm(refOrigin, { lat: gem.lat, lng: gem.lng });
                const brg = bearingDegrees(refOrigin, { lat: gem.lat, lng: gem.lng });
                return (
                  <li key={gem.id} className="py-3 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#14211E] truncate">
                        <span className="font-mono tabular-nums text-[#0D6E52] mr-1.5">
                          {idx + 1}.
                        </span>
                        {gem.title}
                      </div>
                      <div className="mt-0.5 text-xs text-[#566561] font-mono tabular-nums">
                        {dist.toFixed(1)} km · {Math.round(brg)}° {cardinalDirection(brg)}
                      </div>
                      {gem.note && (
                        <p className="mt-1 text-xs text-[#566561] line-clamp-2">{gem.note}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveGem(gem.id)}
                      aria-label={`${t.delete} ${gem.title}`}
                      className="p-1.5 text-[#566561] hover:text-red-700 transition-colors cursor-pointer shrink-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
