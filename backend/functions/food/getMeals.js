const AWS = require('aws-sdk');
const db = require('../../shared/db/client');
const { verifyToken, unauthorizedResponse } = require('../../shared/auth/verifyToken');

const s3 = new AWS.S3();
const S3_BUCKET = process.env.S3_BUCKET;
const PRESIGNED_URL_EXPIRY = 3600; // 1 hour

/**
 * Generate a presigned GET URL for an S3 object
 * @param {string} imageUrl - The stored S3 URL (https://bucket.s3.region.amazonaws.com/key)
 * @returns {string|null} - Presigned URL or null if not an S3 URL
 */
const getPresignedUrl = (imageUrl) => {
  if (!imageUrl || !S3_BUCKET) return imageUrl;

  // Check if it's an S3 URL for our bucket
  const s3UrlPattern = new RegExp(`https://${S3_BUCKET}\\.s3\\.[^/]+\\.amazonaws\\.com/(.+)`);
  const match = imageUrl.match(s3UrlPattern);

  if (!match) {
    // Not our S3 URL, return as-is (could be external URL)
    return imageUrl;
  }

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

/**
 * Add presigned URLs to meals array
 */
const addPresignedUrls = (meals) => {
  return meals.map(meal => ({
    ...meal,
    image_url: meal.image_url ? getPresignedUrl(meal.image_url) : null,
  }));
};

const toNumber = (value) => {
  const numberValue = Number(value);
  return Number.isFinite(numberValue) ? numberValue : 0;
};

const parseDateParam = (value) => {
  if (!value) {
    return { date: null };
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return { error: 'Invalid date format. Use ISO 8601.' };
  }

  return { date: parsed };
};
/**
 * Get meals for a date range
 * GET /food/meals
 */
exports.handler = async (event) => {
  const headers = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
  };

  try {
    // Verify JWT token
    const { userId, error: authError } = verifyToken(event);
    if (authError || !userId) {
      return unauthorizedResponse(authError);
    }

    const {
      startDate,
      endDate,
      limit: limitParam,
      cursor,
      timezone_offset_minutes: timezoneOffsetParam,
    } = event.queryStringParameters || {};
    const limitValue = toNumber(limitParam);
    const limit = Number.isFinite(limitValue) && limitValue > 0 ? Math.min(limitValue, 50) : null;
    const startParse = parseDateParam(startDate);
    const endParse = parseDateParam(endDate);
    const cursorParse = parseDateParam(cursor);
    const offsetMinutesRaw = Number(timezoneOffsetParam);
    const offsetMinutes = Number.isFinite(offsetMinutesRaw) ? offsetMinutesRaw : 0;
    const offsetMs = offsetMinutes * 60 * 1000;

    if (startParse.error || endParse.error || cursorParse.error) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({
          error: startParse.error || endParse.error || cursorParse.error,
        }),
      };
    }

    if (limit) {
      const params = [userId];
      let whereClause = 'user_id = $1';
      if (cursorParse.date) {
        params.push(cursorParse.date);
        whereClause += ` AND logged_at < $2`;
      }
      params.push(limit);

      const result = await db.query(
        `SELECT id, food_name, calories, protein_g, carbs_g, fat_g,
                saturated_fat_g, fiber_g, sodium_mg, portion_size,
                confidence, notes, image_url, logged_at, meal_type
         FROM meals
         WHERE ${whereClause}
         ORDER BY logged_at DESC
         LIMIT $${params.length}`,
        params
      );

      const totals = result.rows.reduce(
        (acc, meal) => ({
          calories: acc.calories + toNumber(meal.calories),
          protein_g: acc.protein_g + toNumber(meal.protein_g),
          carbs_g: acc.carbs_g + toNumber(meal.carbs_g),
          fat_g: acc.fat_g + toNumber(meal.fat_g),
        }),
        { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0 }
      );

      const nextCursor =
        result.rows.length === limit ? result.rows[result.rows.length - 1].logged_at : null;

      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          success: true,
          meals: addPresignedUrls(result.rows),
          totals,
          next_cursor: nextCursor,
        }),
      };
    }

    // Default to local today (client timezone) if no dates provided
    let start = startParse.date;
    let end = endParse.date;
    if (!start || !end) {
      const nowLocal = new Date(Date.now() - offsetMs);
      const localYear = nowLocal.getUTCFullYear();
      const localMonth = nowLocal.getUTCMonth();
      const localDay = nowLocal.getUTCDate();
      const startLocalUtc = new Date(Date.UTC(localYear, localMonth, localDay, 0, 0, 0, 0));
      const endLocalUtc = new Date(Date.UTC(localYear, localMonth, localDay, 23, 59, 59, 999));
      if (!start) start = new Date(startLocalUtc.getTime() + offsetMs);
      if (!end) end = new Date(endLocalUtc.getTime() + offsetMs);
    }

    if (start > end) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({
          error: 'startDate must be before endDate',
        }),
      };
    }

    const result = await db.query(
      `SELECT id, food_name, calories, protein_g, carbs_g, fat_g,
              saturated_fat_g, fiber_g, sodium_mg, portion_size,
              confidence, notes, image_url, logged_at, meal_type
       FROM meals
       WHERE user_id = $1 AND logged_at >= $2 AND logged_at <= $3
       ORDER BY logged_at ASC`,
      [userId, start, end]
    );

    // Calculate daily totals
    const totals = result.rows.reduce(
      (acc, meal) => ({
        calories: acc.calories + toNumber(meal.calories),
        protein_g: acc.protein_g + toNumber(meal.protein_g),
        carbs_g: acc.carbs_g + toNumber(meal.carbs_g),
        fat_g: acc.fat_g + toNumber(meal.fat_g),
      }),
      { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0 }
    );

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        meals: addPresignedUrls(result.rows),
        totals,
      }),
    };
  } catch (error) {
    console.error('Get meals error:', error);

    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        error: 'Failed to get meals',
        message: error.message,
      }),
    };
  }
};
