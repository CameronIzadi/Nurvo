const { LambdaClient, InvokeCommand } = require('@aws-sdk/client-lambda');
const { recommendRestaurantMenu } = require('../../shared/ai/geminiClient');
const { verifyToken, unauthorizedResponse } = require('../../shared/auth/verifyToken');
const { getTopRestaurant } = require('../../shared/middleware/foodyFindsCache');

const lambda = new LambdaClient({ region: process.env.AWS_REGION || 'us-east-1' });
const STAGE = process.env.STAGE || 'staging';
const RECOMMENDATION_TIMEOUT_MS = 12000;

const toNumber = (value) => {
  const numberValue = Number(value);
  return Number.isFinite(numberValue) ? numberValue : 0;
};

const withTimeout = (promise, ms) =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Recommendation timeout')), ms);
    promise
      .then((value) => {
        clearTimeout(timer);
        resolve(value);
      })
      .catch((error) => {
        clearTimeout(timer);
        reject(error);
      });
  });

const fallbackMenuByMeal = {
  breakfast: [
    {
      name: 'Veggie omelet + toast',
      description: 'Eggs with veggies and whole-grain toast',
      tags: ['Breakfast pick', 'Protein'],
    },
    {
      name: 'Greek yogurt parfait',
      description: 'Yogurt with berries and granola',
      tags: ['Breakfast pick', 'Balanced'],
    },
    {
      name: 'Avocado toast + egg',
      description: 'Avocado toast with a poached egg',
      tags: ['Breakfast pick', 'Healthy fats'],
    },
  ],
  lunch: [
    {
      name: 'Grilled chicken salad',
      description: 'Greens with grilled chicken and vinaigrette',
      tags: ['Lunch pick', 'Lean'],
    },
    {
      name: 'Turkey veggie wrap',
      description: 'Whole-grain wrap with turkey and veggies',
      tags: ['Lunch pick', 'Balanced'],
    },
    {
      name: 'Protein grain bowl',
      description: 'Lean protein, grains, and veggies',
      tags: ['Lunch pick', 'Balanced'],
    },
  ],
  dinner: [
    {
      name: 'Salmon with veggies',
      description: 'Baked salmon with roasted vegetables',
      tags: ['Dinner pick', 'Omega-3'],
    },
    {
      name: 'Lean steak plate',
      description: 'Lean steak with greens and potatoes',
      tags: ['Dinner pick', 'Protein'],
    },
    {
      name: 'Chicken grain bowl',
      description: 'Grilled chicken, grains, and veggies',
      tags: ['Dinner pick', 'Balanced'],
    },
  ],
  snack: [
    {
      name: 'Protein smoothie',
      description: 'Protein smoothie with fruit',
      tags: ['Snack pick', 'Quick'],
    },
    {
      name: 'Cottage cheese + berries',
      description: 'Cottage cheese with fresh berries',
      tags: ['Snack pick', 'High protein'],
    },
    {
      name: 'Nut butter toast',
      description: 'Whole-grain toast with nut butter',
      tags: ['Snack pick', 'Healthy fats'],
    },
  ],
};

const defaultMacroTargets = {
  breakfast: { calories: 400, protein_g: 25, carbs_g: 40, fat_g: 14 },
  lunch: { calories: 550, protein_g: 35, carbs_g: 50, fat_g: 18 },
  dinner: { calories: 600, protein_g: 40, carbs_g: 55, fat_g: 20 },
  snack: { calories: 250, protein_g: 15, carbs_g: 25, fat_g: 8 },
};

