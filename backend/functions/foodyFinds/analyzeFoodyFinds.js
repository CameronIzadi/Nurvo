const { LambdaClient, InvokeCommand } = require('@aws-sdk/client-lambda');
const crypto = require('crypto');
const { retrieveMenuText, analyzeMenuText, parseMenuResponse } = require('../../shared/ai/vertexClient');
const { verifyToken, unauthorizedResponse } = require('../../shared/auth/verifyToken');
const { getMenuText, setMenuText, getRecResult, setRecResult } = require('../../shared/middleware/foodyFindsCache');

const lambda = new LambdaClient({ region: process.env.AWS_REGION || 'us-east-1' });
const STAGE = process.env.STAGE || 'staging';
const DEBUG = process.env.FOODY_FINDS_DEBUG === 'true';

const PLACES_API_BASE = 'https://places.googleapis.com/v1/places:searchNearby';
const DEFAULT_RADIUS_METERS = 8047; // 5 miles (default when user doesn't select)
const FIELD_MASK = [
  'places.id',
  'places.displayName',
  'places.types',
  'places.rating',
  'places.businessStatus',
  'places.location',
  'places.formattedAddress',
  'places.priceLevel',
  'places.photos', // Photo optimization - get photos in initial search
  'places.primaryType', // Tier 1: Eliminates type ambiguity
  'places.servesBreakfast', // Tier 1: Meal window detection
  'places.servesLunch', // Tier 1: Meal window detection
  'places.servesDinner', // Tier 1: Meal window detection
  'places.servesBrunch', // Tier 1: Meal window detection
  'places.reservable', // Tier 1: Service style detection (sit-down indicator)
  'places.takeout', // Tier 1: Service style detection (quick-bite indicator)
].join(',');
const PLACE_DETAILS_BASE = 'https://places.googleapis.com/v1/places/';

const QUICK_BITE_TYPES = new Set([
  'fast_food_restaurant',
  'cafe',
  'bakery',
  'meal_takeaway',
  'meal_delivery',
  'sandwich_shop',
]);

// Types to request from Google Places for quick-bite searches
// Note: 'restaurant' removed - Google over-prioritizes it and returns sit-down places
// Note: 'bakery' removed - it pulls in grocery stores with bakery sections
const QUICK_BITE_SEARCH_TYPES = [
  'fast_food_restaurant',
  'cafe',
  'meal_takeaway',
  'sandwich_shop',
];

// Types to request from Google Places for sit-down searches
const SIT_DOWN_SEARCH_TYPES = [
  'restaurant',
  'bar',
];

const SIT_DOWN_TYPES = new Set(['restaurant', 'bar']);

// Types that are unambiguously sit-down/slow service
const STRICT_SIT_DOWN_TYPES = new Set(['steak_house', 'bar', 'fine_dining_restaurant', 'vineyard', 'winery']);

// Breakfast-friendly food types
const BREAKFAST_FOOD_TYPES = [
  'restaurant',
  'cafe',
  'bakery',
  'coffee_shop',
  'breakfast_restaurant',
  'brunch_restaurant',
  'bagel_shop',
  'deli',
  'sandwich_shop',
  'fast_food_restaurant',
  'american_restaurant',
  'hamburger_restaurant',
  'meal_takeaway',
  'meal_delivery',
];

// Lunch/Dinner food types (comprehensive)
const ALL_FOOD_TYPES = [
  // General
  'restaurant',
  'cafe',
  'bakery',
  'coffee_shop',
  'meal_takeaway',
  'meal_delivery',
  'food_court',

  // Breakfast/Quick Service
  'breakfast_restaurant',
  'brunch_restaurant',
  'bagel_shop',
  'deli',
  'sandwich_shop',
  'fast_food_restaurant',

  // Cuisine Types
  'american_restaurant',
  'hamburger_restaurant',
  'pizza_restaurant',
  'mexican_restaurant',
  'italian_restaurant',
  'chinese_restaurant',
  'japanese_restaurant',
  'sushi_restaurant',
  'ramen_restaurant',
  'indian_restaurant',
  'thai_restaurant',
  'vietnamese_restaurant',
  'korean_restaurant',
  'french_restaurant',
  'greek_restaurant',
  'mediterranean_restaurant',
  'middle_eastern_restaurant',

  // Specialty
  'steak_house',
  'seafood_restaurant',
  'barbecue_restaurant',
  'buffet_restaurant',
  'fine_dining_restaurant',
  'bar',
];

