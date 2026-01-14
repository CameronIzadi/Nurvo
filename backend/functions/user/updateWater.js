const db = require('../../shared/db/client');
const { verifyToken, unauthorizedResponse } = require('../../shared/auth/verifyToken');

/**
 * Update water intake for a specific date
 * PUT /user/water
 *
 * Body:
 *   - date: string (YYYY-MM-DD) - required
 *   - water_cups: number - required (0-8)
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
    const { date, water_cups: waterCups } = body;

    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'Invalid date format. Use YYYY-MM-DD.' }),
      };
    }

    const cups = Number(waterCups);
    if (!Number.isFinite(cups) || cups < 0 || cups > 20) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'water_cups must be a number between 0 and 20.' }),
      };
    }

    // Upsert into daily_summaries
    await db.query(
      `INSERT INTO daily_summaries (user_id, date, water_cups)
       VALUES ($1, $2, $3)
       ON CONFLICT (user_id, date) DO UPDATE SET
         water_cups = EXCLUDED.water_cups,
         updated_at = NOW()`,
      [userId, date, Math.round(cups)]
    );

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ success: true, date, water_cups: Math.round(cups) }),
    };
  } catch (error) {
    console.error('updateWater error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: 'Internal server error' }),
    };
  }
};
