const db = require('../../shared/db/client');

/**
 * DB Helper: Get user context for AI operations
 * Returns user tier, profile, and optionally current program
 * Invoked by orchestrator Lambda (not directly by API Gateway)
 */
exports.handler = async (event) => {
  try {
    const { userId, includeProgram = false, includeChatHistory = false } = event;

    if (!userId) {
      return {
        success: false,
        error: 'Missing userId',
      };
    }

    // Get user info and profile
    const userResult = await db.query(
      `SELECT u.id, u.tier, u.email,
              p.goal, p.intensity, p.target_weight_change_per_week,
              p.weight_kg, p.height_cm, p.age, p.gender,
              p.allergies, p.food_dislikes, p.dietary_preference,
              p.medical_conditions, p.metabolic_adjustment_factor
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
    const result = {
      success: true,
      user: {
        id: user.id,
        tier: user.tier || 'free',
        email: user.email,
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
      } : null,
    };

    // Optionally include current program
    if (includeProgram) {
      const programResult = await db.query(
        `SELECT daily_calories, daily_protein_g, daily_carbs_g, daily_fat_g
         FROM programs
         WHERE user_id = $1 AND is_active = true
         ORDER BY created_at DESC
         LIMIT 1`,
        [userId]
      );
      result.program = programResult.rows[0] || null;
    }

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
