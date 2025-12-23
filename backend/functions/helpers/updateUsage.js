const { checkRateLimit, incrementUsage } = require('../../shared/middleware/rateLimiter');

/**
 * DB Helper: Check and update usage for rate limiting
 * Invoked by orchestrator Lambda (not directly by API Gateway)
 */
exports.handler = async (event) => {
  try {
    const { userId, feature, tier, action } = event;

    if (!userId || !feature) {
      return {
        success: false,
        error: 'Missing userId or feature',
      };
    }

    if (action === 'check') {
      const rateCheck = await checkRateLimit(userId, feature, tier || 'free');
      return {
        success: true,
        allowed: rateCheck.allowed,
        remaining: rateCheck.remaining,
        resetAt: rateCheck.resetAt,
      };
    } else if (action === 'increment') {
      await incrementUsage(userId, feature, tier || 'free');
      return {
        success: true,
      };
    } else {
      return {
        success: false,
        error: 'Invalid action. Use "check" or "increment"',
      };
    }
  } catch (error) {
    console.error('updateUsage error:', error);
    return {
      success: false,
      error: error.message,
    };
  }
};
