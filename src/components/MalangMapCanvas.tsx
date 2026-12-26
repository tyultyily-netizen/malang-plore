import { useEffect, useRef, useState } from 'react';
import {
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  Crosshair,
  Hand,
  MapPin,
  MousePointerClick,
  Navigation,
  Plus,
  Route,
  Trash2,
  X,
} from 'lucide-react';
import { DEFAULT_CENTER, MALANG_AREAS } from '../lib/geo';
import { Translations } from '../i18n/translations';
import {
  CategoryKey,
  LatLngLiteral,
  PlaceItem,
  RouteMode,
  RouteStop,
  SavedGem,
} from '../types';

function checkQuotaError(err: unknown): void {
  const msg = err instanceof Error ? err.message : String(err);
  if (
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('OVER_QUERY_LIMIT') ||
    msg.includes('QuotaExceeded') ||
    msg.includes('429')
  ) {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  }
}

function categoryQueryLabel(category: CategoryKey, userQuery: string, areaSuffix: string): string {
  const trimmed = userQuery.trim();
  if (trimmed) {
    return `${trimmed} in ${areaSuffix}`;
  }
  switch (category) {
    case 'cafe':
      return `specialty coffee shop cafe in ${areaSuffix}`;
    case 'hotel':
      return `boutique hotel villa resort in ${areaSuffix}`;
    case 'attraction':
      return `tourist attraction waterfall heritage in ${areaSuffix}`;
    case 'umkm':
      return `batik craft souvenir local artisan bakso shop in ${areaSuffix}`;
    default:
      return `best cafe tourist attraction local shop in ${areaSuffix}`;
  }
}

function inferCategory(types: string[] | undefined, fallback: CategoryKey): Exclude<CategoryKey, 'all'> {
  if (fallback !== 'all') return fallback;
  const list = types || [];
  if (list.some((t) => ['cafe', 'coffee_shop', 'bakery'].includes(t))) return 'cafe';
  if (list.some((t) => ['hotel', 'lodging', 'resort_hotel', 'guest_house', 'bed_and_breakfast'].includes(t))) return 'hotel';
  if (list.some((t) => ['tourist_attraction', 'park', 'museum', 'national_park', 'historical_landmark'].includes(t))) return 'attraction';
  return 'umkm';
}

interface SearchControllerProps {
  category: CategoryKey;
  areaId: string;
  searchQuery: string;
  searchTick: number;
  language: string;
  onResults: (places: PlaceItem[], loading: boolean, error: string | null) => void;
}

