const { LambdaClient, InvokeCommand } = require('@aws-sdk/client-lambda');
const { scoreRestaurants } = require('../../shared/ai/geminiClient');
const { verifyToken, unauthorizedResponse } = require('../../shared/auth/verifyToken');
const { setTopRestaurant } = require('../../shared/middleware/foodyFindsCache');

const lambda = new LambdaClient({ region: process.env.AWS_REGION || 'us-east-1' });
const STAGE = process.env.STAGE || 'staging';

const PLACES_API_BASE = 'https://maps.googleapis.com/maps/api/place/nearbysearch/json';
const DEFAULT_RADIUS_METERS = 5000;

const toNumber = (value) => {
  const numberValue = Number(value);
  return Number.isFinite(numberValue) ? numberValue : 0;
};

const calculateDistance = (lat1, lng1, lat2, lng2) => {
  const R = 3959; // miles
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

const getCuisineType = (types = []) => {
  const cuisineMap = {
    italian_restaurant: 'Italian',
    chinese_restaurant: 'Chinese',
    japanese_restaurant: 'Japanese',
    mexican_restaurant: 'Mexican',
    indian_restaurant: 'Indian',
    thai_restaurant: 'Thai',
    french_restaurant: 'French',
    american_restaurant: 'American',
    mediterranean_restaurant: 'Mediterranean',
    greek_restaurant: 'Greek',
    pizza_restaurant: 'Pizza',
    seafood_restaurant: 'Seafood',
    steak_house: 'Steakhouse',
    vegetarian_restaurant: 'Vegetarian',
    vegan_restaurant: 'Vegan',
    cafe: 'Cafe',
    bar: 'Bar & Grill',
  };

  for (const type of types) {
    if (cuisineMap[type]) {
      return cuisineMap[type];
    }
  }

  return 'Restaurant';
};

const QUICK_BITE_TYPES = new Set([
  'fast_food_restaurant',
  'meal_takeaway',
  'meal_delivery',
  'cafe',
  'bakery',
  'food_truck',
  'food',
]);

const SIT_DOWN_TYPES = new Set([
  'restaurant',
  'bar',
  'steak_house',
  'seafood_restaurant',
  'italian_restaurant',
  'mexican_restaurant',
  'japanese_restaurant',
  'chinese_restaurant',
  'indian_restaurant',
  'thai_restaurant',
  'french_restaurant',
  'mediterranean_restaurant',
  'greek_restaurant',
  'american_restaurant',
  'pizza_restaurant',
  'vegetarian_restaurant',
  'vegan_restaurant',
]);

const MEAL_WINDOW_TYPES = {
  breakfast: new Set(['cafe', 'bakery', 'meal_takeaway', 'fast_food_restaurant']),
  lunch: new Set(['restaurant', 'meal_takeaway', 'fast_food_restaurant', 'cafe']),
  dinner: new Set([
    'restaurant',
    'bar',
    'steak_house',
    'seafood_restaurant',
    'italian_restaurant',
    'mexican_restaurant',
    'japanese_restaurant',
    'chinese_restaurant',
    'indian_restaurant',
    'thai_restaurant',
    'french_restaurant',
    'mediterranean_restaurant',
    'greek_restaurant',
  ]),
  snack: new Set(['cafe', 'bakery', 'meal_takeaway', 'fast_food_restaurant']),
};

const normalizeServiceStyle = (value) => {
  if (value === 'quick_bite' || value === 'sit_down') {
    return value;
  }
  return null;
};

const hasMatchingType = (types, typeSet) =>
  Array.isArray(types) && types.some((type) => typeSet.has(type));

const filterByServiceStyle = (places, serviceStyle) => {
  if (!serviceStyle) return places;

  if (serviceStyle === 'quick_bite') {
    return places.filter((place) => hasMatchingType(place.types, QUICK_BITE_TYPES));
  }

  if (serviceStyle === 'sit_down') {
    return places.filter((place) => {
      const types = place.types || [];
      if (!hasMatchingType(types, SIT_DOWN_TYPES)) {
        return false;
      }
      return !hasMatchingType(types, QUICK_BITE_TYPES);
    });
  }

  return places;
};

const filterByMealWindow = (places, mealWindow) => {
  if (!mealWindow) return places;
  const preferredTypes = MEAL_WINDOW_TYPES[mealWindow];
  if (!preferredTypes) return places;
  return places.filter((place) => hasMatchingType(place.types, preferredTypes));
};

const filterPlacesForSearch = (places, mealWindow, serviceStyle) => {
  const byStyle = filterByServiceStyle(places, serviceStyle);
  const byStyleAndMeal = filterByMealWindow(byStyle, mealWindow);

  if (byStyleAndMeal.length) {
    return byStyleAndMeal;
  }

  if (byStyle.length) {
    return byStyle;
  }

  const byMeal = filterByMealWindow(places, mealWindow);
  if (byMeal.length) {
    return byMeal;
  }

  return places;
};

/**
 * Orchestrator: Analyze nearby restaurants using Gemini Flash
 * POST /foody-finds/analyze
 */
exports.handler = async (event) => {
  const headers = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
  };

  try {
    const { userId, error: authError } = verifyToken(event);
    if (authError || !userId) {
      return unauthorizedResponse(authError);
    }

    const body = JSON.parse(event.body || '{}');
    const latitude = toNumber(body.latitude);
    const longitude = toNumber(body.longitude);
    const timezoneOffsetMinutes = toNumber(body.timezone_offset_minutes);
    const mealWindow = body.meal_window;
    const serviceStyle = normalizeServiceStyle(body.service_style);
    const radius = toNumber(body.radius) || DEFAULT_RADIUS_METERS;

    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'latitude and longitude are required' }),
      };
    }

    const contextResult = await lambda.send(new InvokeCommand({
      FunctionName: `ophem-api-${STAGE}-getFoodyFindsContext`,
      InvocationType: 'RequestResponse',
      Payload: JSON.stringify({
        userId,
        timezone_offset_minutes: timezoneOffsetMinutes,
        meal_window: mealWindow,
      }),
    }));

    const contextResponse = JSON.parse(Buffer.from(contextResult.Payload).toString());
    if (!contextResponse.success) {
      return {
        statusCode: 404,
        headers,
        body: JSON.stringify({ error: contextResponse.error || 'User context not found' }),
      };
    }

    const tier = contextResponse.user?.tier || 'free';
    if (tier !== 'pro') {
      return {
        statusCode: 403,
        headers,
        body: JSON.stringify({ error: 'Foody Finds is a Pro feature' }),
      };
    }

    const rateCheckResult = await lambda.send(new InvokeCommand({
      FunctionName: `ophem-api-${STAGE}-updateUsage`,
      InvocationType: 'RequestResponse',
      Payload: JSON.stringify({
        userId,
        feature: 'foody_finds',
        tier,
        action: 'check',
      }),
    }));

    const rateCheck = JSON.parse(Buffer.from(rateCheckResult.Payload).toString());
    if (!rateCheck.allowed) {
      return {
        statusCode: 429,
        headers,
        body: JSON.stringify({
          error: 'Foody Finds rate limit exceeded',
          remaining: rateCheck.remaining,
          resetAt: rateCheck.resetAt,
        }),
      };
    }

    const apiKey = process.env.GOOGLE_PLACES_API_KEY;
    if (!apiKey) {
      return {
        statusCode: 500,
        headers,
        body: JSON.stringify({ error: 'Google Places API key is not configured' }),
      };
    }

    const url = new URL(PLACES_API_BASE);
    url.searchParams.set('location', `${latitude},${longitude}`);
    url.searchParams.set('radius', String(radius));
    url.searchParams.set('type', 'restaurant');
    url.searchParams.set('key', apiKey);

    const placesResponse = await fetch(url.toString());
    if (!placesResponse.ok) {
      const errorText = await placesResponse.text();
      console.error('Google Places API error:', placesResponse.status, errorText);
      return {
        statusCode: 502,
        headers,
        body: JSON.stringify({ error: 'Failed to fetch nearby restaurants' }),
      };
    }

    const placesData = await placesResponse.json();
    const places = placesData.results || [];
    const filteredPlaces = filterPlacesForSearch(places, mealWindow, serviceStyle);

    const restaurants = filteredPlaces.map((place) => {
      const distance = calculateDistance(
        latitude,
        longitude,
        place.geometry?.location?.lat,
        place.geometry?.location?.lng
      );
      const photoReference = place.photos?.[0]?.photo_reference;

      return {
        id: place.place_id,
        place_id: place.place_id,
        name: place.name,
        cuisine: getCuisineType(place.types || []),
        distance_miles: distance,
        price_level: place.price_level || 2,
        rating: place.rating || 0,
        address: place.vicinity || '',
        latitude: place.geometry?.location?.lat,
        longitude: place.geometry?.location?.lng,
        photo_reference: photoReference || null,
        match_score: 0,
      };
    });

    let scoredRestaurants = restaurants;

    try {
      const scored = await scoreRestaurants(restaurants.slice(0, 20), contextResponse, tier, {
        serviceStyle,
      });
      const scoreMap = new Map(scored.map((item) => [item.place_id, item]));
      scoredRestaurants = restaurants.map((restaurant) => {
        const scoreData = scoreMap.get(restaurant.place_id);
        const matchScore = toNumber(scoreData?.match_score);
        return {
          ...restaurant,
          match_score: Number.isFinite(matchScore) && matchScore >= 0 ? matchScore : 50,
          tags: scoreData?.tags || [],
          summary: scoreData?.summary || '',
        };
      });
    } catch (error) {
      console.warn('Gemini scoring failed, using defaults:', error.message);
      scoredRestaurants = restaurants.map((restaurant) => ({ ...restaurant, match_score: 50 }));
    }

    scoredRestaurants.sort((a, b) => b.match_score - a.match_score);

    if (scoredRestaurants.length > 0) {
      try {
        await setTopRestaurant(userId, scoredRestaurants[0].place_id);
      } catch (error) {
        console.warn('Foody Finds top match cache failed:', error.message);
      }
    }

    await lambda.send(new InvokeCommand({
      FunctionName: `ophem-api-${STAGE}-updateUsage`,
      InvocationType: 'Event',
      Payload: JSON.stringify({
        userId,
        feature: 'foody_finds',
        tier,
        action: 'increment',
      }),
    }));

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        restaurants: scoredRestaurants,
        remaining_macros: contextResponse.remainingMacros,
        meal_window: contextResponse.mealWindow,
      }),
    };
  } catch (error) {
    console.error('Foody Finds analyze error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        error: 'Failed to analyze restaurants',
        message: error.message,
      }),
    };
  }
};