const getFallbackMenuItems = (mealWindow, remainingMacros, restaurantId) => {
  const windowKey = mealWindow && fallbackMenuByMeal[mealWindow] ? mealWindow : 'lunch';
  const defaults = defaultMacroTargets[windowKey];
  const base = {
    calories: toNumber(remainingMacros?.calories) || defaults.calories,
    protein_g: toNumber(remainingMacros?.protein_g) || defaults.protein_g,
    carbs_g: toNumber(remainingMacros?.carbs_g) || defaults.carbs_g,
    fat_g: toNumber(remainingMacros?.fat_g) || defaults.fat_g,
  };
  const multipliers = [0.45, 0.35, 0.3];

  return fallbackMenuByMeal[windowKey].map((item, index) => {
    const multiplier = multipliers[index] || 0.3;
    return {
      id: `${restaurantId}-fallback-${index + 1}`,
      name: item.name,
      description: item.description,
      calories: Math.max(0, Math.round(base.calories * multiplier)),
      protein_g: Math.max(0, Math.round(base.protein_g * multiplier)),
      carbs_g: Math.max(0, Math.round(base.carbs_g * multiplier)),
      fat_g: Math.max(0, Math.round(base.fat_g * multiplier)),
      match_score: 72,
      tags: item.tags,
    };
  });
};

/**
 * Orchestrator: Get menu recommendations for a restaurant using Gemini Flash
 * POST /foody-finds/restaurant-recommendations
 */
exports.handler = async (event, context) => {
  const headers = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
  };

  try {
    if (context) {
      context.callbackWaitsForEmptyEventLoop = false;
    }
    const { userId, error: authError } = verifyToken(event);
    if (authError || !userId) {
      return unauthorizedResponse(authError);
    }

    const body = JSON.parse(event.body || '{}');
    const { restaurant_id, restaurant_name, timezone_offset_minutes, meal_window } = body;

    if (!restaurant_id || !restaurant_name) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'restaurant_id and restaurant_name are required' }),
      };
    }

    const contextResult = await lambda.send(new InvokeCommand({
      FunctionName: `ophem-api-${STAGE}-getFoodyFindsContext`,
      InvocationType: 'RequestResponse',
      Payload: JSON.stringify({
        userId,
        timezone_offset_minutes: toNumber(timezone_offset_minutes),
        meal_window: meal_window,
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

    const topPlaceId = await getTopRestaurant(userId);
    if (!topPlaceId) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'Foody Finds top match not found. Run a search first.' }),
      };
    }

    if (topPlaceId !== restaurant_id) {
      return {
        statusCode: 403,
        headers,
        body: JSON.stringify({ error: 'Recommendations are only available for your top match.' }),
      };
    }

    const effectiveMealWindow = meal_window || contextResponse.mealWindow;
    const fallbackMenuItems = getFallbackMenuItems(
      effectiveMealWindow,
      contextResponse.remainingMacros,
      restaurant_id
    );

    let menuItems = [];
    try {
      menuItems = await withTimeout(
        recommendRestaurantMenu(restaurant_name, contextResponse, tier),
        RECOMMENDATION_TIMEOUT_MS
      );
    } catch (error) {
      console.warn('Menu recommendation failed:', error.message);
      menuItems = fallbackMenuItems;
    }

    if (!menuItems || menuItems.length === 0) {
      menuItems = fallbackMenuItems;
    }

    const normalizedItems = (menuItems || []).map((item, index) => ({
      id: item.id ? String(item.id) : `${restaurant_id}-${index + 1}`,
      name: item.name || 'Recommended Item',
      description: item.description || 'Suggested option tailored to your goals.',
      calories: toNumber(item.calories),
      protein_g: toNumber(item.protein_g),
      carbs_g: toNumber(item.carbs_g),
      fat_g: toNumber(item.fat_g),
      match_score: Math.max(0, Math.min(100, toNumber(item.match_score) || 0)),
      tags: Array.isArray(item.tags) ? item.tags.slice(0, 4) : [],
    })).slice(0, 3);

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        menu_items: normalizedItems,
      }),
    };
  } catch (error) {
    console.error('Foody Finds recommendations error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        error: 'Failed to generate recommendations',
        message: error.message,
      }),
    };
  }
};
