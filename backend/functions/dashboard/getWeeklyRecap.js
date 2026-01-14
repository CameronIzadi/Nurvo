const { LambdaClient, InvokeCommand } = require('@aws-sdk/client-lambda');
const AWS = require('aws-sdk');
const { verifyToken, unauthorizedResponse } = require('../../shared/auth/verifyToken');
const { generateWeeklyRecap } = require('../../shared/ai/geminiClient');
const { getWeeklyRecap, setWeeklyRecap } = require('../../shared/middleware/weeklyRecapCache');

const lambda = new LambdaClient({ region: process.env.AWS_REGION || 'us-east-1' });
const STAGE = process.env.STAGE || 'staging';
const s3 = new AWS.S3();
const S3_BUCKET = process.env.S3_BUCKET;
const PRESIGNED_URL_EXPIRY = 3600; // 1 hour

const DAY_MS = 24 * 60 * 60 * 1000;

const getTimezoneOffsetMinutes = (event) => {
  const raw = event.queryStringParameters?.timezone_offset_minutes;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : 0;
};

const getCheckOnly = (event) => {
  const raw = event.queryStringParameters?.check_only;
  if (!raw) return false;
  return raw === 'true' || raw === '1';
};

const getLocalDateInfo = (date, offsetMinutes) => {
  const offsetMs = Number.isFinite(offsetMinutes) ? offsetMinutes * 60 * 1000 : 0;
  const local = new Date(date.getTime() - offsetMs);
  return {
    year: local.getUTCFullYear(),
    month: local.getUTCMonth(),
    day: local.getUTCDate(),
    dayOfWeek: local.getUTCDay(),
  };
};

const getUtcBoundaryForLocalDate = (year, month, day, offsetMinutes) => {
  const offsetMs = Number.isFinite(offsetMinutes) ? offsetMinutes * 60 * 1000 : 0;
  return new Date(Date.UTC(year, month, day) + offsetMs);
};

