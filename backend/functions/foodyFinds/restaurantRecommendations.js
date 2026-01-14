const { LambdaClient, InvokeCommand } = require('@aws-sdk/client-lambda');
const crypto = require('crypto');
const { retrieveMenuText, analyzeMenuText, parseMenuResponse } = require('../../shared/ai/vertexClient');
const { verifyToken, unauthorizedResponse } = require('../../shared/auth/verifyToken');
const { getMenuText, setMenuText, getRecResult, setRecResult } = require('../../shared/middleware/foodyFindsCache');

const lambda = new LambdaClient({ region: process.env.AWS_REGION || 'us-east-1' });
const STAGE = process.env.STAGE || 'staging';

const toNumber = (value) => {
  const numberValue = Number(value);
  return Number.isFinite(numberValue) ? numberValue : 0;
};

const buildConstraintsHash = (constraints, restrictions, mealWindow) => {
  const payload = {
    constraints: constraints || {},
    restrictions: restrictions || [],
    meal_window: mealWindow || null,
  };
  return crypto.createHash('sha256').update(JSON.stringify(payload)).digest('hex').slice(0, 16);
};

const buildFallbackRecommendation = (placeId) => ({
  place_id: placeId,
  match_score: 0,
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

const normalizeRecResult = (recResult, placeId) => {
  if (!recResult) return buildFallbackRecommendation(placeId);
  const estimated = recResult.estimated_macros || {};
  return {
    place_id: recResult.place_id || placeId,
    match_score: toNumber(recResult.match_score),
    recommended_item: recResult.recommended_item || 'View Menu',
    modification_instruction: recResult.modification_instruction || null,
    estimated_macros: {
      calories: toNumber(estimated.calories),
      protein: toNumber(estimated.protein ?? estimated.protein_g),
      fat: toNumber(estimated.fat ?? estimated.fat_g),
      carbs: toNumber(estimated.carbs ?? estimated.carbs_g),
    },
    reliability_label: recResult.reliability_label || 'LOW',
  };
};

/**
 * Orchestrator: Get recommendation for a restaurant using cached recs or grounding
 * POST /foody-finds/restaurant-recommendations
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
    const {
      restaurant_id,
      restaurant_name,
      formatted_address,
      timezone_offset_minutes,
      meal_window,
    } = body;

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

    const constraints = contextResponse.constraints || {};
    const restrictions = contextResponse.user_preferences?.restrictions || [];
    const effectiveMealWindow = meal_window || contextResponse.mealWindow || null;
    const constraintsHash = buildConstraintsHash(constraints, restrictions, effectiveMealWindow);

    const cachedRec = await getRecResult(restaurant_id, constraintsHash);
    if (cachedRec) {
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          success: true,
          rec_result: cachedRec,
          source: 'cache',
        }),
      };
    }

    let rawMenuText = await getMenuText(restaurant_id);
    let openingHours = null;

    if (!rawMenuText) {
      try {
        rawMenuText = await retrieveMenuText({
          restaurantName: restaurant_name,
          formattedAddress: formatted_address,
        });
        if (rawMenuText) {
          await setMenuText(restaurant_id, rawMenuText);
        }
      } catch (error) {
        console.warn('Menu retrieval failed:', error.message);
      }
    }

    // Parse menu response to extract menu text and opening hours
    const parsed = parseMenuResponse(rawMenuText);
    const menuText = parsed.menuText;
    openingHours = parsed.openingHours;

    let recResult;
    try {
      const recList = await analyzeMenuText({
        menuText,
        constraints,
        restrictions,
        placeId: restaurant_id,
        restaurantName: restaurant_name,
        mealType: effectiveMealWindow,
      });
      recResult = normalizeRecResult(Array.isArray(recList) ? recList[0] : recList, restaurant_id);
    } catch (error) {
      console.warn('Recommendation generation failed:', error.message);
      recResult = buildFallbackRecommendation(restaurant_id);
    }

    await setRecResult(restaurant_id, constraintsHash, recResult);

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        rec_result: recResult,
        opening_hours: openingHours,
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
