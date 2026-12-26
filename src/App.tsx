import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import {
  Bookmark,
  Compass,
  Globe,
  MapPin,
  Navigation,
  Search,
  Star,
  Trash2,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  signInWithGoogle,
  signOutUser,
  testConnection,
} from './lib/firebase';
import { haversineKm, MALANG_AREAS } from './lib/geo';
import {
  getOfflineSyncedAt,
  loadLastGeneratedPlan,
  loadLocalGems,
  loadLocalItineraries,
  loadLocalRoute,
  saveLastGeneratedPlan,
  saveLocalGems,
  saveLocalItineraries,
  saveLocalRoute,
  touchOfflineSyncTimestamp,
} from './lib/offlineCache';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { LANGUAGE_OPTIONS, TRANSLATIONS } from './i18n/translations';
import {
  BudgetTier,
  CategoryKey,
  GemCategory,
  GeneratedItinerary,
  LanguageCode,
  LatLngLiteral,
  PlaceItem,
  RouteStop,
  SavedGem,
  SavedItinerary,
} from './types';
import { PWAInstallButton } from './components/PWAInstallButton';
import { MalangMapCanvas } from './components/MalangMapCanvas';
import { OfflineCompassMap } from './components/OfflineCompassMap';
import { PlaceDetailModal } from './components/PlaceDetailModal';
import { DropPinModal } from './components/DropPinModal';
import { ItineraryPlanner } from './components/ItineraryPlanner';

const MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';

const HERO_IMAGE = '/src/assets/images/hero_malang_highlands_1798257583782.jpg';
const CATEGORY_CARDS: Array<{
  key: Exclude<CategoryKey, 'all'>;
  image: string;
  queryHint: string;
}> = [
  {
    key: 'cafe',
    image: '/src/assets/images/category_malang_cafe_1798257585157.jpg',
    queryHint: 'Kayutangan & Ijen',
  },
  {
    key: 'hotel',
    image: '/src/assets/images/category_malang_hotel_1798257584622.jpg',
    queryHint: 'Batu & Klojen',
  },
  {
    key: 'attraction',
    image: '/src/assets/images/category_malang_nature_1798257584988.jpg',
    queryHint: 'Tumpang & Dau',
  },
  {
    key: 'umkm',
    image: '/src/assets/images/category_malang_umkm_1798257586191.jpg',
    queryHint: 'Local artisans',
  },
];

type SectionTab = 'explore' | 'map' | 'gems' | 'itinerary';