const getLocalDateKey = (date, offsetMinutes) => {
  const offsetMs = Number.isFinite(offsetMinutes) ? offsetMinutes * 60 * 1000 : 0;
  const local = new Date(date.getTime() - offsetMs);
  const year = local.getUTCFullYear();
  const month = String(local.getUTCMonth() + 1).padStart(2, '0');
  const day = String(local.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getPresignedUrl = (imageUrl) => {
  if (!imageUrl || !S3_BUCKET) return imageUrl;
  // Match both plain S3 URLs and presigned URLs (with query params)
  // Format 1: https://bucket.s3.region.amazonaws.com/key
  // Format 2: https://bucket.s3.amazonaws.com/key?AWSAccessKeyId=...
  const s3UrlPattern = new RegExp(`https://${S3_BUCKET}\\.s3(?:\\.[^/]+)?\\.amazonaws\\.com/([^?]+)`);
  const match = imageUrl.match(s3UrlPattern);
  if (!match) return imageUrl;
  const key = decodeURIComponent(match[1]);
  try {
    return s3.getSignedUrl('getObject', {
      Bucket: S3_BUCKET,
      Key: key,
      Expires: PRESIGNED_URL_EXPIRY,
    });
  } catch (error) {
    console.error('Failed to generate presigned URL:', error);
    return imageUrl;
  }
};

const withPresignedImages = (recap) => {
  if (!recap) return recap;
  const next = { ...recap };
  if (next.best_meal?.image_url) {
    next.best_meal = { ...next.best_meal, image_url: getPresignedUrl(next.best_meal.image_url) };
  }
  if (next.worst_meal?.image_url) {
    next.worst_meal = { ...next.worst_meal, image_url: getPresignedUrl(next.worst_meal.image_url) };
  }
  return next;
};

/**
 * Orchestrator: Get weekly recap (Pro only)
 * GET /dashboard/weekly-recap
 */
exports.handler = async (event) => {
  const headers = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
  };

  try {
    const { userId, tier, error: authError } = verifyToken(event);
    if (authError || !userId) {
      return unauthorizedResponse(authError);
    }

    if (tier !== 'pro') {
      return {
        statusCode: 403,
        headers,
        body: JSON.stringify({ error: 'Weekly recap is a Pro feature' }),
      };
    }

    const timezoneOffsetMinutes = getTimezoneOffsetMinutes(event);
    const query = event.queryStringParameters || {};
    const weekStartParam = query.week_start;
    const checkOnly = getCheckOnly(event);

    let weekStartUtc;
    if (weekStartParam) {
      const parts = weekStartParam.split('-').map((part) => Number(part));
      if (parts.length !== 3 || parts.some((part) => !Number.isFinite(part))) {
        return {
          statusCode: 400,
          headers,
          body: JSON.stringify({ error: 'week_start must be YYYY-MM-DD' }),
        };
      }
      weekStartUtc = getUtcBoundaryForLocalDate(parts[0], parts[1] - 1, parts[2], timezoneOffsetMinutes);
    } else {
      const localInfo = getLocalDateInfo(new Date(), timezoneOffsetMinutes);
      const daysSinceMonday = (localInfo.dayOfWeek + 6) % 7;
      const currentWeekStartUtc = getUtcBoundaryForLocalDate(
        localInfo.year,
        localInfo.month,
        localInfo.day - daysSinceMonday,
        timezoneOffsetMinutes
      );
      weekStartUtc = new Date(currentWeekStartUtc.getTime() - DAY_MS * 7);
    }

    const weekEndUtc = new Date(weekStartUtc.getTime() + DAY_MS * 7);
    const weekStartKey = getLocalDateKey(weekStartUtc, timezoneOffsetMinutes);
    const weekEndKey = getLocalDateKey(new Date(weekEndUtc.getTime() - DAY_MS), timezoneOffsetMinutes);

    const cached = await getWeeklyRecap(userId, weekStartKey);
    if (cached) {
      const cachedWithImages = withPresignedImages(cached);
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          success: true,
          week_start: weekStartKey,
          week_end: weekEndKey,
          available: true,
          cached: true,
          recap: cachedWithImages,
          source: 'cache',
        }),
      };
    }

    const weekComplete = Date.now() >= weekEndUtc.getTime();
    if (!weekComplete) {
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          success: true,
          available: false,
          cached: false,
          week_start: weekStartKey,
          week_end: weekEndKey,
        }),
      };
    }

    const dataResult = await lambda.send(new InvokeCommand({
      FunctionName: `ophem-api-${STAGE}-getWeeklyRecapData`,
      InvocationType: 'RequestResponse',
      Payload: JSON.stringify({
        userId,
        startDate: weekStartUtc.toISOString(),
        endDate: weekEndUtc.toISOString(),
        timezoneOffsetMinutes,
      }),
    }));

    const dataResponse = JSON.parse(Buffer.from(dataResult.Payload).toString());
    if (!dataResponse.success) {
      throw new Error(dataResponse.error || 'Failed to load recap data');
    }

    const recapData = dataResponse.data;
    if (!recapData?.meals_count) {
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          success: true,
          available: false,
          cached: false,
          week_start: weekStartKey,
          week_end: weekEndKey,
        }),
      };
    }

    if (checkOnly) {
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          success: true,
          available: true,
          cached: false,
          week_start: weekStartKey,
          week_end: weekEndKey,
        }),
      };
    }

    const recapPayload = {
      week_start: weekStartKey,
      week_end: weekEndKey,
      goal: recapData.goal,
      target_weekly_change_lbs: recapData.target_weekly_change_lbs,
      target_daily_calories: recapData.target_daily_calories,
      trend_days: recapData.trend_days,
      meals: recapData.meals,
      water: recapData.water,
    };

    const recap = await generateWeeklyRecap(recapPayload, tier);

    // Enrich best/worst meals with image URLs from meal data
    const mealMap = new Map(recapData.meals.map((m) => [String(m.id), m]));

    if (recap.best_meal?.id) {
      const meal = mealMap.get(String(recap.best_meal.id));
      if (meal) {
        recap.best_meal.image_url = getPresignedUrl(meal.image_url || null);
        recap.best_meal.calories = meal.calories;
        recap.best_meal.protein_g = meal.protein_g;
        recap.best_meal.carbs_g = meal.carbs_g;
        recap.best_meal.fat_g = meal.fat_g;
      }
    }

    if (recap.worst_meal?.id) {
      const meal = mealMap.get(String(recap.worst_meal.id));
      if (meal) {
        recap.worst_meal.image_url = getPresignedUrl(meal.image_url || null);
        recap.worst_meal.calories = meal.calories;
        recap.worst_meal.protein_g = meal.protein_g;
        recap.worst_meal.carbs_g = meal.carbs_g;
        recap.worst_meal.fat_g = meal.fat_g;
      }
    }

    const recapWithMeta = withPresignedImages({
      ...recap,
      week_start: weekStartKey,
      week_end: weekEndKey,
    });

    await setWeeklyRecap(userId, weekStartKey, recapWithMeta);

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        week_start: weekStartKey,
        week_end: weekEndKey,
        recap: recapWithMeta,
        source: 'generated',
      }),
    };
  } catch (error) {
    console.error('Weekly recap error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        error: 'Failed to generate weekly recap',
        message: error.message,
      }),
    };
  }
};
