const db = require('../../shared/db/client');
const { verifyToken, unauthorizedResponse } = require('../../shared/auth/verifyToken');
const { computeMacroTargets } = require('../../shared/nutrition/targets');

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
        user_id, height_cm, weight_kg, age, gender, goal, intensity, activity_level,
        target_weight_change_per_week, allergies, food_dislikes, dietary_preference,
        medical_conditions, metabolic_adjustment_factor, has_completed_onboarding, created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, COALESCE($15, FALSE), NOW(), NOW())
      ON CONFLICT (user_id) DO UPDATE SET
        height_cm = COALESCE(EXCLUDED.height_cm, user_profiles.height_cm),
        weight_kg = COALESCE(EXCLUDED.weight_kg, user_profiles.weight_kg),
        age = COALESCE(EXCLUDED.age, user_profiles.age),
        gender = COALESCE(EXCLUDED.gender, user_profiles.gender),
        goal = COALESCE(EXCLUDED.goal, user_profiles.goal),
        intensity = COALESCE(EXCLUDED.intensity, user_profiles.intensity),
        activity_level = COALESCE(EXCLUDED.activity_level, user_profiles.activity_level),
        target_weight_change_per_week = COALESCE(EXCLUDED.target_weight_change_per_week, user_profiles.target_weight_change_per_week),
        allergies = COALESCE(EXCLUDED.allergies, user_profiles.allergies),
        food_dislikes = COALESCE(EXCLUDED.food_dislikes, user_profiles.food_dislikes),
        dietary_preference = COALESCE(EXCLUDED.dietary_preference, user_profiles.dietary_preference),
        medical_conditions = COALESCE(EXCLUDED.medical_conditions, user_profiles.medical_conditions),
        metabolic_adjustment_factor = COALESCE(EXCLUDED.metabolic_adjustment_factor, user_profiles.metabolic_adjustment_factor),
        has_completed_onboarding = CASE
          WHEN $15 IS NULL THEN user_profiles.has_completed_onboarding
          ELSE $15
        END,
        updated_at = NOW()`,
      [
        userId,
        body.height_cm || null,
        body.weight_kg || null,
        body.age || null,
        body.gender || null,
        body.goal || null,
        body.intensity || null,
        body.activity_level || null,
        body.target_weight_change_per_week ?? null,
        body.allergies || null,
        body.food_dislikes || null,
        body.dietary_preference || null,
        body.medical_conditions || null,
        body.metabolic_adjustment_factor || 1,
        body.has_completed_onboarding ?? null,
      ]
    );

    const profileResult = await db.query(
      `SELECT height_cm, weight_kg, age, gender, goal, intensity, activity_level,
              target_weight_change_per_week, metabolic_adjustment_factor
       FROM user_profiles WHERE user_id = $1`,
      [userId]
    );

    const updatedProfile = profileResult.rows[0];
    const macroTargets = computeMacroTargets(updatedProfile);

    if (macroTargets) {
      await db.query(
        `UPDATE user_profiles
         SET daily_calories = $2,
             daily_protein_g = $3,
             daily_carbs_g = $4,
             daily_fat_g = $5,
             meal_targets = $6,
             updated_at = NOW()
         WHERE user_id = $1`,
        [
          userId,
          macroTargets.daily_calories,
          macroTargets.daily_protein_g,
          macroTargets.daily_carbs_g,
          macroTargets.daily_fat_g,
          JSON.stringify(macroTargets.meal_targets),
        ]
      );
    }

    const refreshedResult = await db.query(
      `SELECT height_cm, weight_kg, age, gender, goal, intensity, activity_level,
              target_weight_change_per_week, allergies, food_dislikes,
              dietary_preference, medical_conditions, metabolic_adjustment_factor,
              has_completed_onboarding,
              daily_calories, daily_protein_g, daily_carbs_g, daily_fat_g, meal_targets
       FROM user_profiles WHERE user_id = $1`,
      [userId]
    );
    const refreshedProfile = refreshedResult.rows[0] || null;
    let mealTargets = refreshedProfile?.meal_targets || null;
    if (mealTargets && typeof mealTargets === 'string') {
      try {
        mealTargets = JSON.parse(mealTargets);
      } catch (error) {
        console.warn('updateProfile meal_targets parse error:', error.message);
        mealTargets = null;
      }
    }

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        message: 'Profile updated successfully',
        profile: refreshedProfile
          ? {
              height_cm: refreshedProfile.height_cm,
              weight_kg: refreshedProfile.weight_kg,
              age: refreshedProfile.age,
              gender: refreshedProfile.gender,
              goal: refreshedProfile.goal,
              intensity: refreshedProfile.intensity,
              activity_level: refreshedProfile.activity_level || 'moderate',
              target_weight_change_per_week: refreshedProfile.target_weight_change_per_week,
              allergies: refreshedProfile.allergies || [],
              food_dislikes: refreshedProfile.food_dislikes || [],
              dietary_preference: refreshedProfile.dietary_preference || 'none',
              medical_conditions: refreshedProfile.medical_conditions || [],
              metabolic_adjustment_factor: refreshedProfile.metabolic_adjustment_factor || 1,
              has_completed_onboarding: refreshedProfile.has_completed_onboarding ?? false,
              daily_calories: refreshedProfile.daily_calories,
              daily_protein_g: refreshedProfile.daily_protein_g,
              daily_carbs_g: refreshedProfile.daily_carbs_g,
              daily_fat_g: refreshedProfile.daily_fat_g,
              meal_targets: mealTargets || null,
            }
          : null,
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
