const db = require('../../shared/db/client');
const { verifyToken, unauthorizedResponse } = require('../../shared/auth/verifyToken');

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
    } = body;

    // Validate required fields
    if (!food_name || calories === undefined) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'Food name and calories are required' }),
      };
    }

    // Insert meal
    const result = await db.query(
      `INSERT INTO meals (
        user_id, food_name, calories, protein_g, carbs_g, fat_g,
        saturated_fat_g, fiber_g, sodium_mg, portion_size, confidence,
        notes, image_url, meal_type, logged_at, created_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, NOW())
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
        logged_at ? new Date(logged_at) : new Date(),
      ]
    );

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