function PlacesSearchController({
  category,
  areaId,
  searchQuery,
  searchTick,
  language,
  onResults,
}: SearchControllerProps) {
  const map = useMap();
  const placesLib = useMapsLibrary('places');
  const lastFetchedKeyRef = useRef<string | null>(null);
  const inFlightRef = useRef<{ key: string; promise: Promise<void> } | null>(null);
  const onResultsRef = useRef(onResults);

  useEffect(() => {
    onResultsRef.current = onResults;
  });

  useEffect(() => {
    if (!placesLib || !map) return;

    const area = MALANG_AREAS.find((a) => a.id === areaId) || MALANG_AREAS[0];
    const requestKey = `${category}|${area.id}|${searchQuery.trim()}|${searchTick}|${language}`;

    if (lastFetchedKeyRef.current === requestKey) {
      return;
    }

    let cancelled = false;
    const textQuery = categoryQueryLabel(category, searchQuery, area.searchSuffix);

    if (inFlightRef.current?.key === requestKey) {
      return;
    }

    onResultsRef.current([], true, null);

    const run = async () => {
      try {
        const request: google.maps.places.SearchByTextRequest = {
          textQuery,
          fields: [
            'id',
            'displayName',
            'formattedAddress',
            'location',
            'rating',
            'userRatingCount',
            'priceLevel',
            'regularOpeningHours',
            'types',
            'photos',
            'googleMapsURI',
            'websiteURI',
            'editorialSummary',
          ],
          locationBias: {
            center: area.center,
            radius: area.radiusMeters,
          },
          maxResultCount: 14,
          language,
          region: 'ID',
        };

        const { places } = await placesLib.Place.searchByText(request);
        if (cancelled) return;
        lastFetchedKeyRef.current = requestKey;

        const mapped: PlaceItem[] = (places || [])
          .filter((p) => p.location && p.id)
          .map((p) => {
            const loc = p.location!;
            const lat = typeof loc.lat === 'function' ? loc.lat() : Number(loc.lat);
            const lng = typeof loc.lng === 'function' ? loc.lng() : Number(loc.lng);
            let photoUrl: string | null = null;
            try {
              const firstPhoto = p.photos?.[0];
              if (firstPhoto && typeof firstPhoto.getURI === 'function') {
                photoUrl = firstPhoto.getURI({ maxWidth: 640 });
              }
            } catch {
              photoUrl = null;
            }
            let openNow: boolean | null = null;
            try {
              if (typeof p.isOpen === 'function') {
                const res = p.isOpen();
                openNow = typeof res === 'boolean' ? res : null;
              }
            } catch {
              openNow = null;
            }

            return {
              id: p.id!,
              name: p.displayName || 'Unnamed place',
              address: p.formattedAddress || area.label,
              category: inferCategory(p.types, category),
              location: { lat, lng },
              rating: typeof p.rating === 'number' ? p.rating : undefined,
              userRatingCount:
                typeof p.userRatingCount === 'number' ? p.userRatingCount : undefined,
              priceLevel: p.priceLevel ? String(p.priceLevel) : null,
              openNow,
              photoUrl,
              googleMapsUri: p.googleMapsURI || null,
              websiteUri: p.websiteURI || null,
              editorialSummary: p.editorialSummary || null,
              areaLabel: area.label,
            };
          });

        map.panTo(area.center);
        if (area.id === 'malang-city') {
          map.setZoom(12);
        } else if (area.id === 'tumpang' || area.id === 'batu') {
          map.setZoom(12);
        } else {
          map.setZoom(13);
        }

        onResultsRef.current(mapped, false, null);
      } catch (err) {
        if (cancelled) return;
        lastFetchedKeyRef.current = requestKey;
        checkQuotaError(err);
        console.error('Places searchByText error:', err);
        onResultsRef.current(
          [],
          false,
          err instanceof Error ? err.message : 'Unable to fetch places.'
        );
      } finally {
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
      }
    };

    const promise = run();
    inFlightRef.current = { key: requestKey, promise };

    return () => {
      cancelled = true;
    };
  }, [placesLib, map, category, areaId, searchQuery, searchTick, language]);

  return null;
}

interface RouteOverlayProps {
  routeStops: RouteStop[];
  travelMode: RouteMode;
  onSummary: (summary: { distanceKm: number; durationMin: number } | null, loading: boolean, error: string | null) => void;
}

function serializeStop(loc: LatLngLiteral): string {
  return `${loc.lat.toFixed(5)},${loc.lng.toFixed(5)}`;
}

