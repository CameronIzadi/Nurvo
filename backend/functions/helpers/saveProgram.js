const db = require('../../shared/db/client');

/**
 * DB Helper: Save user profile and generated program
 * Invoked by orchestrator Lambda (not directly by API Gateway)
 */
exports.handler = async (event) => {
  try {
    const { userId, profileData, program } = event;

    if (!userId || !program) {
      return {
        success: false,
        error: 'Missing userId or program data',
      };
    }

    // Save or update user profile if provided
    if (profileData) {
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
          1.0,
        ]
      );
    }

    // Deactivate previous programs
    await db.query(
      `UPDATE programs SET is_active = false WHERE user_id = $1`,
      [userId]
    );

    // Save new program
    const isUploaded = event.isUploaded || false;
    const programResult = await db.query(
      `INSERT INTO programs (
        user_id, daily_calories, daily_protein_g, daily_carbs_g, daily_fat_g,
        meal_plan, exercise_plan, water_intake_ml, tips, notes, is_active, is_uploaded, created_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, true, $11, NOW())
      RETURNING id`,
      [
        userId,
        program.daily_calories,
        program.daily_protein_g,
        program.daily_carbs_g || null,
        program.daily_fat_g || null,
        JSON.stringify(program.meal_plan || program.meals || []),
        JSON.stringify(program.exercise_plan || program.exercises || []),
        program.water_intake_ml || null,
        program.tips || [],
        program.notes || null,
        isUploaded,
      ]
    );

    return {
      success: true,
      programId: programResult.rows[0].id,
    };
  } catch (error) {
    console.error('saveProgram error:', error);
    return {
      success: false,
      error: error.message,
    };
  }
};
