import { useState } from 'react';
import {
  Bookmark,
  Compass,
  Loader2,
  MapPin,
  Search,
  Trash2,
} from 'lucide-react';
import { Translations } from '../i18n/translations';
import {
  BudgetTier,
  GeneratedItinerary,
  LanguageCode,
  SavedGem,
  SavedItinerary,
  TravelPace,
} from '../types';

const INTEREST_OPTIONS = [
  'Specialty Cafes',
  'UMKM & Batik',
  'Waterfalls & Nature',
  'Colonial Heritage',
  'Street Food & Bakso',
  'Apple Orchards & Batu',
];

interface ItineraryPlannerProps {
  language: LanguageCode;
  savedGems: SavedGem[];
  lastPlan: GeneratedItinerary | null;
  savedItineraries: SavedItinerary[];
  isOnline: boolean;
  onPlanGenerated: (plan: GeneratedItinerary) => void;
  onSaveItinerary: (plan: GeneratedItinerary, days: number, budget: BudgetTier) => Promise<void>;
  onDeleteItinerary: (id: string) => Promise<void>;
  onFindStopOnMap: (query: string) => void;
  t: Translations;
}

export function ItineraryPlanner({
  language,
  savedGems,
  lastPlan,
  savedItineraries,
  isOnline,
  onPlanGenerated,
  onSaveItinerary,
  onDeleteItinerary,
  onFindStopOnMap,
  t,
}: ItineraryPlannerProps) {
  const [days, setDays] = useState(2);
  const [budgetTier, setBudgetTier] = useState<BudgetTier>('comfort');
  const [pace, setPace] = useState<TravelPace>('balanced');
  const [interests, setInterests] = useState<string[]>([
    'Specialty Cafes',
    'UMKM & Batik',
    'Waterfalls & Nature',
  ]);
  const [includeGems, setIncludeGems] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const toggleInterest = (item: string) => {
    setInterests((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item].slice(0, 6)
    );
  };

  const handleGenerate = async () => {
    if (!isOnline) {
      setError('You are offline. Reconnect to generate a new itinerary; saved itineraries remain viewable below.');
      return;
    }
    setLoading(true);
    setError(null);
    setSavedNotice(false);
    try {
      const response = await fetch('/api/itinerary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          days,
          budgetTier,
          pace,
          language,
          interests: interests.length > 0 ? interests : ['Specialty Cafes', 'Waterfalls & Nature'],
          selectedPlaces: includeGems
            ? savedGems.slice(0, 10).map((g) => ({
                name: g.title,
                category: g.category,
                area: g.area,
              }))
            : [],
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to generate itinerary.');
      }
      if (data.itinerary) {
        onPlanGenerated(data.itinerary as GeneratedItinerary);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate itinerary.');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!lastPlan) return;
    setSaving(true);
    try {
      await onSaveItinerary(lastPlan, days, budgetTier);
      setSavedNotice(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#14211E] tracking-tight">
          {t.itineraryTitle}
        </h2>
        <p className="mt-1.5 text-sm text-[#566561] max-w-2xl">
          {t.itinerarySubtitle}
        </p>
      </div>

      {/* Builder Controls */}
      <div className="rounded-xl border border-[#E2E6E4] bg-white p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Days */}
          <div>
            <div className="text-xs font-medium text-[#14211E] mb-2">{t.daysLabel}</div>
            <div className="grid grid-cols-4 gap-1 p-1 rounded-lg bg-[#F1F4F2]">
              {[1, 2, 3, 4].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDays(d)}
                  className={`py-2 text-xs font-medium rounded-md tabular-nums transition-colors cursor-pointer ${
                    days === d
                      ? 'bg-white text-[#14211E] shadow-xs'
                      : 'text-[#566561] hover:text-[#14211E]'
                  }`}
                >
                  {d}d
                </button>
              ))}
            </div>
          </div>

          {/* Budget */}
          <div>
            <div className="text-xs font-medium text-[#14211E] mb-2">{t.budgetLabel}</div>
            <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#F1F4F2]">
              {([
                { id: 'backpacker', label: t.budgetBackpacker },
                { id: 'comfort', label: t.budgetComfort },
                { id: 'boutique', label: t.budgetBoutique },
              ] as Array<{ id: BudgetTier; label: string }>).map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setBudgetTier(b.id)}
                  className={`py-2 px-1 text-xs font-medium rounded-md truncate transition-colors cursor-pointer ${
                    budgetTier === b.id
                      ? 'bg-white text-[#14211E] shadow-xs'
                      : 'text-[#566561] hover:text-[#14211E]'
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>

          {/* Pace */}
          <div>
            <div className="text-xs font-medium text-[#14211E] mb-2">{t.paceLabel}</div>
            <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#F1F4F2]">
              {([
                { id: 'relaxed', label: t.paceRelaxed },
                { id: 'balanced', label: t.paceBalanced },
                { id: 'packed', label: t.pacePacked },
              ] as Array<{ id: TravelPace; label: string }>).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPace(p.id)}
                  className={`py-2 px-1 text-xs font-medium rounded-md truncate transition-colors cursor-pointer ${
                    pace === p.id
                      ? 'bg-white text-[#14211E] shadow-xs'
                      : 'text-[#566561] hover:text-[#14211E]'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Interests */}
        <div>
          <div className="text-xs font-medium text-[#14211E] mb-2">{t.interestsLabel}</div>
          <div className="flex flex-wrap gap-2">
            {INTEREST_OPTIONS.map((item) => {
              const active = interests.includes(item);
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => toggleInterest(item)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'border-[#0D6E52] bg-[#EEF4F1] text-[#0D6E52]'
                      : 'border-[#E2E6E4] bg-white text-[#566561] hover:text-[#14211E]'
                  }`}
                >
                  {item}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#EEF1EF]">
          <label className="flex items-center gap-2 text-sm text-[#14211E] cursor-pointer">
            <input
              type="checkbox"
              checked={includeGems}
              onChange={(e) => setIncludeGems(e.target.checked)}
              className="h-4 w-4 accent-[#0D6E52] rounded"
            />
            <span>
              {t.includeSavedGems} ({savedGems.length})
            </span>
          </label>

          <button
            type="button"
            disabled={loading}
            onClick={handleGenerate}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0D6E52] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#095640] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>{t.generatingItinerary}</span>
              </>
            ) : (
              <>
                <Compass className="h-4 w-4" aria-hidden="true" />
                <span>{t.generateItinerary}</span>
              </>
            )}
          </button>
        </div>

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </div>
        )}
      </div>

      {/* Generated Itinerary Display */}
      {lastPlan && (
        <div className="rounded-xl border border-[#E2E6E4] bg-white p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 pb-4 border-b border-[#E2E6E4]">
            <div>
              <div className="text-xs text-[#566561]">
                {t.estimatedTotal}: <span className="font-mono tabular-nums font-medium text-[#14211E]">{lastPlan.estimatedBudgetIdr}</span>
              </div>
              <h3 className="mt-1 font-display text-2xl font-semibold text-[#14211E]">
                {lastPlan.title}
              </h3>
              <p className="mt-2 text-sm text-[#566561] leading-relaxed max-w-3xl">
                {lastPlan.summary}
              </p>
            </div>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving || savedNotice}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#0D6E52] bg-white px-4 py-2 text-xs font-medium text-[#0D6E52] hover:bg-[#EEF4F1] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Bookmark className={`h-3.5 w-3.5 ${savedNotice ? 'fill-[#0D6E52]' : ''}`} />
              <span>{savedNotice ? t.itinerarySaved : t.saveItinerary}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-[#566561]">
            <div>
              <div className="text-xs font-semibold text-[#14211E]">{t.transportTip}</div>
              <p className="mt-1 leading-relaxed">{lastPlan.transportTip}</p>
            </div>
            <div>
              <div className="text-xs font-semibold text-[#14211E]">{t.offlineTip}</div>
              <p className="mt-1 leading-relaxed">{lastPlan.offlineTip}</p>
            </div>
          </div>

          <div className="space-y-6 pt-2">
            {lastPlan.daysPlan.map((dayPlan) => (
              <div key={dayPlan.day} className="border-t border-[#EEF1EF] pt-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
                  <h4 className="font-display text-lg font-semibold text-[#14211E]">
                    Day {dayPlan.day}. {dayPlan.theme}
                  </h4>
                  <span className="font-mono text-xs tabular-nums text-[#566561]">
                    {dayPlan.dayCostIdr}
                  </span>
                </div>

                <div className="divide-y divide-[#F1F4F2]">
                  {dayPlan.stops.map((stop, idx) => (
                    <div
                      key={`${dayPlan.day}-${idx}`}
                      className="py-3.5 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#566561]">
                          <span className="font-mono tabular-nums font-medium text-[#0D6E52]">
                            {stop.timeSlot}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{stop.area}</span>
                          <span aria-hidden="true">·</span>
                          <span>{stop.duration}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{stop.budgetNote}</span>
                        </div>
                        <div className="mt-1 text-base font-semibold text-[#14211E]">
                          {stop.title}
                        </div>
                        <p className="mt-1 text-sm text-[#566561] leading-relaxed max-w-2xl">
                          {stop.description}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => onFindStopOnMap(stop.searchQuery)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E6E4] bg-white px-3 py-1.5 text-xs font-medium text-[#14211E] hover:bg-[#F7F8F7] whitespace-nowrap shrink-0 cursor-pointer self-start"
                      >
                        <Search className="h-3.5 w-3.5 text-[#0D6E52]" aria-hidden="true" />
                        <span>{t.findOnMap}</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Saved Itineraries Library */}
      {savedItineraries.length > 0 && (
        <div className="space-y-3">
          <h3 className="font-display text-lg font-semibold text-[#14211E]">
            {t.savedItinerariesTitle}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {savedItineraries.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-[#E2E6E4] bg-white p-5 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-[#566561]">
                    <span className="font-mono tabular-nums">
                      {item.days}d · {item.budgetTier} · {item.estimatedBudgetIdr}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteItinerary(item.id)}
                      aria-label={`${t.delete} ${item.title}`}
                      className="p-1 text-[#566561] hover:text-red-700 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <h4 className="mt-1 font-display text-base font-semibold text-[#14211E]">
                    {item.title}
                  </h4>
                  <p className="mt-1.5 text-xs text-[#566561] leading-relaxed line-clamp-3">
                    {item.summary}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-[#0D6E52] font-medium">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="tabular-nums">{item.stopCount} stops</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
