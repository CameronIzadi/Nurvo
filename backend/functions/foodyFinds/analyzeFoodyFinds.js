const { LambdaClient, InvokeCommand } = require('@aws-sdk/client-lambda');
const crypto = require('crypto');
const { retrieveMenuText, analyzeMenuText } = require('../../shared/ai/vertexClient');
const { verifyToken, unauthorizedResponse } = require('../../shared/auth/verifyToken');
const { getMenuText, setMenuText, getRecResult, setRecResult } = require('../../shared/middleware/foodyFindsCache');

const lambda = new LambdaClient({ region: process.env.AWS_REGION || 'us-east-1' });
const STAGE = process.env.STAGE || 'staging';

const PLACES_API_BASE = 'https://places.googleapis.com/v1/places:searchNearby';
const DEFAULT_RADIUS_METERS = 5000;
const FIELD_MASK = [
  'places.id',
  'places.displayName',
  'places.types',
  'places.rating',
  'places.businessStatus',
  'places.location',
  'places.formattedAddress',
  'places.priceLevel',
].join(',');
const PLACE_DETAILS_BASE = 'https://places.googleapis.com/v1/places/';

const QUICK_BITE_TYPES = new Set([
  'fast_food_restaurant',
  'cafe',
  'bakery',
  'meal_takeaway',
  'meal_delivery',
]);

const SIT_DOWN_TYPES = new Set(['restaurant', 'bar']);

const NOISE_TYPES = new Set(['gas_station', 'convenience_store', 'liquor_store']);

const KEYWORD_BONUSES = ['salad', 'bowl', 'grill', 'health', 'fresh'];

const PRICE_LEVEL_MAP = {
  PRICE_LEVEL_FREE: 0,
  PRICE_LEVEL_INEXPENSIVE: 1,
  PRICE_LEVEL_MODERATE: 2,
  PRICE_LEVEL_EXPENSIVE: 3,
  PRICE_LEVEL_VERY_EXPENSIVE: 4,
};

const mapWithLimit = async (items, limit, mapper) => {
  if (!items.length) {
    return [];
  }

  const results = new Array(items.length);
  let index = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (index < items.length) {
      const current = index;
      index += 1;
      results[current] = await mapper(items[current], current);
    }
  });

  await Promise.all(workers);
  return results;
};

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

const normalizeServiceStyle = (value) => {
  if (value === 'quick_bite' || value === 'sit_down') {
    return value;
  }
  return null;
};

const hasMatchingType = (types, typeSet) =>
  Array.isArray(types) && types.some((type) => typeSet.has(type));

const getHeuristicScore = (place, serviceStyle) => {
  let score = 100;
  const types = place.types || [];

  if (serviceStyle === 'quick_bite' && hasMatchingType(types, QUICK_BITE_TYPES)) {
    score += 15;
  }
  if (serviceStyle === 'sit_down' && hasMatchingType(types, SIT_DOWN_TYPES)) {
    score += 15;
  }
  if (hasMatchingType(types, NOISE_TYPES)) {
    score -= 50;
  }

  const rating = toNumber(place.rating);
  if (rating && rating < 3.8) {
    score -= 20;
  }

  const name = (place.name || place.displayName?.text || place.displayName || '').toLowerCase();
  if (KEYWORD_BONUSES.some((keyword) => name.includes(keyword))) {
    score += 10;
  }

  return score;
};

const buildConstraintsHash = (constraints, restrictions, mealWindow) => {
  const payload = {
    constraints: constraints || {},
    restrictions: restrictions || [],
    meal_window: mealWindow || null,
  };
  return crypto.createHash('sha256').update(JSON.stringify(payload)).digest('hex').slice(0, 16);
};

const normalizePlace = (place, latitude, longitude) => {
  const lat = place.location?.latitude;
  const lng = place.location?.longitude;
  return {
    id: place.id,
    place_id: place.id,
    name: place.displayName?.text || place.displayName || 'Restaurant',
    cuisine: getCuisineType(place.types || []),
    distance_miles: Number.isFinite(lat) && Number.isFinite(lng)
      ? calculateDistance(latitude, longitude, lat, lng)
      : 0,
    price_level: PRICE_LEVEL_MAP[place.priceLevel] ?? 2,
    rating: toNumber(place.rating),
    address: place.formattedAddress || '',
    latitude: lat || latitude,
    longitude: lng || longitude,
    photo_reference: null,
    business_status: place.businessStatus || 'UNKNOWN',
    types: place.types || [],
  };
};

const buildFallbackRecommendation = (candidate) => ({
  place_id: candidate.place_id,
  match_score: Math.max(0, Math.min(100, Math.round(candidate.heuristic_score || 0))),
  recommended_item: 'View Menu',
  modification_instruction: null,
  estimated_macros: {
    calories: 0,
    protein: 0,
    fat: 0,
    carbs: 0,
  },
  reliability_label: 'LOW',
});

