import { Restaurant, MacroSnapshot, ServiceStyle } from '../types/foodyFinds';
import { api } from './api';

/**
 * Search for nearby restaurants using Gemini Flash AI analysis
 * Backend handles:
 * 1. Google Places API to find restaurants
 * 2. User profile context (remaining macros, allergies, conditions)
 * 3. Gemini Flash to analyze and score each restaurant
 * 4. Returns personalized recommendations and remaining macros
 */
export type FoodyFindsSearchResult = {
  restaurants: Restaurant[];
  remainingMacros: MacroSnapshot;
  mealWindow?: string;
};

export async function searchNearbyRestaurants(
  latitude: number,
  longitude: number,
  options?: { mealWindow?: string; radiusMiles?: number; serviceStyle?: ServiceStyle }
): Promise<FoodyFindsSearchResult> {
  try {
    const radiusMeters = options?.radiusMiles ? options.radiusMiles * 1609.34 : undefined;
    // Call backend endpoint that uses Gemini Flash
    const response = await api.analyzeFoodyFindsRestaurants(latitude, longitude, {
      mealWindow: options?.mealWindow,
      radiusMeters,
      serviceStyle: options?.serviceStyle,
    });

    const restaurants: Restaurant[] = response?.restaurants || [];
    const remainingMacros: MacroSnapshot = response?.meal_budget_macros || response?.budget_macros || response?.remaining_macros || response?.remainingMacros || {
      calories: 0,
      protein_g: 0,
      carbs_g: 0,
      fat_g: 0,
    };
    const mealWindow = response?.meal_window || response?.mealWindow || undefined;

    const maxDistance = options?.radiusMiles ?? 4;
    const nearbyRestaurants = restaurants.filter((restaurant) => restaurant.distance_miles <= maxDistance);

    // Limit to 20 results (backend sorts by match score)
    return {
      restaurants: nearbyRestaurants.slice(0, 20),
      remainingMacros,
      mealWindow,
    };
  } catch (error) {
    console.error('Error fetching restaurants:', error);
    return {
      restaurants: [],
      remainingMacros: { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0 },
    };
  }
}
