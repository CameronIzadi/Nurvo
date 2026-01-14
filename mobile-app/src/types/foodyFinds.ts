export type MacroSnapshot = {
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
};

export type ServiceStyle = 'quick_bite' | 'sit_down';

export type RecommendationResult = {
  match_score: number;
  recommended_item: string;
  modification_instruction?: string | null;
  estimated_macros?: EstimatedMacros;
  reliability_label?: 'HIGH' | 'MEDIUM' | 'LOW';
};

export type EstimatedMacros = {
  calories: number;
  protein: number;
  fat?: number;
  carbs?: number;
};

export type OpeningHours = {
  is_open?: boolean;
  hours_today?: string | null; // e.g., "Open until 11:30 PM"
};

export type Restaurant = {
  id: string;
  name: string;
  cuisine: string;
  distance_miles: number;
  price_level: number; // 1-4 ($, $$, $$$, $$$$)
  rating: number;
  address: string;
  latitude: number;
  longitude: number;
  photo_url?: string | null;
  photo_reference?: string | null;
  photo_references?: string[]; // Array for carousel support
  photo_urls?: string[]; // Client state - loaded photo URLs
  match_score: number; // 0-100 percentage
  estimated_macros?: EstimatedMacros;
  tags?: string[];
  summary?: string;
  recommended_item?: string;
  modification_instruction?: string | null;
  reliability_label?: 'HIGH' | 'MEDIUM' | 'LOW';
  menu_search_url?: string | null;
  fallback_reason?: string | null;
  opening_hours?: OpeningHours | null;
  needs_recommendation?: boolean; // Backend flag - needs progressive load
  recommendation_loading?: boolean; // Client state - currently loading
  recommendation_error?: boolean; // Client state - load failed
  // Tier 1 Atmosphere Fields (from Google Places API)
  primary_type?: string | null;
  serves_breakfast?: boolean | null;
  serves_lunch?: boolean | null;
  serves_dinner?: boolean | null;
  serves_brunch?: boolean | null;
  reservable?: boolean | null;
  takeout?: boolean | null;
};

export type PlaceResult = {
  place_id: string;
  name: string;
  vicinity: string;
  geometry: {
    location: {
      lat: number;
      lng: number;
    };
  };
  rating?: number;
  price_level?: number;
  photos?: Array<{
    photo_reference: string;
  }>;
  types?: string[];
};