// Convenience stores get penalized UNLESS they also have fast_food_restaurant (e.g., Wawa)
const CONVENIENCE_STORE_TYPE = 'convenience_store';

const BREAKFAST_TYPES = new Set([
  'cafe',
  'bakery',
  'breakfast_restaurant',
  'coffee_shop',
  'brunch_restaurant',
  'diner',
]);

const LUNCH_TYPES = new Set([
  'restaurant',
  'fast_food_restaurant',
  'sandwich_shop',
  'cafe',
  'deli',
]);

const DINNER_TYPES = new Set([
  'restaurant',
  'bar',
  'fine_dining_restaurant',
  'steak_house',
  'seafood_restaurant',
]);

// Restaurant types inappropriate for breakfast (noise types already filtered at API level)
const BREAKFAST_UNLIKELY = new Set([
  'bar',
  'night_club',
  'fine_dining_restaurant',
  'steak_house',
  'seafood_restaurant',
  'buffet_restaurant',
  'ramen_restaurant',
  'japanese_restaurant',
  'chinese_restaurant',
  'asian_restaurant',
  'italian_restaurant',
  'french_restaurant', // Added
  'mexican_restaurant', // Added
  'greek_restaurant', // Added
  'indian_restaurant', // Added
  'thai_restaurant', // Added
  'korean_restaurant', // Added
  'vietnamese_restaurant', // Added
  'pizza_restaurant', // Added
  'sushi_restaurant', // Added
]);

// Name-based service style indicators
const SIT_DOWN_NAME_KEYWORDS = ['grill', 'steakhouse', 'steak house', 'bistro', 'tavern', 'house', 'chophouse', 'restaurant & bar'];
const QUICK_BITE_NAME_KEYWORDS = ['express', 'to go', 'market', 'deli', 'grab', 'quick'];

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

const getFallbackReason = (restaurant) => {
  const parts = [];

  // Rating
  if (restaurant.rating >= 4.5) {
    parts.push(`Highly rated (${restaurant.rating}★)`);
  } else if (restaurant.rating >= 4.0) {
    parts.push(`Well rated (${restaurant.rating}★)`);
  }

  // Cuisine/type
  const cuisine = restaurant.cuisine;
  if (cuisine && cuisine !== 'Restaurant') {
    parts.push(cuisine.toLowerCase());
  }

  // Service style hint from types
  const types = restaurant.types || [];
  if (types.includes('fast_food_restaurant')) {
    parts.push('fast-casual');
  } else if (types.includes('cafe')) {
    parts.push('cafe');
  } else if (types.includes('sandwich_shop') || types.includes('deli')) {
    parts.push('deli');
  }

  // Distance
  if (restaurant.distance_miles <= 1) {
    parts.push('very close by');
  } else if (restaurant.distance_miles <= 2) {
    parts.push('nearby');
  }

  if (parts.length === 0) {
    return 'Popular spot in your area';
  }

  // Capitalize first letter and join
  const reason = parts.join(' ');
  return reason.charAt(0).toUpperCase() + reason.slice(1);
};

const normalizeServiceStyle = (value) => {
  if (value === 'quick_bite' || value === 'sit_down') {
    return value;
  }
  return null;
};

const hasMatchingType = (types, typeSet) =>
  Array.isArray(types) && types.some((type) => typeSet.has(type));

