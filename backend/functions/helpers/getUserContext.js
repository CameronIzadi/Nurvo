const db = require('../../shared/db/client');

/**
 * DB Helper: Get user context for AI operations
 * Returns user tier, profile, and optionally chat history
 * Invoked by orchestrator Lambda (not directly by API Gateway)
 */
exports.handler = async (event) => {
  try {
    const { userId, includeChatHistory = false } = event;

    if (!userId) {
      return {
        success: false,
        error: 'Missing userId',
      };
    }

    // Get user info and profile
    const userResult = await db.query(
      `SELECT u.id, u.tier, u.email, u.username,
              p.goal, p.intensity, p.target_weight_change_per_week,
              p.weight_kg, p.height_cm, p.age, p.gender,
              p.allergies, p.food_dislikes, p.dietary_preference,
              p.medical_conditions, p.metabolic_adjustment_factor,
              p.daily_calories, p.daily_protein_g, p.daily_carbs_g, p.daily_fat_g,
              p.meal_targets
       FROM users u
       LEFT JOIN user_profiles p ON u.id = p.user_id
       WHERE u.id = $1`,
      [userId]
    );

    if (userResult.rows.length === 0) {
      return {
        success: false,
        error: 'User not found',
      };
    }

    const user = userResult.rows[0];
    let mealTargets = user.meal_targets;
    if (mealTargets && typeof mealTargets === 'string') {
      try {
        mealTargets = JSON.parse(mealTargets);
      } catch (error) {
        console.warn('getUserContext meal_targets parse error:', error.message);
        mealTargets = null;
      }
    }

    const result = {
      success: true,
      user: {
        id: user.id,
        tier: user.tier || 'free',
        email: user.email,
        username: user.username,
      },
      profile: user.goal ? {
        goal: user.goal,
        intensity: user.intensity,
        target_weight_change_per_week: user.target_weight_change_per_week,
        weight_kg: user.weight_kg,
        height_cm: user.height_cm,
        age: user.age,
        gender: user.gender,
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
      } : null,
    };

    // Optionally include chat history
    if (includeChatHistory) {
      const historyResult = await db.query(
        `SELECT role, content FROM chat_history
         WHERE user_id = $1
         ORDER BY created_at DESC
         LIMIT 10`,
        [userId]
      );
      result.chatHistory = historyResult.rows.reverse();
    }

    return result;
  } catch (error) {
    console.error('getUserContext error:', error);
    return {
      success: false,
      error: error.message,
    };
  }
};
