import { Restaurant, MacroSnapshot, PlaceResult } from '../types/foodyFinds';
import { api } from './api';

/**
 * Search for nearby restaurants using Gemini Flash AI analysis
 * Backend handles:
 * 1. Google Places API to find restaurants
 * 2. User profile context (remaining macros, allergies, conditions)
 * 3. Gemini Flash to analyze and score each restaurant
 * 4. Returns personalized recommendations
 */
export async function searchNearbyRestaurants(
  latitude: number,
  longitude: number,
  remainingMacros: MacroSnapshot
): Promise<Restaurant[]> {
  try {
    // Call backend endpoint that uses Gemini Flash
    const response = await api.analyzeFoodyFindsRestaurants(latitude, longitude);

    const restaurants: Restaurant[] = response?.restaurants || [];

    // Filter to only include restaurants within 4 miles
    const nearbyRestaurants = restaurants.filter((restaurant) => restaurant.distance_miles <= 4);

    // Limit to 20 results (backend sorts by match score)
    return nearbyRestaurants.slice(0, 20);
  } catch (error) {
    console.error('Error fetching restaurants:', error);
    return [];
  }
}

