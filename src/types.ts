export type CategoryKey = 'all' | 'cafe' | 'hotel' | 'attraction' | 'umkm';
export type GemCategory = 'cafe' | 'hotel' | 'attraction' | 'umkm' | 'hidden_gem';
export type LanguageCode = 'en' | 'id' | 'ja' | 'zh';
export type BudgetTier = 'backpacker' | 'comfort' | 'boutique';
export type TravelPace = 'relaxed' | 'balanced' | 'packed';
export type RouteMode = 'DRIVING' | 'WALKING' | 'TWO_WHEELER';

export interface LatLngLiteral {
  lat: number;
  lng: number;
}

export interface PlaceItem {
  id: string;
  name: string;
  address: string;
  category: Exclude<CategoryKey, 'all'>;
  location: LatLngLiteral;
  rating?: number;
  userRatingCount?: number;
  priceLevel?: string | null;
  openNow?: boolean | null;
  photoUrl?: string | null;
  googleMapsUri?: string | null;
  websiteUri?: string | null;
  phone?: string | null;
  editorialSummary?: string | null;
  googleReviews?: Array<{
    author: string;
    rating: number;
    text: string;
    relativeTime: string;
  }>;
  areaLabel: string;
}

export interface SavedGem {
  id: string;
  ownerId: string;
  title: string;
  category: GemCategory;
  area: string;
  note: string;
  lat: number;
  lng: number;
  placeId?: string;
  isHiddenGem: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
  offlineOnly?: boolean;
}

export interface CommunityReview {
  id: string;
  ownerId: string;
  authorName: string;
  placeId: string;
  placeName: string;
  category: Exclude<CategoryKey, 'all'>;
  rating: number;
  comment: string;
  visibility: 'public';
  createdAt?: unknown;
}

export interface RouteStop {
  id: string;
  name: string;
  location: LatLngLiteral;
  category: string;
  placeId?: string;
}

export interface ItineraryStop {
  timeSlot: string;
  title: string;
  searchQuery: string;
  category: string;
  area: string;
  duration: string;
  budgetNote: string;
  description: string;
}

export interface ItineraryDay {
  day: number;
  theme: string;
  dayCostIdr: string;
  stops: ItineraryStop[];
}

export interface GeneratedItinerary {
  title: string;
  summary: string;
  estimatedBudgetIdr: string;
  transportTip: string;
  offlineTip: string;
  daysPlan: ItineraryDay[];
}

export interface SavedItinerary {
  id: string;
  ownerId: string;
  title: string;
  days: number;
  budgetTier: BudgetTier;
  language: LanguageCode;
  summary: string;
  estimatedBudgetIdr: string;
  stopsSummary: string;
  stopCount: number;
  createdAt?: unknown;
}