export default function App() {
  const isOnline = useOnlineStatus();
  const [language, setLanguage] = useState<LanguageCode>('en');
  const [activeTab, setActiveTab] = useState<SectionTab>('explore');
  const [quotaExceeded, setQuotaExceeded] = useState(false);
  const [offlineViewForced, setOfflineViewForced] = useState(false);

  // Auth state
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  // Search & filter state
  const [category, setCategory] = useState<CategoryKey>('all');
  const [areaId, setAreaId] = useState<string>('malang-city');
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchTick, setSearchTick] = useState(0);
  const [minRating, setMinRating] = useState<number>(0);
  const [openOnly, setOpenOnly] = useState(false);

  // Live Google Maps Places results
  const [places, setPlaces] = useState<PlaceItem[]>([]);
  const [placesLoading, setPlacesLoading] = useState(false);
  const [placesError, setPlacesError] = useState<string | null>(null);
  const [selectedPlace, setSelectedPlace] = useState<PlaceItem | null>(null);
  const [inspectedPlace, setInspectedPlace] = useState<PlaceItem | null>(null);

  // Saved hidden gems, route stops, itineraries (synced with Firestore + local offline cache)
  const [savedGems, setSavedGems] = useState<SavedGem[]>(() => loadLocalGems());
  const [routeStops, setRouteStops] = useState<RouteStop[]>(() => loadLocalRoute());
  const [savedItineraries, setSavedItineraries] = useState<SavedItinerary[]>(() =>
    loadLocalItineraries()
  );
  const [lastPlan, setLastPlan] = useState<GeneratedItinerary | null>(() =>
    loadLastGeneratedPlan()
  );
  const [syncedAt, setSyncedAt] = useState<string | null>(() => getOfflineSyncedAt());

  // Drop pin modal state
  const [pendingPinCoord, setPendingPinCoord] = useState<LatLngLiteral | null>(null);

  // Real-time GPS tracking state
  const [gpsActive, setGpsActive] = useState(false);
  const [userLocation, setUserLocation] = useState<LatLngLiteral | null>(null);
  const [gpsAccuracy, setGpsAccuracy] = useState<number | null>(null);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const watchIdRef = useRef<number | null>(null);

  // Image fallback tracker
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const t = TRANSLATIONS[language];
  const useOfflineMap = !isOnline || offlineViewForced || !MAPS_API_KEY;

  // Test Firebase connection once & subscribe to auth state
  useEffect(() => {
    void testConnection();
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Listen for Google Maps quota errors dispatched from main.tsx or SDK calls
  useEffect(() => {
    const onQuota = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  // Persist route stops locally
  useEffect(() => {
    saveLocalRoute(routeStops);
  }, [routeStops]);

  // Firestore real-time listeners when authenticated (bounded with limit + ownerId filter)
  const uid = user?.uid;
  useEffect(() => {
    if (!authReady || !uid) return;
    const gemsQuery = query(
      collection(db, 'savedGems'),
      where('ownerId', '==', uid),
      limit(50)
    );
    const unsubGems = onSnapshot(
      gemsQuery,
      (snapshot) => {
        const remote: SavedGem[] = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<SavedGem, 'id'>),
        }));
        setSavedGems(remote);
        saveLocalGems(remote);
        setSyncedAt(getOfflineSyncedAt());
      },
      (error) => {
        console.error('Saved gems listener error:', error);
      }
    );

    const itinQuery = query(
      collection(db, 'itineraries'),
      where('ownerId', '==', uid),
      limit(20)
    );
    const unsubItin = onSnapshot(
      itinQuery,
      (snapshot) => {
        const remote: SavedItinerary[] = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<SavedItinerary, 'id'>),
        }));
        setSavedItineraries(remote);
        saveLocalItineraries(remote);
        setSyncedAt(getOfflineSyncedAt());
      },
      (error) => {
        console.error('Itineraries listener error:', error);
      }
    );

    return () => {
      unsubGems();
      unsubItin();
    };
  }, [authReady, uid]);

  // Cleanup GPS watcher on unmount
  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null && 'geolocation' in navigator) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  const handleToggleGps = useCallback(() => {
    if (!('geolocation' in navigator)) {
      setGpsError(t.noCoordinatesError);
      return;
    }
    if (gpsActive && watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
      setGpsActive(false);
      return;
    }
    setGpsError(null);
    setGpsActive(true);
    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        setUserLocation({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        setGpsAccuracy(pos.coords.accuracy);
      },
      () => {
        setGpsError(t.noCoordinatesError);
        setGpsActive(false);
        if (watchIdRef.current !== null) {
          navigator.geolocation.clearWatch(watchIdRef.current);
          watchIdRef.current = null;
        }
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 }
    );
  }, [gpsActive, t.noCoordinatesError]);

  const handleSignIn = async () => {
    try {
      await signInWithGoogle();
    } catch (err) {
      console.error('Sign in failed:', err);
    }
  };

  const handlePlacesLoaded = useCallback(
    (nextPlaces: PlaceItem[], loading: boolean, error: string | null) => {
      setPlaces(nextPlaces);
      setPlacesLoading(loading);
      setPlacesError(error);
    },
    []
  );

  const filteredPlaces = useMemo(() => {
    return places.filter((p) => {
      if (minRating > 0 && (p.rating ?? 0) < minRating) return false;
      if (openOnly && p.openNow !== true) return false;
      return true;
    });
  }, [places, minRating, openOnly]);

  const savedPlaceIds = useMemo(() => {
    const out: Record<string, boolean> = {};
    savedGems.forEach((g) => {
      if (g.placeId) out[g.placeId] = true;
    });
    return out;
  }, [savedGems]);

  const routeStopIds = useMemo(() => {
    const out: Record<string, boolean> = {};
    routeStops.forEach((s) => {
      if (s.placeId) out[s.placeId] = true;
      out[s.id] = true;
    });
    return out;
  }, [routeStops]);

  const handleAddPlaceToRoute = (place: PlaceItem) => {
    setRouteStops((prev) => {
      if (prev.some((s) => s.placeId === place.id || s.id === place.id)) {
        return prev;
      }
      return [
        ...prev,
        {
          id: place.id,
          name: place.name,
          location: place.location,
          category: place.category,
          placeId: place.id,
        },
      ].slice(0, 10);
    });
    setActiveTab('map');
  };

  const handleAddStopToRoute = (stop: RouteStop) => {
    setRouteStops((prev) => {
      if (prev.some((s) => s.id === stop.id)) return prev;
      return [...prev, stop].slice(0, 10);
    });
  };

  const handleUseGpsOrigin = () => {
    if (!userLocation) return;
    setRouteStops((prev) => {
      const rest = prev.filter((s) => s.id !== 'gps-origin');
      return [
        {
          id: 'gps-origin',
          name: 'My GPS location',
          location: userLocation,
          category: 'origin',
        },
        ...rest,
      ].slice(0, 10);
    });
  };

  const handleSaveCustomPin = async (payload: {
    title: string;
    category: GemCategory;
    area: string;
    note: string;
    isHiddenGem: boolean;
    lat: number;
    lng: number;
    placeId?: string;
  }) => {
    setPendingPinCoord(null);
    if (user && isOnline) {
      try {
        await addDoc(collection(db, 'savedGems'), {
          ownerId: user.uid,
          title: payload.title.slice(0, 140),
          category: payload.category,
          area: payload.area.slice(0, 80),
          note: payload.note.slice(0, 500),
          lat: payload.lat,
          lng: payload.lng,
          ...(payload.placeId ? { placeId: payload.placeId.slice(0, 200) } : {}),
          isHiddenGem: payload.isHiddenGem,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'savedGems');
      }
    }

    const localGem: SavedGem = {
      id: `local-${Date.now()}`,
      ownerId: user?.uid || 'local',
      ...payload,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      offlineOnly: true,
    };
    const next = [localGem, ...savedGems];
    setSavedGems(next);
    saveLocalGems(next);
    setSyncedAt(getOfflineSyncedAt());
  };

  const handleToggleSavePlace = async (place: PlaceItem) => {
    const existing = savedGems.find((g) => g.placeId === place.id);
    if (existing) {
      await handleRemoveGem(existing.id);
      return;
    }
    await handleSaveCustomPin({
      title: place.name,
      category: place.category,
      area: place.areaLabel,
      note: place.address,
      isHiddenGem: false,
      lat: place.location.lat,
      lng: place.location.lng,
      placeId: place.id,
    });
  };

  const handleRemoveGem = async (id: string) => {
    if (user && isOnline && !id.startsWith('local-')) {
      try {
        await deleteDoc(doc(db, 'savedGems', id));
        return;
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `savedGems/${id}`);
      }
    }
    const next = savedGems.filter((g) => g.id !== id);
    setSavedGems(next);
    saveLocalGems(next);
    setSyncedAt(getOfflineSyncedAt());
  };

  const handleSaveItinerary = async (
    plan: GeneratedItinerary,
    days: number,
    budgetTier: BudgetTier
  ) => {
    const allStops = plan.daysPlan.flatMap((d) =>
      d.stops.map((s) => `D${d.day} ${s.timeSlot}: ${s.title}`)
    );
    const stopsSummary = allStops.join(' | ').slice(0, 4000) || plan.summary.slice(0, 400);
    const stopCount = Math.min(Math.max(allStops.length, 1), 30);

    if (user && isOnline) {
      try {
        await addDoc(collection(db, 'itineraries'), {
          ownerId: user.uid,
          title: plan.title.slice(0, 140),
          days: Math.min(Math.max(days, 1), 14),
          budgetTier,
          language,
          summary: plan.summary.slice(0, 1200),
          estimatedBudgetIdr: plan.estimatedBudgetIdr.slice(0, 80),
          stopsSummary,
          stopCount,
          createdAt: serverTimestamp(),
        });
        return;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'itineraries');
      }
    }

    const localItin: SavedItinerary = {
      id: `local-itin-${Date.now()}`,
      ownerId: user?.uid || 'local',
      title: plan.title,
      days,
      budgetTier,
      language,
      summary: plan.summary,
      estimatedBudgetIdr: plan.estimatedBudgetIdr,
      stopsSummary,
      stopCount,
      createdAt: new Date().toISOString(),
    };
    const next = [localItin, ...savedItineraries];
    setSavedItineraries(next);
    saveLocalItineraries(next);
    setSyncedAt(getOfflineSyncedAt());
  };

  const handleDeleteItinerary = async (id: string) => {
    if (user && isOnline && !id.startsWith('local-itin-')) {
      try {
        await deleteDoc(doc(db, 'itineraries', id));
        return;
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `itineraries/${id}`);
      }
    }
    const next = savedItineraries.filter((x) => x.id !== id);
    setSavedItineraries(next);
    saveLocalItineraries(next);
    setSyncedAt(getOfflineSyncedAt());
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchQuery(searchInput);
    setSearchTick((n) => n + 1);
  };

  const handleJumpCategory = (key: Exclude<CategoryKey, 'all'>) => {
    setCategory(key);
    setSearchInput('');
    setSearchQuery('');
    setSearchTick((n) => n + 1);
    setActiveTab('explore');
    document.getElementById('directory-section')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleFindStopOnMap = (queryStr: string) => {
    setSearchInput(queryStr);
    setSearchQuery(queryStr);
    setCategory('all');
    setSearchTick((n) => n + 1);
    setOfflineViewForced(false);
    setActiveTab('map');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleManualOfflineSync = () => {
    saveLocalGems(savedGems);
    saveLocalRoute(routeStops);
    saveLocalItineraries(savedItineraries);
    if (lastPlan) saveLastGeneratedPlan(lastPlan);
    setSyncedAt(touchOfflineSyncTimestamp());
  };

  const categoryTabs: Array<{ id: CategoryKey; label: string }> = [
    { id: 'all', label: t.catAll },
    { id: 'cafe', label: t.catCafe },
    { id: 'hotel', label: t.catHotel },
    { id: 'attraction', label: t.catAttraction },
    { id: 'umkm', label: t.catUmkm },
  ];

  const categoryLabel = (key: Exclude<CategoryKey, 'all'>) => {
    switch (key) {
      case 'cafe':
        return t.catCafe;
      case 'hotel':
        return t.catHotel;
      case 'attraction':
        return t.catAttraction;
      default:
        return t.catUmkm;
    }
  };

  return (
    <APIProvider apiKey={MAPS_API_KEY} language={language} region="ID">
      <div className="min-h-screen flex flex-col bg-[#F7F8F7] text-[#14211E]">
        {/* Demo Key Quota Banner (Tier 1 & 2) */}
        {quotaExceeded && (
          <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50">
            <span>
              {t.quotaWarningPrefix}
              <a
                href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-semibold text-amber-950 hover:text-amber-800"
              >
                {t.quotaWarningLink}
              </a>
              {t.quotaWarningSuffix}
            </span>
          </div>
        )}

        {/* Strict 3-Zone Top Bar Contract */}
        <header className="sticky top-0 z-40 border-b border-[#E2E6E4] bg-white/95 backdrop-blur-sm">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
            {/* Zone 1: Single text element wordmark */}
            <button
              type="button"
              onClick={() => setActiveTab('explore')}
              className="font-display text-lg font-bold tracking-tight text-[#14211E] whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.brand}
            </button>

            {/* Zone 2: 4 clean single-line text nav links */}
            <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#566561]" aria-label="Primary">
              {([
                { id: 'explore', label: t.navExplore },
                { id: 'map', label: t.navMap },
                { id: 'gems', label: t.navGems },
                { id: 'itinerary', label: t.navItinerary },
              ] as Array<{ id: SectionTab; label: string }>).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
                    activeTab === item.id
                      ? 'text-[#14211E] border-[#0D6E52]'
                      : 'border-transparent hover:text-[#14211E]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </nav>

            {/* Zone 3: 1 primary action */}
            <div className="shrink-0">
              {user ? (
                <button
                  type="button"
                  onClick={() => void signOutUser()}
                  className="px-4 py-2 text-xs font-medium text-[#14211E] bg-[#F1F4F2] rounded-lg hover:bg-[#E4E9E6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {t.signOut}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void handleSignIn()}
                  className="px-4 py-2 text-xs font-medium text-white bg-[#0D6E52] rounded-lg hover:bg-[#095640] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {t.signIn}
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Secondary Workspace Toolbar (Language, Offline Switch, PWA Install) */}
        <div className="border-b border-[#E2E6E4] bg-[#F7F8F7]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 text-xs text-[#566561]">
              <button
                type="button"
                onClick={() => setOfflineViewForced((v) => !v)}
                className="inline-flex items-center gap-1.5 font-medium text-[#14211E] hover:text-[#0D6E52] whitespace-nowrap cursor-pointer"
              >
                {useOfflineMap ? (
                  <WifiOff className="h-3.5 w-3.5 text-[#B47B2B]" aria-hidden="true" />
                ) : (
                  <Wifi className="h-3.5 w-3.5 text-[#0D6E52]" aria-hidden="true" />
                )}
                <span>{useOfflineMap ? t.offlineBadge : t.onlineBadge}</span>
              </button>
              <span aria-hidden="true" className="text-[#CBD4D0]">·</span>
              <span className="hidden sm:inline truncate">
                {user ? `${t.signedInAs} ${user.displayName || user.email}` : t.localModeHint}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <div className="inline-flex items-center gap-1 text-xs" role="group" aria-label="Language">
                <Globe className="h-3.5 w-3.5 text-[#566561] mr-0.5" aria-hidden="true" />
                {LANGUAGE_OPTIONS.map((opt) => (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => setLanguage(opt.code)}
                    className={`px-2 py-1 rounded text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                      language === opt.code
                        ? 'bg-white text-[#14211E] border border-[#D4DBD7]'
                        : 'text-[#566561] hover:text-[#14211E]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <PWAInstallButton t={t} />
            </div>
          </div>
        </div>

        {/* Connectivity Notice when Offline */}
        {(!isOnline || offlineViewForced) && (
          <div className="bg-[#FAF4EA] border-b border-[#E8D5B5] text-[#7A5119] px-4 py-2 text-xs text-center">
            {t.offlineBanner}
          </div>
        )}

        {/* Main Content */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 pb-24 md:pb-12 space-y-12">
          {/* EXPLORE TAB */}
          {activeTab === 'explore' && (
            <>
              {/* Hero Banner */}
              <section className="relative rounded-2xl overflow-hidden bg-[#14211E] min-h-[340px] sm:min-h-[390px] flex items-end">
                {!brokenImages['hero'] && (
                  <img
                    src={HERO_IMAGE}
                    alt="Malang City and Mount Arjuno highlands at sunrise"
                    referrerPolicy="no-referrer"
                    onError={() => setBrokenImages((b) => ({ ...b, hero: true }))}
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-black/15" />
                <div className="relative z-10 p-6 sm:p-10 max-w-2xl">
                  <h1 className="font-display text-3xl sm:text-5xl font-bold text-white leading-[1.08] tracking-tight [text-wrap:balance]">
                    {t.heroTitle}
                  </h1>
                  <p className="mt-3 text-sm sm:text-base text-white/90 leading-relaxed max-w-xl">
                    {t.heroSubtitle}
                  </p>
                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        document
                          .getElementById('directory-section')
                          ?.scrollIntoView({ behavior: 'smooth' })
                      }
                      className="rounded-lg bg-[#0D6E52] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#095640] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {t.heroCta}
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('map')}
                      className="rounded-lg bg-white/95 px-5 py-2.5 text-sm font-medium text-[#14211E] hover:bg-white transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {t.heroMapCta}
                    </button>
                  </div>
                </div>
              </section>

              {/* Category Highlights (4 generated Malang photographs) */}
              <section>
                <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#14211E] mb-4">
                  {t.categoryHighlights}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {CATEGORY_CARDS.map((card) => (
                    <button
                      key={card.key}
                      type="button"
                      onClick={() => handleJumpCategory(card.key)}
                      className="group text-left rounded-xl overflow-hidden border border-[#E2E6E4] bg-white hover:border-[#0D6E52] transition-colors cursor-pointer flex flex-col"
                    >
                      <div className="aspect-[4/3] w-full overflow-hidden bg-[#EFF3F1]">
                        {!brokenImages[card.key] ? (
                          <img
                            src={card.image}
                            alt={categoryLabel(card.key)}
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setBrokenImages((b) => ({ ...b, [card.key]: true }))
                            }
                            className="h-full w-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                          />
                        ) : (
                          <div className="h-full w-full flex items-center justify-center text-[#0D6E52]">
                            <Compass className="h-8 w-8" />
                          </div>
                        )}
                      </div>
                      <div className="p-4">
                        <div className="font-display text-base font-semibold text-[#14211E]">
                          {categoryLabel(card.key)}
                        </div>
                        <div className="mt-0.5 text-xs text-[#566561]">
                          {card.queryHint} · {t.exploreCategory}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </section>

              {/* Directory Search, Filters & Live Results */}
              <section id="directory-section" className="space-y-6">
                <div className="rounded-xl border border-[#E2E6E4] bg-white p-5 space-y-4">
                  <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-2.5">
                    <div className="relative flex-1">
                      <Search className="h-4 w-4 text-[#566561] absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                      <input
                        type="text"
                        value={searchInput}
                        onChange={(e) => setSearchInput(e.target.value)}
                        placeholder={t.searchPlaceholder}
                        className="w-full rounded-lg border border-[#D4DBD7] bg-[#F7F8F7] pl-10 pr-4 py-2.5 text-sm text-[#14211E] focus:bg-white focus:border-[#0D6E52] focus:outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      className="rounded-lg bg-[#0D6E52] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#095640] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {t.searchButton}
                    </button>
                  </form>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    {/* Interactive Category Segmented Filter */}
                    <div className="flex items-center gap-1 p-1 rounded-lg bg-[#F1F4F2] overflow-x-auto max-w-full">
                      {categoryTabs.map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => {
                            setCategory(tab.id);
                            setSearchTick((n) => n + 1);
                          }}
                          className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                            category === tab.id
                              ? 'bg-white text-[#14211E] shadow-xs'
                              : 'text-[#566561] hover:text-[#14211E]'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>

                    {/* Area, Rating, Open Now Filters */}
                    <div className="flex flex-wrap items-center gap-2.5 text-xs">
                      <select
                        aria-label={t.filterArea}
                        value={areaId}
                        onChange={(e) => {
                          setAreaId(e.target.value);
                          setSearchTick((n) => n + 1);
                        }}
                        className="rounded-lg border border-[#D4DBD7] bg-white px-3 py-1.5 text-xs text-[#14211E] focus:border-[#0D6E52] focus:outline-none"
                      >
                        {MALANG_AREAS.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.label}
                          </option>
                        ))}
                      </select>

                      <select
                        aria-label={t.filterMinRating}
                        value={minRating}
                        onChange={(e) => setMinRating(Number(e.target.value))}
                        className="rounded-lg border border-[#D4DBD7] bg-white px-3 py-1.5 text-xs text-[#14211E] focus:border-[#0D6E52] focus:outline-none"
                      >
                        <option value={0}>{t.anyRating}</option>
                        <option value={4}>4.0+</option>
                        <option value={4.5}>4.5+</option>
                      </select>

                      <label className="inline-flex items-center gap-1.5 text-xs text-[#14211E] cursor-pointer whitespace-nowrap">
                        <input
                          type="checkbox"
                          checked={openOnly}
                          onChange={(e) => setOpenOnly(e.target.checked)}
                          className="h-3.5 w-3.5 accent-[#0D6E52] rounded"
                        />
                        <span>{t.filterOpenNow}</span>
                      </label>
                    </div>
                  </div>
                </div>

                {/* Live Map preview embedded in Explore so Places library loads cleanly */}
                {useOfflineMap ? (
                  <OfflineCompassMap
                    gems={savedGems}
                    routeStops={routeStops}
                    userLocation={userLocation}
                    syncedAt={syncedAt}
                    onSyncNow={handleManualOfflineSync}
                    onStartGps={handleToggleGps}
                    gpsActive={gpsActive}
                    onRemoveGem={handleRemoveGem}
                    t={t}
                  />
                ) : (
                  <MalangMapCanvas
                    places={filteredPlaces}
                    savedGems={savedGems}
                    selectedPlace={selectedPlace}
                    category={category}
                    areaId={areaId}
                    searchQuery={searchQuery}
                    searchTick={searchTick}
                    language={language}
                    routeStops={routeStops}
                    userLocation={userLocation}
                    gpsAccuracy={gpsAccuracy}
                    gpsActive={gpsActive}
                    gpsError={gpsError}
                    onPlacesLoaded={handlePlacesLoaded}
                    onSelectPlace={setSelectedPlace}
                    onInspectPlace={setInspectedPlace}
                    onDropPin={setPendingPinCoord}
                    onAddPlaceToRoute={handleAddPlaceToRoute}
                    onAddStopToRoute={handleAddStopToRoute}
                    onRemoveRouteStop={(id) =>
                      setRouteStops((prev) => prev.filter((s) => s.id !== id))
                    }
                    onClearRoute={() => setRouteStops([])}
                    onToggleGps={handleToggleGps}
                    onUseGpsOrigin={handleUseGpsOrigin}
                    t={t}
                  />
                )}

                {/* Business Directory Results Grid */}
                {!useOfflineMap && (
                  <div className="space-y-4">
                    {placesLoading ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {[1, 2, 3, 4, 5, 6].map((n) => (
                          <div
                            key={n}
                            className="rounded-xl border border-[#E2E6E4] bg-white p-4 space-y-3 animate-pulse"
                          >
                            <div className="h-36 rounded-lg bg-[#EFF3F1]" />
                            <div className="h-4 w-2/3 rounded bg-[#EFF3F1]" />
                            <div className="h-3 w-1/2 rounded bg-[#EFF3F1]" />
                          </div>
                        ))}
                      </div>
                    ) : placesError ? (
                      <div className="rounded-xl border border-[#E2E6E4] bg-white p-8 text-center">
                        <p className="text-sm text-[#566561]">{t.placesError}</p>
                        <button
                          type="button"
                          onClick={() => setSearchTick((n) => n + 1)}
                          className="mt-4 rounded-lg bg-[#0D6E52] px-4 py-2 text-xs font-medium text-white hover:bg-[#095640] cursor-pointer"
                        >
                          {t.retry}
                        </button>
                      </div>
                    ) : filteredPlaces.length === 0 ? (
                      <div className="rounded-xl border border-[#E2E6E4] bg-white p-8 text-center">
                        <p className="text-sm font-medium text-[#14211E]">{t.noPlacesFound}</p>
                        <p className="mt-1 text-xs text-[#566561]">{t.noPlacesHint}</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {filteredPlaces.map((place) => {
                          const isSaved = !!savedPlaceIds[place.id];
                          const isInRoute = !!routeStopIds[place.id];
                          const dist = userLocation
                            ? haversineKm(userLocation, place.location)
                            : null;

                          return (
                            <article
                              key={place.id}
                              className="rounded-xl border border-[#E2E6E4] bg-white overflow-hidden flex flex-col justify-between hover:border-[#C2CCC8] transition-colors"
                            >
                              <div>
                                <div className="h-40 w-full bg-[#EFF3F1] overflow-hidden">
                                  {place.photoUrl ? (
                                    <img
                                      src={place.photoUrl}
                                      alt={place.name}
                                      referrerPolicy="no-referrer"
                                      className="h-full w-full object-cover"
                                    />
                                  ) : (
                                    <div className="h-full w-full flex items-center justify-center text-[#0D6E52]/60">
                                      <MapPin className="h-7 w-7" aria-hidden="true" />
                                    </div>
                                  )}
                                </div>

                                <div className="p-4">
                                  <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#566561]">
                                    <span className="capitalize">{categoryLabel(place.category)}</span>
                                    <span aria-hidden="true">·</span>
                                    <span>{place.areaLabel}</span>
                                    {dist !== null && (
                                      <>
                                        <span aria-hidden="true">·</span>
                                        <span className="font-mono tabular-nums">
                                          {dist.toFixed(1)} km
                                        </span>
                                      </>
                                    )}
                                  </div>

                                  <h3 className="mt-1 font-display text-base font-semibold text-[#14211E] leading-snug line-clamp-1">
                                    {place.name}
                                  </h3>

                                  <p className="mt-1 text-xs text-[#566561] line-clamp-2">
                                    {place.address}
                                  </p>

                                  <div className="mt-2.5 flex items-center gap-2 text-xs text-[#566561] tabular-nums">
                                    {place.rating !== undefined && (
                                      <span className="inline-flex items-center gap-1 font-medium text-[#14211E]">
                                        <Star className="h-3.5 w-3.5 fill-[#B47B2B] text-[#B47B2B]" aria-hidden="true" />
                                        {place.rating.toFixed(1)}
                                        {place.userRatingCount !== undefined && (
                                          <span className="text-[#566561] font-normal">
                                            ({place.userRatingCount})
                                          </span>
                                        )}
                                      </span>
                                    )}
                                    {place.openNow !== null && place.openNow !== undefined && (
                                      <>
                                        <span aria-hidden="true">·</span>
                                        <span className={place.openNow ? 'text-[#0D6E52]' : ''}>
                                          {place.openNow ? t.openNow : t.closedNow}
                                        </span>
                                      </>
                                    )}
                                  </div>
                                </div>
                              </div>

                              <div className="px-4 py-3 border-t border-[#F1F4F2] flex items-center justify-between gap-2">
                                <button
                                  type="button"
                                  onClick={() => setInspectedPlace(place)}
                                  className="text-xs font-medium text-[#0D6E52] hover:underline cursor-pointer whitespace-nowrap"
                                >
                                  {t.viewDetails}
                                </button>
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => handleToggleSavePlace(place)}
                                    aria-label={isSaved ? t.saved : t.saveGem}
                                    className={`p-1.5 rounded-md border transition-colors cursor-pointer ${
                                      isSaved
                                        ? 'border-[#B47B2B] bg-[#FAF4EA] text-[#8E5F1F]'
                                        : 'border-[#E2E6E4] text-[#566561] hover:text-[#14211E]'
                                    }`}
                                  >
                                    <Bookmark className={`h-3.5 w-3.5 ${isSaved ? 'fill-[#B47B2B]' : ''}`} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleAddPlaceToRoute(place)}
                                    className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                                      isInRoute
                                        ? 'bg-[#EEF4F1] text-[#0D6E52]'
                                        : 'bg-[#0D6E52] text-white hover:bg-[#095640]'
                                    }`}
                                  >
                                    <Navigation className="h-3 w-3" aria-hidden="true" />
                                    {isInRoute ? t.inRoute : t.addToRoute}
                                  </button>
                                </div>
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </section>
            </>
          )}

          {/* DEDICATED LIVE MAP TAB */}
          {activeTab === 'map' && (
            <section className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <form onSubmit={handleSearchSubmit} className="flex flex-1 gap-2 max-w-xl">
                  <div className="relative flex-1">
                    <Search className="h-4 w-4 text-[#566561] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                    <input
                      type="text"
                      value={searchInput}
                      onChange={(e) => setSearchInput(e.target.value)}
                      placeholder={t.searchPlaceholder}
                      className="w-full rounded-lg border border-[#D4DBD7] bg-white pl-9 pr-3 py-2 text-sm focus:border-[#0D6E52] focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="rounded-lg bg-[#0D6E52] px-4 py-2 text-xs font-medium text-white hover:bg-[#095640] cursor-pointer whitespace-nowrap"
                  >
                    {t.searchButton}
                  </button>
                </form>

                <div className="flex items-center gap-2">
                  <select
                    aria-label={t.filterArea}
                    value={areaId}
                    onChange={(e) => {
                      setAreaId(e.target.value);
                      setSearchTick((n) => n + 1);
                    }}
                    className="rounded-lg border border-[#D4DBD7] bg-white px-3 py-2 text-xs text-[#14211E] focus:border-[#0D6E52] focus:outline-none"
                  >
                    {MALANG_AREAS.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {useOfflineMap ? (
                <OfflineCompassMap
                  gems={savedGems}
                  routeStops={routeStops}
                  userLocation={userLocation}
                  syncedAt={syncedAt}
                  onSyncNow={handleManualOfflineSync}
                  onStartGps={handleToggleGps}
                  gpsActive={gpsActive}
                  onRemoveGem={handleRemoveGem}
                  t={t}
                />
              ) : (
                <MalangMapCanvas
                  places={filteredPlaces}
                  savedGems={savedGems}
                  selectedPlace={selectedPlace}
                  category={category}
                  areaId={areaId}
                  searchQuery={searchQuery}
                  searchTick={searchTick}
                  language={language}
                  routeStops={routeStops}
                  userLocation={userLocation}
                  gpsAccuracy={gpsAccuracy}
                  gpsActive={gpsActive}
                  gpsError={gpsError}
                  onPlacesLoaded={handlePlacesLoaded}
                  onSelectPlace={setSelectedPlace}
                  onInspectPlace={setInspectedPlace}
                  onDropPin={setPendingPinCoord}
                  onAddPlaceToRoute={handleAddPlaceToRoute}
                  onAddStopToRoute={handleAddStopToRoute}
                  onRemoveRouteStop={(id) =>
                    setRouteStops((prev) => prev.filter((s) => s.id !== id))
                  }
                  onClearRoute={() => setRouteStops([])}
                  onToggleGps={handleToggleGps}
                  onUseGpsOrigin={handleUseGpsOrigin}
                  t={t}
                />
              )}
            </section>
          )}

          {/* SAVED HIDDEN GEMS & OFFLINE COMPASS TAB */}
          {activeTab === 'gems' && (
            <section className="space-y-8">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#14211E] tracking-tight">
                  {t.savedGemsTitle}
                </h2>
                <p className="mt-1.5 text-sm text-[#566561] max-w-2xl">
                  {t.savedGemsSubtitle}
                </p>
              </div>

              <OfflineCompassMap
                gems={savedGems}
                routeStops={routeStops}
                userLocation={userLocation}
                syncedAt={syncedAt}
                onSyncNow={handleManualOfflineSync}
                onStartGps={handleToggleGps}
                gpsActive={gpsActive}
                onRemoveGem={handleRemoveGem}
                t={t}
              />

              {savedGems.length === 0 ? (
                <div className="rounded-xl border border-[#E2E6E4] bg-white p-10 text-center">
                  <MapPin className="h-7 w-7 mx-auto text-[#9AA7A2] mb-2" aria-hidden="true" />
                  <p className="text-sm font-medium text-[#14211E]">{t.noSavedGems}</p>
                  <p className="mt-1 text-xs text-[#566561]">{t.noSavedGemsHint}</p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('map')}
                    className="mt-4 rounded-lg bg-[#0D6E52] px-4 py-2 text-xs font-medium text-white hover:bg-[#095640] cursor-pointer"
                  >
                    {t.heroMapCta}
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {savedGems.map((gem) => (
                    <div
                      key={gem.id}
                      className="rounded-xl border border-[#E2E6E4] bg-white p-5 flex flex-col justify-between gap-4"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 text-xs text-[#566561]">
                          <span className={gem.isHiddenGem ? 'text-[#8E5F1F] font-medium' : ''}>
                            {gem.isHiddenGem ? 'Hidden gem' : gem.category} · {gem.area}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveGem(gem.id)}
                            aria-label={`${t.delete} ${gem.title}`}
                            className="p-1 text-[#566561] hover:text-red-700 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <h3 className="mt-1 font-display text-base font-semibold text-[#14211E]">
                          {gem.title}
                        </h3>
                        {gem.note && (
                          <p className="mt-1.5 text-sm text-[#566561] leading-relaxed">
                            {gem.note}
                          </p>
                        )}
                        <div className="mt-2 font-mono text-[11px] tabular-nums text-[#566561]">
                          {gem.lat.toFixed(5)}, {gem.lng.toFixed(5)}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          handleAddStopToRoute({
                            id: `gem-${gem.id}`,
                            name: gem.title,
                            location: { lat: gem.lat, lng: gem.lng },
                            category: gem.category,
                            placeId: gem.placeId,
                          });
                          setActiveTab('map');
                        }}
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#E2E6E4] bg-white py-2 text-xs font-medium text-[#14211E] hover:bg-[#F7F8F7] transition-colors cursor-pointer"
                      >
                        <Navigation className="h-3.5 w-3.5 text-[#0D6E52]" aria-hidden="true" />
                        {t.addToRoute}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* PERSONALIZED ITINERARY TAB */}
          {activeTab === 'itinerary' && (
            <ItineraryPlanner
              language={language}
              savedGems={savedGems}
              lastPlan={lastPlan}
              savedItineraries={savedItineraries}
              isOnline={isOnline}
              onPlanGenerated={(plan) => {
                setLastPlan(plan);
                saveLastGeneratedPlan(plan);
                setSyncedAt(getOfflineSyncedAt());
              }}
              onSaveItinerary={handleSaveItinerary}
              onDeleteItinerary={handleDeleteItinerary}
              onFindStopOnMap={handleFindStopOnMap}
              t={t}
            />
          )}
        </main>

        {/* Quiet Editorial Footer */}
        <footer className="border-t border-[#E2E6E4] bg-white py-6 px-4 sm:px-6 mb-16 md:mb-0">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#566561]">
            <span>{t.footerNote}</span>
            <a
              href="https://cloud.google.com/maps-platform/terms?utm_campaign=gmp_mcp_codeassist_v1_aistudio"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#0D6E52] underline whitespace-nowrap"
            >
              Google Maps Terms
            </a>
          </div>
        </footer>

        {/* Mobile Bottom Thumb Navigation (<= 64px, compact within 15% cap) */}
        <nav
          className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 backdrop-blur-md border-t border-[#E2E6E4] grid grid-cols-4"
          aria-label="Mobile navigation"
        >
          {([
            { id: 'explore', label: t.navExplore, Icon: Search },
            { id: 'map', label: t.navMap, Icon: MapPin },
            { id: 'gems', label: t.navGems, Icon: Bookmark },
            { id: 'itinerary', label: t.navItinerary, Icon: Compass },
          ] as Array<{ id: SectionTab; label: string; Icon: React.ComponentType<{ className?: string }> }>).map(
            ({ id, label, Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`flex flex-col items-center justify-center gap-1 min-h-[44px] cursor-pointer ${
                    active ? 'text-[#0D6E52] font-semibold' : 'text-[#566561]'
                  }`}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  <span className="text-[10px] leading-none truncate max-w-[76px]">{label}</span>
                </button>
              );
            }
          )}
        </nav>

        {/* Modals */}
        {inspectedPlace && (
          <PlaceDetailModal
            place={inspectedPlace}
            user={user}
            isSaved={!!savedPlaceIds[inspectedPlace.id]}
            isInRoute={!!routeStopIds[inspectedPlace.id]}
            onClose={() => setInspectedPlace(null)}
            onToggleSave={handleToggleSavePlace}
            onAddToRoute={(p) => {
              handleAddPlaceToRoute(p);
              setInspectedPlace(null);
            }}
            onSignIn={() => void handleSignIn()}
            t={t}
          />
        )}

        {pendingPinCoord && (
          <DropPinModal
            coord={pendingPinCoord}
            onSave={handleSaveCustomPin}
            onCancel={() => setPendingPinCoord(null)}
            t={t}
          />
        )}
      </div>
    </APIProvider>
  );
}
