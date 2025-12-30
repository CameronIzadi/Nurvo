const AWS = require('aws-sdk');
const dynamodb = new AWS.DynamoDB.DocumentClient();

const TABLE_NAME = `ophem-rate-limits-${process.env.STAGE || 'staging'}`;

const RATE_LIMITS = {
  free: {
    photos_per_week: 5,
    foody_finds_per_month: 0,
  },
  pro: {
    photos_per_day: 5,
    foody_finds_per_month: 15,
  },
};

const PERIODS = {
  photos_per_week: 7 * 24 * 60 * 60 * 1000,  // 7 days
  photos_per_day: 24 * 60 * 60 * 1000,       // 1 day
  foody_finds_per_month: 30 * 24 * 60 * 60 * 1000, // 30 days
};

/**
 * Check if user has exceeded rate limit for a feature
 * @param {string} userId
 * @param {string} feature - e.g., 'photos_per_week', 'foody_finds_per_month'
 * @param {string} tier - 'free' or 'pro'
 * @returns {Promise<{allowed: boolean, remaining: number, resetAt: number}>}
 */
async function checkRateLimit(userId, feature, tier) {
  const now = Date.now();
  const tierKey = tier === 'pro' ? 'pro' : 'free';

  // Adjust feature name based on tier
  let featureKey = feature;
  if (feature === 'photos' && tierKey === 'pro') {
    featureKey = 'photos_per_day';
  } else if (feature === 'photos') {
    featureKey = 'photos_per_week';
  } else if (feature === 'foody_finds') {
    featureKey = 'foody_finds_per_month';
  }

  const limit = RATE_LIMITS[tierKey][featureKey];
  const period = PERIODS[featureKey];

  if (limit === undefined || period === undefined) {
    return { allowed: true, remaining: Infinity, resetAt: null };
  }

  // Unlimited
  if (limit === Infinity) {
    return { allowed: true, remaining: Infinity, resetAt: null };
  }

  try {
    const result = await dynamodb.get({
      TableName: TABLE_NAME,
      Key: { userId, feature: featureKey },
    }).promise();

    let usage = result.Item || { count: 0, resetAt: now + period };

    // Reset if period expired
    if (period !== Infinity && now > usage.resetAt) {
      usage = { count: 0, resetAt: now + period };
    }

    const remaining = Math.max(0, limit - usage.count);

    return {
      allowed: usage.count < limit,
      remaining,
      resetAt: usage.resetAt,
    };
  } catch (error) {
    console.error('Rate limit check error:', error);
    // Fail open - allow the request but log the error
    return { allowed: true, remaining: limit, resetAt: null };
  }
}

/**
 * Increment usage counter for a feature
 */
async function incrementUsage(userId, feature, tier) {
  const now = Date.now();
  const tierKey = tier === 'pro' ? 'pro' : 'free';

  let featureKey = feature;
  if (feature === 'photos' && tierKey === 'pro') {
    featureKey = 'photos_per_day';
  } else if (feature === 'photos') {
    featureKey = 'photos_per_week';
  } else if (feature === 'foody_finds') {
    featureKey = 'foody_finds_per_month';
  }

  const period = PERIODS[featureKey];

  if (period === undefined) {
    return { count: 0, resetAt: now + 24 * 60 * 60 * 1000 };
  }

  try {
    // Get current usage
    const result = await dynamodb.get({
      TableName: TABLE_NAME,
      Key: { userId, feature: featureKey },
    }).promise();

    let usage = result.Item || { count: 0, resetAt: now + period };

    // Reset if period expired
    if (period !== Infinity && now > usage.resetAt) {
      usage = { count: 0, resetAt: now + period };
    }

    // Increment
    usage.count += 1;

    // Save
    await dynamodb.put({
      TableName: TABLE_NAME,
      Item: { userId, feature: featureKey, ...usage },
    }).promise();

    return usage;
  } catch (error) {
    console.error('Rate limit increment error:', error);
    throw error;
  }
}

/**
 * Get all usage stats for a user
 */
async function getUsageStats(userId, tier) {
  const now = Date.now();
  const tierKey = tier === 'pro' ? 'pro' : 'free';
  const features = Object.keys(RATE_LIMITS[tierKey]);

  const stats = {};

  for (const feature of features) {
    const period = PERIODS[feature];
    const limit = RATE_LIMITS[tierKey][feature];

    try {
      const result = await dynamodb.get({
        TableName: TABLE_NAME,
        Key: { userId, feature },
      }).promise();

      let usage = result.Item || { count: 0, resetAt: now + period };

      // Reset count if period expired (consistent with checkAndIncrement)
      if (period && period !== Infinity && usage.resetAt && now > usage.resetAt) {
        usage = { count: 0, resetAt: now + period };
      }

      stats[feature] = {
        used: usage.count,
        limit,
        remaining: Math.max(0, limit - usage.count),
        resetAt: usage.resetAt,
      };
    } catch (error) {
      console.error('getUsageStats error for', feature, ':', error.message);
      stats[feature] = {
        used: 0,
        limit,
        remaining: limit,
        resetAt: null,
      };
    }
  }

  return stats;
}

/**
 * Check rate limit and increment in a single operation (reduces latency)
 * @returns {Promise<{allowed: boolean, remaining: number, resetAt: number}>}
 */
async function checkAndIncrement(userId, feature, tier) {
  const now = Date.now();
  const tierKey = tier === 'pro' ? 'pro' : 'free';

  let featureKey = feature;
  if (feature === 'photos' && tierKey === 'pro') {
    featureKey = 'photos_per_day';
  } else if (feature === 'photos') {
    featureKey = 'photos_per_week';
  } else if (feature === 'foody_finds') {
    featureKey = 'foody_finds_per_month';
  }

  const limit = RATE_LIMITS[tierKey][featureKey];
  const period = PERIODS[featureKey];

  if (limit === undefined || period === undefined) {
    return { allowed: true, remaining: Infinity, resetAt: null };
  }

  if (limit === Infinity) {
    return { allowed: true, remaining: Infinity, resetAt: null };
  }

  if (limit === 0) {
    return { allowed: false, remaining: 0, resetAt: null };
  }

  try {
    const result = await dynamodb.get({
      TableName: TABLE_NAME,
      Key: { userId, feature: featureKey },
    }).promise();

    let usage = result.Item || { count: 0, resetAt: now + period };

    // Reset if period expired
    if (period !== Infinity && now > usage.resetAt) {
      usage = { count: 0, resetAt: now + period };
    }

    if (usage.count >= limit) {
      return {
        allowed: false,
        remaining: 0,
        resetAt: usage.resetAt,
      };
    }

    // Increment and save
    usage.count += 1;
    await dynamodb.put({
      TableName: TABLE_NAME,
      Item: { userId, feature: featureKey, ...usage },
    }).promise();

    return {
      allowed: true,
      remaining: Math.max(0, limit - usage.count),
      resetAt: usage.resetAt,
    };
  } catch (error) {
    console.error('Rate limit check+increment error:', error);
    // Fail open
    return { allowed: true, remaining: limit, resetAt: null };
  }
}

module.exports = {
  checkRateLimit,
  incrementUsage,
  checkAndIncrement,
  getUsageStats,
  RATE_LIMITS,
};
