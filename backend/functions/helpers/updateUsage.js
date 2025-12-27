const { checkRateLimit, incrementUsage, checkAndIncrement } = require('../../shared/middleware/rateLimiter');

/**
 * DB Helper: Check and update usage for rate limiting
 * Invoked by orchestrator Lambda (not directly by API Gateway)
 *
 * Actions:
 * - check: Check rate limit without incrementing
 * - increment: Increment usage without checking
 * - checkAndIncrement: Check and increment in single operation (preferred)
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

    const userTier = tier || 'free';

    if (action === 'check') {
      const rateCheck = await checkRateLimit(userId, feature, userTier);
      return {
        success: true,
        allowed: rateCheck.allowed,
        remaining: rateCheck.remaining,
        resetAt: rateCheck.resetAt,
      };
    } else if (action === 'increment') {
      await incrementUsage(userId, feature, userTier);
      return { success: true };
    } else if (action === 'checkAndIncrement') {
      const result = await checkAndIncrement(userId, feature, userTier);
      return {
        success: true,
        allowed: result.allowed,
        remaining: result.remaining,
        resetAt: result.resetAt,
      };
    } else {
      return {
        success: false,
        error: 'Invalid action. Use "check", "increment", or "checkAndIncrement"',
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
