const db = require('../../shared/db/client');
const { verifyToken, unauthorizedResponse } = require('../../shared/auth/verifyToken');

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

    const { startDate, endDate, limit: limitParam, cursor } = event.queryStringParameters || {};
    const limitValue = toNumber(limitParam);
    const limit = Number.isFinite(limitValue) && limitValue > 0 ? Math.min(limitValue, 50) : null;
    const startParse = parseDateParam(startDate);
    const endParse = parseDateParam(endDate);
    const cursorParse = parseDateParam(cursor);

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
                confidence, notes, image_url, logged_at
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
          meals: result.rows,
          totals,
          next_cursor: nextCursor,
        }),
      };
    }

    // Default to today if no dates provided
    const start = startParse.date || new Date();
    start.setHours(0, 0, 0, 0);

    const end = endParse.date || new Date();
    end.setHours(23, 59, 59, 999);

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
              confidence, notes, image_url, logged_at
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
        meals: result.rows,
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