const fetchPhotoReference = async (placeId, apiKey) => {
  try {
    const response = await fetch(`${PLACE_DETAILS_BASE}${placeId}`, {
      method: 'GET',
      headers: {
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask': 'photos',
      },
    });

    if (!response.ok) {
      return null;
    }

    const data = await response.json();
    const photoName = data.photos?.[0]?.name;
    if (!photoName) {
      return null;
    }
    return photoName;
  } catch (error) {
    console.warn('Photo reference fetch failed:', error.message);
    return null;
  }
};

/**
 * Orchestrator: Analyze nearby restaurants using grounded menu retrieval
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
        action: 'checkAndIncrement',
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

    const placesResponse = await fetch(PLACES_API_BASE, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask': FIELD_MASK,
      },
      body: JSON.stringify({
        includedTypes: ['restaurant'],
        maxResultCount: 20,
        locationRestriction: {
          circle: {
            center: { latitude, longitude },
            radius,
          },
        },
      }),
    });

    if (!placesResponse.ok) {
      const errorText = await placesResponse.text();
      console.error('Places v1 error:', placesResponse.status, errorText);
      return {
        statusCode: 502,
        headers,
        body: JSON.stringify({ error: 'Failed to fetch nearby restaurants' }),
      };
    }

    const placesData = await placesResponse.json();
    const places = placesData.places || [];

    const candidates = places
      .map((place) => normalizePlace(place, latitude, longitude))
      .filter((place) => place.business_status === 'OPERATIONAL')
      .map((place) => ({
        ...place,
        heuristic_score: getHeuristicScore(place, serviceStyle),
      }))
      .sort((a, b) => b.heuristic_score - a.heuristic_score)
      .slice(0, 5);

    const constraints = contextResponse.constraints || {};
    const restrictions = contextResponse.user_preferences?.restrictions || [];
    const constraintsHash = buildConstraintsHash(constraints, restrictions, mealWindow);

    const menuCandidates = await mapWithLimit(
      candidates,
      3,
      async (candidate) => {
        const cachedText = await getMenuText(candidate.place_id, mealWindow);
        if (cachedText) {
          return { ...candidate, menu_text: cachedText };
        }

        try {
          const menuText = await retrieveMenuText({
            restaurantName: candidate.name,
            formattedAddress: candidate.address,
            mealType: mealWindow,
          });
          if (menuText) {
            await setMenuText(candidate.place_id, mealWindow, menuText);
          }
          return { ...candidate, menu_text: menuText || null };
        } catch (error) {
          console.warn('Menu retrieval failed:', error.message);
          return { ...candidate, menu_text: null };
        }
      }
    );

    const recommendations = await Promise.all(
      menuCandidates.map(async (candidate) => {
        const cachedRec = await getRecResult(candidate.place_id, constraintsHash);
        if (cachedRec) {
          return { candidate, rec: cachedRec };
        }

        try {
          const recList = await analyzeMenuText({
            menuText: candidate.menu_text,
            constraints,
            restrictions,
            placeId: candidate.place_id,
            restaurantName: candidate.name,
          });
          const rec = Array.isArray(recList) ? recList[0] : recList;
          if (rec) {
            await setRecResult(candidate.place_id, constraintsHash, rec);
          }
          return { candidate, rec };
        } catch (error) {
          console.warn('Menu analysis failed:', error.message);
          const fallback = buildFallbackRecommendation(candidate);
          return { candidate, rec: fallback };
        }
      })
    );

    let restaurants = recommendations
      .map(({ candidate, rec }) => {
        const { menu_text: menuText, heuristic_score: heuristicScore, business_status: status, ...rest } = candidate;
        const estimated = rec?.estimated_macros || {};
        const normalizedEstimated = {
          calories: toNumber(estimated.calories),
          protein: toNumber(estimated.protein ?? estimated.protein_g),
          fat: toNumber(estimated.fat ?? estimated.fat_g),
          carbs: toNumber(estimated.carbs ?? estimated.carbs_g),
        };
        return {
          ...rest,
          match_score: toNumber(rec?.match_score),
          recommended_item: rec?.recommended_item || 'View Menu',
          modification_instruction: rec?.modification_instruction || null,
          estimated_macros: normalizedEstimated,
          reliability_label: rec?.reliability_label || 'LOW',
        };
      })
      .sort((a, b) => b.match_score - a.match_score);

    const topForPhotos = restaurants.slice(0, 5);
    const photoMap = new Map();
    await mapWithLimit(
      topForPhotos,
      3,
      async (restaurant) => {
        const photoReference = await fetchPhotoReference(restaurant.place_id, apiKey);
        if (photoReference) {
          photoMap.set(restaurant.place_id, photoReference);
        }
      }
    );

    if (photoMap.size) {
      restaurants = restaurants.map((restaurant) => ({
        ...restaurant,
        photo_reference: photoMap.get(restaurant.place_id) || restaurant.photo_reference || null,
      }));
    }

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        restaurants,
        remaining_macros: contextResponse.remainingMacros,
        meal_budget_macros: contextResponse.mealBudget,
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
