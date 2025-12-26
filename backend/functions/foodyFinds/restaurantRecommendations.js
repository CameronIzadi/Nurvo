const { LambdaClient, InvokeCommand } = require('@aws-sdk/client-lambda');
const { recommendRestaurantMenu } = require('../../shared/ai/geminiClient');
const { verifyToken, unauthorizedResponse } = require('../../shared/auth/verifyToken');
const { getTopRestaurant } = require('../../shared/middleware/foodyFindsCache');

const lambda = new LambdaClient({ region: process.env.AWS_REGION || 'us-east-1' });
const STAGE = process.env.STAGE || 'staging';

const toNumber = (value) => {
  const numberValue = Number(value);
  return Number.isFinite(numberValue) ? numberValue : 0;
};

/**
 * Orchestrator: Get menu recommendations for a restaurant using Gemini Flash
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
    const { restaurant_id, restaurant_name } = body;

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
      Payload: JSON.stringify({ userId }),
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

    let menuItems = [];
    try {
      menuItems = await recommendRestaurantMenu(restaurant_name, contextResponse, tier);
    } catch (error) {
      console.warn('Menu recommendation failed:', error.message);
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
    }));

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
