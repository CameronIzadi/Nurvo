const db = require('../../shared/db/client');
const { verifyToken, unauthorizedResponse } = require('../../shared/auth/verifyToken');

/**
 * Get user profile
 * GET /user/profile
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
      `SELECT u.id, u.email, u.name, u.tier, u.trial_ends_at, u.created_at,
              u.profile_picture_url,
              s.status as subscription_status,
              p.height_cm, p.weight_kg, p.age, p.gender, p.goal, p.intensity,
              p.activity_level,
              p.target_weight_change_per_week, p.allergies, p.food_dislikes,
              p.dietary_preference, p.medical_conditions,
              p.metabolic_adjustment_factor,
              p.daily_calories, p.daily_protein_g, p.daily_carbs_g, p.daily_fat_g,
              p.meal_targets, p.has_completed_onboarding, p.user_id as profile_id
       FROM users u
       LEFT JOIN subscriptions s ON u.id = s.user_id AND s.status = 'active'
       LEFT JOIN user_profiles p ON u.id = p.user_id
       WHERE u.id = $1`,
      [userId]
    );

    if (result.rows.length === 0) {
      return {
        statusCode: 404,
        headers,
        body: JSON.stringify({ error: 'User not found' }),
      };
    }

    const user = result.rows[0];

    let mealTargets = user.meal_targets;
    if (mealTargets && typeof mealTargets === 'string') {
      try {
        mealTargets = JSON.parse(mealTargets);
      } catch (error) {
        console.warn('getProfile meal_targets parse error:', error.message);
        mealTargets = null;
      }
    }

    const profile = user.profile_id
      ? {
          height_cm: user.height_cm,
          weight_kg: user.weight_kg,
          age: user.age,
          gender: user.gender,
          goal: user.goal,
          intensity: user.intensity,
          activity_level: user.activity_level || 'moderate',
          target_weight_change_per_week: user.target_weight_change_per_week,
          allergies: user.allergies || [],
          food_dislikes: user.food_dislikes || [],
          dietary_preference: user.dietary_preference || 'none',
          medical_conditions: user.medical_conditions || [],
          metabolic_adjustment_factor: user.metabolic_adjustment_factor || 1,
          daily_calories: user.daily_calories,
          daily_protein_g: user.daily_protein_g,
          daily_carbs_g: user.daily_carbs_g,
          daily_fat_g: user.daily_fat_g,
          meal_targets: mealTargets || null,
        }
      : null;

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          tier: user.tier,
          subscription_status: user.subscription_status,
          trial_ends_at: user.trial_ends_at,
          created_at: user.created_at,
          profile_picture_url: user.profile_picture_url,
          profile,
          has_completed_onboarding: user.has_completed_onboarding ?? false,
        },
      }),
    };
  } catch (error) {
    console.error('Get profile error:', error);

    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        error: 'Failed to get profile',
        message: error.message,
      }),
    };
  }
};
