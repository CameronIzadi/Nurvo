const { analyzeFood } = require('../../shared/ai/geminiClient');
const { checkRateLimit, incrementUsage } = require('../../shared/middleware/rateLimiter');
const db = require('../../shared/db/client');

/**
 * Analyze food image and return nutritional information
 * POST /food/analyze
 */
exports.handler = async (event) => {
  const headers = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
  };

  try {
    // Parse request
    const body = JSON.parse(event.body);
    const { image } = body;

    if (!image) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'Image is required' }),
      };
    }

    // Get user from auth token
    // TODO: Implement proper JWT verification
    const userId = event.requestContext?.authorizer?.userId || 'test-user';

    // Get user tier
    const user = await db.query('SELECT tier FROM users WHERE id = $1', [userId]);
    const tier = user.rows[0]?.tier || 'free';

    // Check rate limit
    const rateCheck = await checkRateLimit(userId, 'photos', tier);
    if (!rateCheck.allowed) {
      return {
        statusCode: 429,
        headers,
        body: JSON.stringify({
          error: 'Rate limit exceeded',
          message: `You have used all your photo uploads. ${tier === 'free' ? 'Upgrade to Pro for more!' : 'Try again tomorrow.'}`,
          resetAt: rateCheck.resetAt,
        }),
      };
    }

    // Analyze the food image using Gemini
    const analysis = await analyzeFood(image, tier);

    // Increment usage counter
    await incrementUsage(userId, 'photos', tier);

    // Return the analysis
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        data: analysis,
        usage: {
          remaining: rateCheck.remaining - 1,
        },
      }),
    };
  } catch (error) {
    console.error('Error analyzing food:', error);

    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        error: 'Failed to analyze food image',
        message: error.message,
      }),
    };
  }
};
