const db = require('../../shared/db/client');
const { verifyToken, unauthorizedResponse } = require('../../shared/auth/verifyToken');

/**
 * Get user's current active program
 * GET /programs/current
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

    const result = await db.query(
      `SELECT id, daily_calories, daily_protein_g, daily_carbs_g, daily_fat_g,
              meal_plan, exercise_plan, water_intake_ml, tips, created_at
       FROM programs
       WHERE user_id = $1 AND is_active = true
       ORDER BY created_at DESC
       LIMIT 1`,
      [userId]
    );

    if (result.rows.length === 0) {
      return {
        statusCode: 404,
        headers,
        body: JSON.stringify({
          error: 'No active program found',
          message: 'Please complete onboarding to create your personalized program',
        }),
      };
    }

    const program = result.rows[0];

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        program: {
          id: program.id,
          daily_calories: program.daily_calories,
          daily_protein_g: program.daily_protein_g,
          daily_carbs_g: program.daily_carbs_g,
          daily_fat_g: program.daily_fat_g,
          meal_plan: typeof program.meal_plan === 'string' ? JSON.parse(program.meal_plan) : program.meal_plan,
          exercise_plan: typeof program.exercise_plan === 'string' ? JSON.parse(program.exercise_plan) : program.exercise_plan,
          water_intake_ml: program.water_intake_ml,
          tips: program.tips,
          created_at: program.created_at,
        },
      }),
    };
  } catch (error) {
    console.error('Get program error:', error);

    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        error: 'Failed to get program',
        message: error.message,
      }),
    };
  }
};
