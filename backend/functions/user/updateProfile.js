const db = require('../../shared/db/client');
const { verifyToken, unauthorizedResponse } = require('../../shared/auth/verifyToken');

/**
 * Update user profile
 * PUT /user/profile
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

    // Upsert profile
    await db.query(
      `INSERT INTO user_profiles (
        user_id, height_cm, weight_kg, age, gender, goal, intensity,
        target_weight_change_per_week, allergies, food_dislikes, dietary_preference,
        medical_conditions, metabolic_adjustment_factor, created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, NOW(), NOW())
      ON CONFLICT (user_id) DO UPDATE SET
        height_cm = COALESCE(EXCLUDED.height_cm, user_profiles.height_cm),
        weight_kg = COALESCE(EXCLUDED.weight_kg, user_profiles.weight_kg),
        age = COALESCE(EXCLUDED.age, user_profiles.age),
        gender = COALESCE(EXCLUDED.gender, user_profiles.gender),
        goal = COALESCE(EXCLUDED.goal, user_profiles.goal),
        intensity = COALESCE(EXCLUDED.intensity, user_profiles.intensity),
        target_weight_change_per_week = COALESCE(EXCLUDED.target_weight_change_per_week, user_profiles.target_weight_change_per_week),
        allergies = COALESCE(EXCLUDED.allergies, user_profiles.allergies),
        food_dislikes = COALESCE(EXCLUDED.food_dislikes, user_profiles.food_dislikes),
        dietary_preference = COALESCE(EXCLUDED.dietary_preference, user_profiles.dietary_preference),
        medical_conditions = COALESCE(EXCLUDED.medical_conditions, user_profiles.medical_conditions),
        metabolic_adjustment_factor = COALESCE(EXCLUDED.metabolic_adjustment_factor, user_profiles.metabolic_adjustment_factor),
        updated_at = NOW()`,
      [
        userId,
        body.height_cm || null,
        body.weight_kg || null,
        body.age || null,
        body.gender || null,
        body.goal || null,
        body.intensity || null,
        body.target_weight_change_per_week || null,
        body.allergies || null,
        body.food_dislikes || null,
        body.dietary_preference || null,
        body.medical_conditions || null,
        body.metabolic_adjustment_factor || 1,
      ]
    );

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        message: 'Profile updated successfully',
      }),
    };
  } catch (error) {
    console.error('Update profile error:', error);

    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        error: 'Failed to update profile',
        message: error.message,
      }),
    };
  }
};