function RouteOverlay({ routeStops, travelMode, onSummary }: RouteOverlayProps) {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');
  const polylinesRef = useRef<google.maps.Polyline[]>([]);
  const lastFetchedKeyRef = useRef<string | null>(null);
  const inFlightRef = useRef<{ key: string; promise: ReturnType<typeof google.maps.routes.Route.computeRoutes> } | null>(null);
  const stopsRef = useRef(routeStops);
  const onSummaryRef = useRef(onSummary);

  useEffect(() => {
    stopsRef.current = routeStops;
    onSummaryRef.current = onSummary;
  });

  const stopsKey = routeStops.map((s) => serializeStop(s.location)).join('|');

  useEffect(() => {
    if (!routesLib || !map || routeStops.length < 2) {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      lastFetchedKeyRef.current = null;
      inFlightRef.current = null;
      onSummaryRef.current(null, false, null);
      return;
    }

    const requestKey = `${stopsKey}:${travelMode}`;
    if (lastFetchedKeyRef.current === requestKey) {
      polylinesRef.current.forEach((p) => {
        if (p.getMap() !== map) p.setMap(map);
      });
      return;
    }

    let cancelled = false;
    let activePromise: ReturnType<typeof google.maps.routes.Route.computeRoutes>;

    if (inFlightRef.current?.key === requestKey) {
      activePromise = inFlightRef.current.promise;
    } else {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      const currentStops = stopsRef.current;
      const origin = currentStops[0].location;
      const destination = currentStops[currentStops.length - 1].location;
      const intermediates = currentStops.slice(1, -1).map((s) => ({
        location: s.location,
      }));

      // Fallback travel mode mapping for JS Routes SDK safety
      const sdkMode = (
        travelMode === 'WALKING' ? 'WALKING' : 'DRIVING'
      ) as google.maps.TravelModeString;

      const request: google.maps.routes.ComputeRoutesRequest = {
        origin,
        destination,
        ...(intermediates.length > 0 ? { intermediates } : {}),
        travelMode: sdkMode,
        fields: ['path', 'distanceMeters', 'durationMillis', 'viewport'],
      };

      activePromise = routesLib.Route.computeRoutes(request);
      inFlightRef.current = { key: requestKey, promise: activePromise };
    }

    onSummaryRef.current(null, true, null);

    activePromise
      .then(({ routes }) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) inFlightRef.current = null;
        lastFetchedKeyRef.current = requestKey;

        if (!routes || routes.length === 0) {
          onSummaryRef.current(null, false, 'No route found between selected stops.');
          return;
        }

        const primary = routes[0];
        const lines = primary.createPolylines();
        lines.forEach((poly: google.maps.Polyline) => {
          poly.setOptions({
            strokeColor: '#0D6E52',
            strokeWeight: 5,
            strokeOpacity: 0.9,
          });
          poly.setMap(map);
        });
        polylinesRef.current = lines;

        if (primary.viewport) {
          map.fitBounds(primary.viewport, 48);
        }

        onSummaryRef.current(
          {
            distanceKm: (primary.distanceMeters ?? 0) / 1000,
            durationMin: (primary.durationMillis ?? 0) / 60000,
          },
          false,
          null
        );
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) inFlightRef.current = null;
        lastFetchedKeyRef.current = requestKey;
        checkQuotaError(err);
        console.error('Route computeRoutes error:', err);
        onSummaryRef.current(
          null,
          false,
          err instanceof Error ? err.message : 'Unable to compute route.'
        );
      });

    return () => {
      cancelled = true;
    };
  }, [routesLib, map, stopsKey, travelMode, routeStops.length]);

  useEffect(() => {
    return () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, []);

  return null;
}

interface PlaceMarkerProps {
  place: PlaceItem;
  isSelected: boolean;
  onSelect: (place: PlaceItem) => void;
  onInspect: (place: PlaceItem) => void;
  onAddToRoute: (place: PlaceItem) => void;
  t: Translations;
}

