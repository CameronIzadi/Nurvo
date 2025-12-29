const { LambdaClient, InvokeCommand } = require('@aws-sdk/client-lambda');
const { verifyToken, unauthorizedResponse } = require('../../shared/auth/verifyToken');
const { getUsageStats } = require('../../shared/middleware/rateLimiter');

const lambda = new LambdaClient({ region: process.env.AWS_REGION || 'us-east-1' });
const STAGE = process.env.STAGE || 'staging';

const getUserTier = async (userId, fallbackTier) => {
  if (fallbackTier) {
    return fallbackTier;
  }

  try {
    const result = await lambda.send(new InvokeCommand({
      FunctionName: `ophem-api-${STAGE}-getUserContext`,
      InvocationType: 'RequestResponse',
      Payload: JSON.stringify({ userId }),
    }));

    const response = JSON.parse(Buffer.from(result.Payload).toString());
    if (response?.user?.tier) {
      return response.user.tier;
    }
  } catch (error) {
    console.warn('getUsage tier lookup failed:', error.message);
  }

  return 'free';
};

/**
 * Get user's usage statistics
 * GET /user/usage
 */
exports.handler = async (event) => {
  const headers = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
  };

  try {
    const requestId = event.requestContext?.requestId;
    if (requestId) {
      console.log('Usage request', { requestId });
    }

    // Verify JWT token
    const { userId, tier: authTier, error: authError } = verifyToken(event);
    if (authError || !userId) {
      return unauthorizedResponse(authError);
    }
    if (requestId) {
      console.log('Usage auth ok', { requestId, userId });
    }

    const tier = await getUserTier(userId, authTier);
    const stats = await getUsageStats(userId, tier);
    const photosKey = tier === 'pro' ? 'photos_per_day' : 'photos_per_week';
    const photosUsed = stats[photosKey]?.used || 0;
    const foodyFindsUsed = stats.foody_finds_per_month?.used || 0;
    const photosResetAt = stats[photosKey]?.resetAt || null;
    const foodyFindsResetAt = stats.foody_finds_per_month?.resetAt || null;

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        usage: {
          photos_this_week: tier === 'pro' ? 0 : photosUsed,
          photos_today: tier === 'pro' ? photosUsed : 0,
          foody_finds_used: foodyFindsUsed,
          photos_reset_at: photosResetAt,
          foody_finds_reset_at: foodyFindsResetAt,
        },
      }),
    };
  } catch (error) {
    console.error('Get usage error', { code: 'GET_USAGE_FAILED' });

    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        error: 'Failed to get usage',
      }),
    };
  }
};
