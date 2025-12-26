export type MacroSnapshot = {
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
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
  photo_url?: string;
  match_score: number; // 0-100 percentage
  estimated_macros?: MacroSnapshot;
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
