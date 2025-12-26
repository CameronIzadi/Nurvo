export type MacroSnapshot = {
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
};

export type ServiceStyle = 'quick_bite' | 'sit_down';

export type MenuItem = {
  id: string;
  name: string;
  description: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  match_score: number;
  tags: string[];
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
  match_score: number; // 0-100 percentage
  estimated_macros?: MacroSnapshot;
  tags?: string[];
  summary?: string;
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