function PlaceMarker({ place, isSelected, onSelect, onInspect, onAddToRoute, t }: PlaceMarkerProps) {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const colorMap: Record<Exclude<CategoryKey, 'all'>, string> = {
    cafe: '#0D6E52',
    hotel: '#1D4E89',
    attraction: '#2E7D32',
    umkm: '#B47B2B',
  };
  const pinColor = colorMap[place.category] || '#0D6E52';

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={place.location}
        title={place.name}
        onClick={() => onSelect(place)}
      >
        <Pin
          background={isSelected ? '#14211E' : pinColor}
          borderColor="#FFFFFF"
          glyphColor="#FFFFFF"
          scale={isSelected ? 1.2 : 0.95}
        />
      </AdvancedMarker>
      {isSelected && marker && (
        <InfoWindow
          anchor={marker}
          maxWidth={260}
          onCloseClick={() => onSelect(null as unknown as PlaceItem)}
        >
          <div className="p-1 text-[#14211E] font-sans">
            <div className="text-[11px] text-[#566561] capitalize">
              {place.category} · {place.areaLabel}
            </div>
            <div className="mt-0.5 text-sm font-semibold leading-snug">
              {place.name}
            </div>
            {place.rating !== undefined && (
              <div className="mt-1 text-xs tabular-nums text-[#B47B2B] font-medium">
                {place.rating.toFixed(1)} ★{' '}
                {place.userRatingCount ? `(${place.userRatingCount})` : ''}
              </div>
            )}
            <div className="mt-2.5 flex items-center gap-2">
              <button
                type="button"
                onClick={() => onInspect(place)}
                className="rounded bg-[#0D6E52] px-2.5 py-1 text-xs font-medium text-white hover:bg-[#095640] cursor-pointer"
              >
                {t.viewDetails}
              </button>
              <button
                type="button"
                onClick={() => onAddToRoute(place)}
                className="rounded border border-[#D4DBD7] bg-white px-2.5 py-1 text-xs font-medium text-[#14211E] hover:bg-[#F7F8F7] cursor-pointer"
              >
                {t.addToRoute}
              </button>
            </div>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

interface GemMarkerProps {
  gem: SavedGem;
  onAddToRoute: (stop: RouteStop) => void;
  t: Translations;
}

function GemMarker({ gem, onAddToRoute, t }: GemMarkerProps) {
  const [open, setOpen] = useState(false);
  const [markerRef, marker] = useAdvancedMarkerRef();

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={{ lat: gem.lat, lng: gem.lng }}
        title={gem.title}
        onClick={() => setOpen(true)}
      >
        <Pin
          background={gem.isHiddenGem ? '#B47B2B' : '#0D6E52'}
          borderColor="#FFFFFF"
          glyphColor="#FFFFFF"
          scale={1.05}
        />
      </AdvancedMarker>
      {open && marker && (
        <InfoWindow anchor={marker} maxWidth={240} onCloseClick={() => setOpen(false)}>
          <div className="p-1 font-sans text-[#14211E]">
            <div className="text-[11px] font-medium text-[#B47B2B]">
              {gem.isHiddenGem ? 'Hidden gem' : 'Saved pin'} · {gem.area}
            </div>
            <div className="mt-0.5 text-sm font-semibold">{gem.title}</div>
            {gem.note && (
              <p className="mt-1 text-xs text-[#566561] leading-relaxed">{gem.note}</p>
            )}
            <button
              type="button"
              onClick={() => {
                onAddToRoute({
                  id: `gem-${gem.id}`,
                  name: gem.title,
                  location: { lat: gem.lat, lng: gem.lng },
                  category: gem.category,
                  placeId: gem.placeId,
                });
                setOpen(false);
              }}
              className="mt-2 rounded bg-[#0D6E52] px-2.5 py-1 text-xs font-medium text-white hover:bg-[#095640] cursor-pointer"
            >
              {t.addToRoute}
            </button>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

interface MalangMapCanvasProps {
  places: PlaceItem[];
  savedGems: SavedGem[];
  selectedPlace: PlaceItem | null;
  category: CategoryKey;
  areaId: string;
  searchQuery: string;
  searchTick: number;
  language: string;
  routeStops: RouteStop[];
  userLocation: LatLngLiteral | null;
  gpsAccuracy: number | null;
  gpsActive: boolean;
  gpsError: string | null;
  onPlacesLoaded: (places: PlaceItem[], loading: boolean, error: string | null) => void;
  onSelectPlace: (place: PlaceItem | null) => void;
  onInspectPlace: (place: PlaceItem) => void;
  onDropPin: (coord: LatLngLiteral) => void;
  onAddPlaceToRoute: (place: PlaceItem) => void;
  onAddStopToRoute: (stop: RouteStop) => void;
  onRemoveRouteStop: (id: string) => void;
  onClearRoute: () => void;
  onToggleGps: () => void;
  onUseGpsOrigin: () => void;
  t: Translations;
}

export function MalangMapCanvas({
  places,
  savedGems,
  selectedPlace,
  category,
  areaId,
  searchQuery,
  searchTick,
  language,
  routeStops,
  userLocation,
  gpsAccuracy,
  gpsActive,
  gpsError,
  onPlacesLoaded,
  onSelectPlace,
  onInspectPlace,
  onDropPin,
  onAddPlaceToRoute,
  onAddStopToRoute,
  onRemoveRouteStop,
  onClearRoute,
  onToggleGps,
  onUseGpsOrigin,
  t,
}: MalangMapCanvasProps) {
  const [dropMode, setDropMode] = useState(false);
  const [isMapInteractive, setIsMapInteractive] = useState(false);
  const [travelMode, setTravelMode] = useState<RouteMode>('DRIVING');
  const [routeSummary, setRouteSummary] = useState<{ distanceKm: number; durationMin: number } | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeError, setRouteError] = useState<string | null>(null);
  const mapWrapperRef = useRef<HTMLDivElement>(null);

  const exitMapInteraction = () => {
    setIsMapInteractive(false);
    setDropMode(false);
  };

  useEffect(() => {
    if (!isMapInteractive) return;

    const handleKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        setIsMapInteractive(false);
        setDropMode(false);
      }
    };

    const handleOutsidePointer = (ev: PointerEvent) => {
      const target = ev.target as Node | null;
      if (mapWrapperRef.current && target && !mapWrapperRef.current.contains(target)) {
        setIsMapInteractive(false);
        setDropMode(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('pointerdown', handleOutsidePointer);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('pointerdown', handleOutsidePointer);
    };
  }, [isMapInteractive]);

  return (
    <div ref={mapWrapperRef} className="space-y-4">
      {/* Compact Map Controls Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setDropMode((prev) => {
                const next = !prev;
                if (next) setIsMapInteractive(true);
                return next;
              });
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px] ${
              dropMode
                ? 'border-[#B47B2B] bg-[#B47B2B] text-white'
                : 'border-[#E2E6E4] bg-white text-[#14211E] hover:bg-[#F7F8F7]'
            }`}
          >
            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{dropMode ? t.dropPinActive : t.dropPinMode}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (!gpsActive) setIsMapInteractive(true);
              onToggleGps();
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px] ${
              gpsActive
                ? 'border-[#0D6E52] bg-[#0D6E52] text-white'
                : 'border-[#E2E6E4] bg-white text-[#14211E] hover:bg-[#F7F8F7]'
            }`}
          >
            <Crosshair className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{gpsActive ? t.gpsStop : t.gpsTrack}</span>
          </button>

          {userLocation && (
            <button
              type="button"
              onClick={() => {
                setIsMapInteractive(true);
                onUseGpsOrigin();
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E6E4] bg-white px-3 py-2 text-xs font-medium text-[#0D6E52] hover:bg-[#EEF4F1] transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.useMyLocation}</span>
            </button>
          )}

          {isMapInteractive && (
            <button
              type="button"
              onClick={exitMapInteraction}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#14211E] bg-[#14211E] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#233732] transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.mapExitInteraction}</span>
            </button>
          )}
        </div>

        <div className="text-xs text-[#566561]">
          {dropMode ? (
            <span className="font-medium text-[#8E5F1F]">{t.dropPinHint}</span>
          ) : isMapInteractive ? (
            <span className="hidden sm:inline font-medium text-[#0D6E52]">
              {t.mapInteractiveActive} · {t.mapExitHintDesktop}
            </span>
          ) : gpsError ? (
            <span className="text-red-700">{gpsError}</span>
          ) : userLocation && gpsAccuracy !== null ? (
            <span className="font-mono tabular-nums">
              {t.gpsAccuracy}: ±{Math.round(gpsAccuracy)}m
            </span>
          ) : (
            <span>
              {places.length} live · {savedGems.length} saved
            </span>
          )}
        </div>
      </div>

      {/* Map + Route Sidebar Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div
          className={`lg:col-span-8 relative rounded-xl overflow-hidden bg-[#E8ECEA] h-[460px] lg:h-[540px] border transition-colors ${
            isMapInteractive
              ? 'border-[#0D6E52] ring-2 ring-[#0D6E52]/20'
              : 'border-[#E2E6E4]'
          }`}
        >
          <GoogleMap
            mapId="DEMO_MAP_ID"
            defaultCenter={DEFAULT_CENTER}
            defaultZoom={12}
            gestureHandling={isMapInteractive ? 'greedy' : 'none'}
            clickableIcons={isMapInteractive}
            disableDoubleClickZoom={!isMapInteractive}
            keyboardShortcuts={isMapInteractive}
            zoomControl={isMapInteractive}
            fullscreenControl={false}
            streetViewControl={false}
            mapTypeControl={false}
            internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
            onClick={(ev) => {
              if (!isMapInteractive || !dropMode) return;
              const ll = ev.detail.latLng;
              if (ll) {
                onDropPin({ lat: ll.lat, lng: ll.lng });
                setDropMode(false);
              }
            }}
            style={{ width: '100%', height: '100%' }}
          >
            <PlacesSearchController
              category={category}
              areaId={areaId}
              searchQuery={searchQuery}
              searchTick={searchTick}
              language={language}
              onResults={onPlacesLoaded}
            />

            <RouteOverlay
              routeStops={routeStops}
              travelMode={travelMode}
              onSummary={(summary, loading, err) => {
                setRouteSummary(summary);
                setRouteLoading(loading);
                setRouteError(err);
              }}
            />

            {places.map((p) => (
              <PlaceMarker
                key={p.id}
                place={p}
                isSelected={selectedPlace?.id === p.id}
                onSelect={(pl) => {
                  if (!isMapInteractive) return;
                  onSelectPlace(pl || null);
                }}
                onInspect={onInspectPlace}
                onAddToRoute={onAddPlaceToRoute}
                t={t}
              />
            ))}

            {savedGems.map((gem) => (
              <GemMarker
                key={gem.id}
                gem={gem}
                onAddToRoute={onAddStopToRoute}
                t={t}
              />
            ))}

            {userLocation && (
              <AdvancedMarker position={userLocation} title="Your GPS location">
                <div className="relative flex items-center justify-center">
                  <span className="h-7 w-7 rounded-full bg-[#0D6E52]/20" />
                  <span className="absolute h-3.5 w-3.5 rounded-full bg-[#0D6E52] border-2 border-white shadow" />
                </div>
              </AdvancedMarker>
            )}
          </GoogleMap>

          {/* Default Scroll-Safe Interaction Lock Overlay (Desktop & Mobile) */}
          {!isMapInteractive && (
            <button
              type="button"
              onClick={() => setIsMapInteractive(true)}
              aria-label={t.mapClickToInteract}
              className="absolute inset-0 z-10 flex flex-col items-center justify-end pb-6 px-4 bg-[#14211E]/10 hover:bg-[#14211E]/15 transition-colors cursor-pointer touch-pan-y focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0D6E52]"
            >
              <span className="inline-flex flex-col items-center gap-1 rounded-xl bg-white/95 backdrop-blur-sm border border-[#D4DBD7] px-5 py-3 shadow-md max-w-xs text-center">
                <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#14211E]">
                  <Hand className="h-4 w-4 text-[#0D6E52] sm:hidden shrink-0" aria-hidden="true" />
                  <MousePointerClick className="h-4 w-4 text-[#0D6E52] hidden sm:inline shrink-0" aria-hidden="true" />
                  <span className="sm:hidden">{t.mapTapToInteract}</span>
                  <span className="hidden sm:inline">{t.mapClickToInteract}</span>
                </span>
                <span className="text-[11px] leading-snug text-[#566561]">
                  {t.mapScrollUnlockedHint}
                </span>
              </span>
            </button>
          )}

          {/* Active Interaction Floating Exit Control */}
          {isMapInteractive && (
            <div className="absolute top-3 right-3 z-20 flex items-center gap-2">
              <button
                type="button"
                onClick={exitMapInteraction}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#14211E]/95 text-white border border-white/15 px-3.5 py-2.5 text-xs font-semibold shadow-lg hover:bg-[#0D6E52] transition-colors cursor-pointer min-h-[44px] sm:min-h-[38px] whitespace-nowrap"
              >
                <X className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{t.mapExitInteraction}</span>
                <span className="hidden sm:inline text-[10px] font-mono text-white/75 ml-1">
                  Esc
                </span>
              </button>
            </div>
          )}
        </div>

        {/* Route Planner Panel */}
        <aside className="lg:col-span-4 rounded-xl border border-[#E2E6E4] bg-white p-5 flex flex-col">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E2E6E4]">
            <h3 className="font-display text-base font-semibold text-[#14211E] flex items-center gap-2">
              <Route className="h-4 w-4 text-[#0D6E52]" aria-hidden="true" />
              {t.routePlanner}
            </h3>
            {routeStops.length > 0 && (
              <button
                type="button"
                onClick={onClearRoute}
                className="inline-flex items-center gap-1 text-xs text-[#566561] hover:text-red-700 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {t.routeClear}
              </button>
            )}
          </div>

          {/* Mode Selector */}
          <div className="mt-3 grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#F1F4F2]">
            {([
              { id: 'DRIVING', label: t.modeDrive },
              { id: 'TWO_WHEELER', label: t.modeBike },
              { id: 'WALKING', label: t.modeWalk },
            ] as Array<{ id: RouteMode; label: string }>).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setTravelMode(m.id)}
                className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  travelMode === m.id
                    ? 'bg-white text-[#14211E] shadow-xs'
                    : 'text-[#566561] hover:text-[#14211E]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {/* Route Summary Metrics */}
          {routeLoading ? (
            <div className="mt-3 text-xs text-[#566561] py-2">Calculating live route...</div>
          ) : routeError ? (
            <div className="mt-3 text-xs text-red-700 py-2">{routeError}</div>
          ) : routeSummary ? (
            <div className="mt-3 grid grid-cols-2 gap-3 rounded-lg bg-[#F7F8F7] border border-[#E2E6E4] p-3">
              <div>
                <div className="text-[11px] text-[#566561]">{t.routeDistance}</div>
                <div className="font-mono text-base font-semibold tabular-nums text-[#14211E]">
                  {routeSummary.distanceKm.toFixed(1)} km
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#566561]">{t.routeDuration}</div>
                <div className="font-mono text-base font-semibold tabular-nums text-[#0D6E52]">
                  {Math.max(1, Math.round(routeSummary.durationMin))} min
                </div>
              </div>
            </div>
          ) : null}

          {/* Stops List */}
          <div className="mt-4 flex-1 overflow-y-auto atlas-scroll">
            {routeStops.length === 0 ? (
              <div className="py-10 text-center text-sm text-[#566561]">
                <Navigation className="h-6 w-6 mx-auto mb-2 text-[#9AA7A2]" aria-hidden="true" />
                <p>{t.routeEmpty}</p>
              </div>
            ) : (
              <ol className="divide-y divide-[#EEF1EF]">
                {routeStops.map((stop, idx) => (
                  <li key={stop.id} className="py-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0 flex items-center gap-2.5">
                      <span className="h-5 w-5 shrink-0 rounded-full bg-[#0D6E52] text-white font-mono text-[10px] font-semibold flex items-center justify-center tabular-nums">
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-[#14211E] truncate">
                          {stop.name}
                        </div>
                        <div className="text-[11px] text-[#566561] capitalize truncate">
                          {stop.category}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveRouteStop(stop.id)}
                      aria-label={`${t.delete} ${stop.name}`}
                      className="p-1 text-[#566561] hover:text-red-700 cursor-pointer shrink-0"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
