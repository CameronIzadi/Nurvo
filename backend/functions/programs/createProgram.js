const { generateProgram } = require('../../shared/ai/geminiClient');
const db = require('../../shared/db/client');

/**
 * Create personalized diet/exercise program using AI
 * POST /programs/create
 */
exports.handler = async (event) => {
  const headers = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
  };

  try {
    const body = JSON.parse(event.body);
    const profileData = body;

    // Validate required fields
    const requiredFields = ['height_cm', 'weight_kg', 'age', 'gender', 'goal', 'intensity'];
    for (const field of requiredFields) {
      if (!profileData[field]) {
        return {
          statusCode: 400,
          headers,
          body: JSON.stringify({ error: `Missing required field: ${field}` }),
        };
      }
    }

    // Get user from auth token
    const userId = event.requestContext?.authorizer?.userId || 'test-user';

    // Get user tier
    const userResult = await db.query('SELECT tier FROM users WHERE id = $1', [userId]);
    const tier = userResult.rows[0]?.tier || 'free';

    // Add target weight change based on intensity
    const intensityMap = {
      low: 0.5,
      medium: 1.0,
      high: 1.75,
    };
    profileData.target_weight_change_per_week = intensityMap[profileData.intensity] || 1.0;

    // Generate program using Gemini AI
    const program = await generateProgram(profileData, tier);

    // Save or update user profile
    await db.query(
      `INSERT INTO user_profiles (
        user_id, height_cm, weight_kg, age, gender, goal, intensity,
        target_weight_change_per_week, allergies, food_dislikes, medical_conditions,
        metabolic_adjustment_factor, created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, NOW(), NOW())
      ON CONFLICT (user_id) DO UPDATE SET
        height_cm = EXCLUDED.height_cm,
        weight_kg = EXCLUDED.weight_kg,
        age = EXCLUDED.age,
        gender = EXCLUDED.gender,
        goal = EXCLUDED.goal,
        intensity = EXCLUDED.intensity,
        target_weight_change_per_week = EXCLUDED.target_weight_change_per_week,
        allergies = EXCLUDED.allergies,
        food_dislikes = EXCLUDED.food_dislikes,
        medical_conditions = EXCLUDED.medical_conditions,
        updated_at = NOW()`,
      [
        userId,
        profileData.height_cm,
        profileData.weight_kg,
        profileData.age,
        profileData.gender,
        profileData.goal,
        profileData.intensity,
        profileData.target_weight_change_per_week,
        profileData.allergies || [],
        profileData.food_dislikes || [],
        profileData.medical_conditions || [],
        1.0, // Default metabolic adjustment factor
      ]
    );

    // Deactivate previous programs
    await db.query(
      `UPDATE programs SET is_active = false WHERE user_id = $1`,
      [userId]
    );

    // Save new program
    const programResult = await db.query(
      `INSERT INTO programs (
        user_id, daily_calories, daily_protein_g, daily_carbs_g, daily_fat_g,
        meal_plan, exercise_plan, water_intake_ml, tips, is_active, created_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, true, NOW())
      RETURNING id`,
      [
        userId,
        program.daily_calories,
        program.daily_protein_g,
        program.daily_carbs_g,
        program.daily_fat_g,
        JSON.stringify(program.meal_plan),
        JSON.stringify(program.exercise_plan),
        program.water_intake_ml,
        program.tips || [],
      ]
    );

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        data: {
          id: programResult.rows[0].id,
          ...program,
        },
      }),
    };
  } catch (error) {
    console.error('Program creation error:', error);

    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        error: 'Failed to create program',
        message: error.message,
      }),
    };
  }
};