const getHeuristicScore = (place, serviceStyle, mealWindow) => {
  let score = 100;
  const types = place.types || [];
  const hasType = (type) => types.includes(type);
  const primaryType = place.primary_type;

  // === FILTER NOISE PRIMARY TYPES ===
  // Even if they have secondary food types (bakery, deli), exclude if primary type is non-food
  const NOISE_PRIMARY_TYPES = new Set([
    'grocery_store', 'supermarket', 'gas_station', 'movie_theater',
    'convenience_store', 'liquor_store', 'store', 'market',
    'department_store', 'shopping_mall', 'wholesaler',
  ]);

  if (primaryType && NOISE_PRIMARY_TYPES.has(primaryType)) {
    return 0; // Disqualify immediately
  }

  // === TIER 1 ATMOSPHERE: Meal Window Scoring ===
  // BUG FIX #2: Check toxic types FIRST, even if servesBreakfast is true
  if (mealWindow === 'breakfast') {
    // FIRST: Check if it's an inappropriate type (bar, steakhouse, etc.)
    const isToxicType = hasMatchingType(types, BREAKFAST_UNLIKELY) ||
      (primaryType && BREAKFAST_UNLIKELY.has(primaryType));

    if (isToxicType) {
      // It's a toxic type for breakfast
      if (place.serves_breakfast !== true) {
        // Definite disqualification - toxic type + no confirmed breakfast service
        return 0;
      }
      // It's toxic BUT Google confirms it serves breakfast (e.g., bar with weekend brunch)
      // Heavy penalty but don't eliminate completely
      score -= 50;
    }

    // THEN: Apply servesBreakfast bonuses/penalties
    if (place.serves_breakfast === false) {
      // Google definitively says no breakfast
      return 0;
    }
    if (place.serves_breakfast === true) {
      // Confirmed breakfast service (already penalized if toxic type above)
      score += 30;
    } else if (hasMatchingType(types, BREAKFAST_TYPES)) {
      // Fallback bonus when no atmosphere data
      score += 20;
    }
  } else if (mealWindow === 'lunch') {
    if (place.serves_lunch === true) {
      score += 15;
    } else if (hasMatchingType(types, LUNCH_TYPES)) {
      score += 10;
    }
  } else if (mealWindow === 'dinner') {
    if (place.serves_dinner === true) {
      score += 15;
    } else if (hasMatchingType(types, DINNER_TYPES)) {
      score += 10;
    }
  }

  // === TIER 1 ATMOSPHERE: Service Style Scoring ===
  // Use reservable/takeout instead of name-based guessing
  if (serviceStyle === 'quick_bite') {
    // TIER 1: Use Google's atmosphere data (reservable = sit-down, takeout = quick-bite)
    if (place.reservable === true) {
      // Definitive sit-down indicator (takes reservations)
      score -= 40;
    }
    if (place.takeout === true) {
      // Strong quick-bite indicator
      score += 30;
    }

    // TIER 1: Use primaryType for cleaner detection
    if (primaryType && QUICK_BITE_TYPES.has(primaryType)) {
      score += 25;
    } else if (primaryType && STRICT_SIT_DOWN_TYPES.has(primaryType)) {
      score -= 30;
    } else {
      // Fallback to type array checking
      const hasExplicitQuickBiteType = hasType('fast_food_restaurant') ||
        hasType('sandwich_shop') || hasType('cafe') || hasType('meal_delivery');

      const isFakeBakery = hasType('bakery') && hasType('restaurant') &&
        (hasType('dessert_restaurant') || hasType('dessert_shop') ||
         (hasType('meal_takeaway') && !hasExplicitQuickBiteType));

      if (isFakeBakery) {
        score += 0;
      } else if (hasMatchingType(types, QUICK_BITE_TYPES)) {
        score += 25;
      }

      if (hasType('restaurant') && !hasMatchingType(types, QUICK_BITE_TYPES) && !hasExplicitQuickBiteType) {
        score -= 15;
      }

      if (hasMatchingType(types, STRICT_SIT_DOWN_TYPES)) {
        score -= 30;
      }
    }

    // Name-based fallback (only if no atmosphere data)
    if (place.reservable === null && place.takeout === null) {
      const name = (place.name || place.displayName?.text || place.displayName || '').toLowerCase();
      if (SIT_DOWN_NAME_KEYWORDS.some((keyword) => name.includes(keyword))) {
        score -= 20;
      }
      if (QUICK_BITE_NAME_KEYWORDS.some((keyword) => name.includes(keyword))) {
        score += 20;
      }
    }

    // Penalize expensive places for quick bites
    if (place.price_level >= 3) {
      score -= 20;
    }
  }

  if (serviceStyle === 'sit_down') {
    // TIER 1: Use reservable as strong sit-down indicator
    if (place.reservable === true) {
      score += 30;
    }
    if (place.takeout === false) {
      // No takeout = likely full-service
      score += 15;
    }

    // Fallback to type-based scoring
    if (primaryType && SIT_DOWN_TYPES.has(primaryType)) {
      score += 20;
    } else if (hasMatchingType(types, SIT_DOWN_TYPES)) {
      score += 20;
    }
  }

  // Convenience store penalty - but NOT if it serves food (Wawa, 7-Eleven with food)
  // Note: Noise types (movie_theater, golf_course, etc.) are now filtered at API level via excludedTypes
  const servesFood = hasType('fast_food_restaurant') || hasType('meal_takeaway') || hasType('sandwich_shop');
  if (hasType(CONVENIENCE_STORE_TYPE) && !servesFood) {
    score -= 50;
  }

  const rating = toNumber(place.rating);
  if (rating && rating < 3.8) {
    score -= 10;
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

  // Extract photo references from photos array (Google Places API v1)
  // Store up to 5 photo references for carousel support
  const photoReferences = (place.photos || [])
    .slice(0, 5)
    .map((p) => p.name)
    .filter(Boolean);
  const photoReference = photoReferences[0] || null;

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
    photo_reference: photoReference,
    photo_references: photoReferences, // Array for carousel
    business_status: place.businessStatus || 'UNKNOWN',
    types: place.types || [],
    // Tier 1 Atmosphere Fields
    primary_type: place.primaryType || null,
    serves_breakfast: place.servesBreakfast ?? null,
    serves_lunch: place.servesLunch ?? null,
    serves_dinner: place.servesDinner ?? null,
    serves_brunch: place.servesBrunch ?? null,
    reservable: place.reservable ?? null,
    takeout: place.takeout ?? null,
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

    // === Use meal-specific includedTypes ===
    // For breakfast: Only breakfast-friendly types (no conflicts)
    // For lunch/dinner: All food types
    let includedTypes;
    let excludedTypes = [];

    if (mealWindow === 'breakfast') {
      includedTypes = BREAKFAST_FOOD_TYPES; // ~15 breakfast-friendly types
      // Add a few more exclusions that aren't cuisines
      excludedTypes = [
        'banquet_hall',
        'dessert_restaurant',
        'ice_cream_shop',
        'wedding_venue',
      ];
    } else if (mealWindow === 'lunch') {
      includedTypes = ALL_FOOD_TYPES; // ~35 types
      // Exclude breakfast-only places for lunch
      excludedTypes = [];
    } else if (mealWindow === 'dinner') {
      // Filter out breakfast-only places for dinner (can't use excludedTypes if type is in includedTypes)
      includedTypes = ALL_FOOD_TYPES.filter(t => t !== 'breakfast_restaurant');
      excludedTypes = [];
    } else {
      // Default fallback
      includedTypes = ALL_FOOD_TYPES;
      excludedTypes = [];
    }

    // === SINGLE SEARCH: Get 20 places ===
    const searchParams = {
      includedTypes: includedTypes,
      excludedTypes: excludedTypes.length > 0 ? excludedTypes : undefined,
      maxResultCount: 20,
      locationRestriction: {
        circle: {
          center: { latitude, longitude },
          radius,
        },
      },
    };

    const placesResponse = await fetch(PLACES_API_BASE, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask': FIELD_MASK,
      },
      body: JSON.stringify(searchParams),
    });

    if (!placesResponse.ok) {
      const errorText = await placesResponse.text();
      console.error('Places API error:', placesResponse.status, errorText);
      return {
        statusCode: 502,
        headers,
        body: JSON.stringify({ error: 'Failed to fetch nearby restaurants' }),
      };
    }

    const placesData = await placesResponse.json();
    const places = placesData.places || [];

    // Diagnostic logging for Google Places results
    if (DEBUG) {
      console.log('=== FOODY FINDS DIAGNOSTIC ===');
      console.log('FIELD_MASK used:', FIELD_MASK);
      console.log('Search params:', {
        serviceStyle,
        mealWindow,
        radius,
        includedTypesCount: includedTypes.length,
        excludedTypesCount: excludedTypes.length,
        totalTypes: includedTypes.length + excludedTypes.length,
      });
      console.log('Google Places returned:', places.length, 'restaurants');

      // Log first place with ALL fields to see what Google is returning
      if (places.length > 0) {
        console.log('=== SAMPLE PLACE (ALL FIELDS) ===');
        console.log(JSON.stringify(places[0], null, 2));
      }

      places.forEach((place, i) => {
        console.log(`[${i}] ${place.displayName?.text}`, {
          types: place.types?.slice(0, 5),
          priceLevel: place.priceLevel,
          rating: place.rating,
          // NEW: Log atmosphere fields
          primaryType: place.primaryType,
          servesBreakfast: place.servesBreakfast,
          reservable: place.reservable,
          takeout: place.takeout,
          hasPhotos: !!place.photos?.length,
        });
      });
    }

    // Score all candidates and log before selecting top 8
    const allScored = places
      .map((place) => normalizePlace(place, latitude, longitude))
      .filter((place) => place.business_status === 'OPERATIONAL')
      .map((place) => ({
        ...place,
        heuristic_score: getHeuristicScore(place, serviceStyle, mealWindow),
      }))
      .sort((a, b) => b.heuristic_score - a.heuristic_score);

    if (DEBUG) {
      console.log('=== HEURISTIC SCORES (all candidates) ===');
      allScored.forEach((c, i) => {
        console.log(`[${i}] ${c.name}: ${c.heuristic_score} pts`, {
          types: c.types?.slice(0, 4),
          price_level: c.price_level,
          rating: c.rating,
        });
      });
    }

    // Dedupe by restaurant name (keep highest scoring location of each chain)
    const seenNames = new Set();
    const dedupedCandidates = [];
    for (const candidate of allScored) {
      const normalizedName = candidate.name.toLowerCase().trim();
      if (!seenNames.has(normalizedName)) {
        seenNames.add(normalizedName);
        dedupedCandidates.push(candidate);
      }
    }

    // BUG FIX #1: Filter out disqualified restaurants (score = 0) before taking top 10
    // Only show restaurants that passed heuristic validation
    const candidates = dedupedCandidates
      .filter((c) => c.heuristic_score > 0)
      .slice(0, 10);

    if (DEBUG) {
      console.log('=== TOP 10 SELECTED ===', candidates.map((c) => `${c.name} (${c.heuristic_score})`));
    }

    const constraints = contextResponse.constraints || {};
    const restrictions = contextResponse.user_preferences?.restrictions || [];
    const constraintsHash = buildConstraintsHash(constraints, restrictions, mealWindow);

    // Split candidates: process top 3 fully, return remaining 7 as basic info
    const top3Candidates = candidates.slice(0, 3);
    const remaining7Candidates = candidates.slice(3, 10);

    const menuCandidates = await mapWithLimit(
      top3Candidates,
      3,
      async (candidate) => {
        const cachedText = await getMenuText(candidate.place_id);
        if (cachedText) {
          // Parse cached text for hours (may have been stored in new format)
          const parsed = parseMenuResponse(cachedText);
          return {
            ...candidate,
            menu_text: parsed.menuText || cachedText,
            opening_hours: parsed.openingHours,
          };
        }

        // Try to retrieve menu with one retry on failure
        let rawMenuText = null;
        for (let attempt = 1; attempt <= 2; attempt++) {
          try {
            rawMenuText = await retrieveMenuText({
              restaurantName: candidate.name,
              formattedAddress: candidate.address,
            });
            if (rawMenuText) {
              await setMenuText(candidate.place_id, rawMenuText);
              break;
            }
            if (attempt === 1) {
              console.log(`Menu retrieval empty for ${candidate.name}, retrying...`);
            }
          } catch (error) {
            if (attempt === 1) {
              console.log(`Menu retrieval failed for ${candidate.name}, retrying...`);
            } else {
              console.warn('Menu retrieval failed after retry:', error.message);
            }
          }
        }

        // Parse the raw response to extract menu and hours
        const parsed = parseMenuResponse(rawMenuText);
        return {
          ...candidate,
          menu_text: parsed.menuText,
          opening_hours: parsed.openingHours,
        };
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
            serviceStyle,
            mealType: mealWindow,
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

    if (DEBUG) {
      console.log('=== AI MATCH SCORES ===');
      recommendations.forEach(({ candidate, rec }) => {
        console.log(`${candidate.name}: ${rec?.match_score ?? 'N/A'}% match`, {
          recommended_item: rec?.recommended_item,
          reliability: rec?.reliability_label,
        });
      });
    }

    // Transform top 3 recommendations into restaurant objects
    const completeRestaurants = recommendations
      .map(({ candidate, rec }) => {
        const {
          menu_text: menuText,
          heuristic_score: heuristicScore,
          business_status: status,
          opening_hours: openingHours,
          ...rest
        } = candidate;
        const estimated = rec?.estimated_macros || {};
        const normalizedEstimated = {
          calories: toNumber(estimated.calories),
          protein: toNumber(estimated.protein ?? estimated.protein_g),
          fat: toNumber(estimated.fat ?? estimated.fat_g),
          carbs: toNumber(estimated.carbs ?? estimated.carbs_g),
        };
        const recommendedItem = rec?.recommended_item || 'View Menu';
        const reliabilityLabel = rec?.reliability_label || 'LOW';

        // Add fallback info when recommendation not found
        const needsFallback = recommendedItem === 'View Menu' || reliabilityLabel === 'LOW';
        const menuSearchUrl = needsFallback
          ? `https://www.google.com/search?q=${encodeURIComponent(candidate.name + ' menu')}`
          : null;
        const fallbackReason = needsFallback ? getFallbackReason(candidate) : null;

        return {
          ...rest,
          match_score: toNumber(rec?.match_score),
          recommended_item: recommendedItem,
          modification_instruction: rec?.modification_instruction || null,
          estimated_macros: normalizedEstimated,
          reliability_label: reliabilityLabel,
          menu_search_url: menuSearchUrl,
          fallback_reason: fallbackReason,
          opening_hours: openingHours || null,
        };
      })
      .sort((a, b) => b.match_score - a.match_score);

    // Create basic restaurant objects for remaining 7 (to be loaded progressively)
    const basicRestaurants = remaining7Candidates.map((candidate) => {
      const { menu_text: menuText, heuristic_score: heuristicScore, business_status: status, ...rest } = candidate;
      return {
        ...rest,
        match_score: 0,
        recommended_item: null,
        modification_instruction: null,
        estimated_macros: { calories: 0, protein: 0, fat: 0, carbs: 0 },
        reliability_label: null,
        needs_recommendation: true,
        fallback_reason: getFallbackReason(candidate),
        opening_hours: null, // Will be populated during progressive load
      };
    });

    // Merge complete (top 3) and basic (remaining 5) restaurants
    const restaurants = [...completeRestaurants, ...basicRestaurants];

    // Photo references are now included from initial search (no additional API calls needed)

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
