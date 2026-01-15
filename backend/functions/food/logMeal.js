const { LambdaClient, InvokeCommand } = require('@aws-sdk/client-lambda');
const db = require('../../shared/db/client');
const { verifyToken, unauthorizedResponse } = require('../../shared/auth/verifyToken');

const lambda = new LambdaClient({ region: process.env.AWS_REGION || 'us-east-1' });
const STAGE = process.env.STAGE || 'staging';

/**
 * Log a meal
 * POST /food/log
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

    const body = JSON.parse(event.body);

    const {
      food_name,
      calories,
      protein_g,
      carbs_g,
      fat_g,
      saturated_fat_g,
      fiber_g,
      sodium_mg,
      portion_size,
      confidence,
      notes,
      image_url,
      image_uri,
      meal_type,
      logged_at,
      timezone_offset_minutes,
      // Barcode metadata
      source,
      barcode,
      brand,
    } = body;

    // Validate required fields
    if (!food_name || calories === undefined) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'Food name and calories are required' }),
      };
    }

    const mealDate = logged_at ? new Date(logged_at) : new Date();

    // Insert meal
    const result = await db.query(
      `INSERT INTO meals (
        user_id, food_name, calories, protein_g, carbs_g, fat_g,
        saturated_fat_g, fiber_g, sodium_mg, portion_size, confidence,
        notes, image_url, meal_type, logged_at, created_at,
        source, barcode, brand
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, NOW(), $16, $17, $18)
      RETURNING id`,
      [
        userId,
        food_name,
        calories,
        protein_g || 0,
        carbs_g || 0,
        fat_g || 0,
        saturated_fat_g || 0,
        fiber_g || 0,
        sodium_mg || 0,
        portion_size || null,
        confidence || null,
        notes || null,
        image_url || image_uri || null,
        meal_type || null,
        mealDate,
        source || 'photo',
        barcode || null,
        brand || null,
      ]
    );

    // Update daily summary (fire and forget)
    const offsetMinutesRaw = Number(timezone_offset_minutes);
    const offsetMinutes = Number.isFinite(offsetMinutesRaw) ? offsetMinutesRaw : 0;
    const offsetMs = offsetMinutes * 60 * 1000;
    const localDate = new Date(mealDate.getTime() - offsetMs);
    const dateKey = localDate.toISOString().split('T')[0];
    lambda.send(new InvokeCommand({
      FunctionName: `ophem-api-${STAGE}-updateDailySummary`,
      InvocationType: 'Event',
      Payload: JSON.stringify({
        userId,
        date: dateKey,
        logged_at: mealDate.toISOString(),
        timezone_offset_minutes: offsetMinutes,
        action: 'add',
        meal: { calories, protein_g, carbs_g, fat_g },
      }),
    })).catch((err) => console.warn('updateDailySummary invoke failed:', err.message));

    // Update streak (fire and forget)
    lambda.send(new InvokeCommand({
      FunctionName: `ophem-api-${STAGE}-updateStreak`,
      InvocationType: 'Event',
      Payload: JSON.stringify({
        userId,
        timezone_offset_minutes: offsetMinutes,
      }),
    })).catch((err) => console.warn('updateStreak invoke failed:', err.message));

    return {
      statusCode: 201,
      headers,
      body: JSON.stringify({
        success: true,
        meal_id: result.rows[0].id,
        message: 'Meal logged successfully',
      }),
    };
  } catch (error) {
    console.error('Log meal error:', error);

    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        error: 'Failed to log meal',
        message: error.message,
      }),
    };
  }
};
