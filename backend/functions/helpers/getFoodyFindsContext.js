const db = require('../../shared/db/client');

const toNumber = (value) => {
  const numberValue = Number(value);
  return Number.isFinite(numberValue) ? numberValue : 0;
};

/**
 * DB Helper: Get Foody Finds context for AI scoring
 * Returns user tier, profile, active program, and remaining macros for today
 * Invoked by orchestrator Lambda (not directly by API Gateway)
 */
exports.handler = async (event) => {
  try {
    const { userId } = event;

    if (!userId) {
      return { success: false, error: 'Missing userId' };
    }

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
      return { success: false, error: 'User not found' };
    }

    const user = userResult.rows[0];

    const programResult = await db.query(
      `SELECT daily_calories, daily_protein_g, daily_carbs_g, daily_fat_g
       FROM programs
       WHERE user_id = $1 AND is_active = true
       ORDER BY created_at DESC
       LIMIT 1`,
      [userId]
    );

    const program = programResult.rows[0] || null;

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const mealsResult = await db.query(
      `SELECT calories, protein_g, carbs_g, fat_g
       FROM meals
       WHERE user_id = $1 AND logged_at >= $2 AND logged_at < $3`,
      [userId, today, tomorrow]
    );

    const totals = mealsResult.rows.reduce(
      (acc, meal) => ({
        calories: acc.calories + toNumber(meal.calories),
        protein_g: acc.protein_g + toNumber(meal.protein_g),
        carbs_g: acc.carbs_g + toNumber(meal.carbs_g),
        fat_g: acc.fat_g + toNumber(meal.fat_g),
      }),
      { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0 }
    );

    const remainingMacros = program
      ? {
          calories: Math.max(0, toNumber(program.daily_calories) - totals.calories),
          protein_g: Math.max(0, toNumber(program.daily_protein_g) - totals.protein_g),
          carbs_g: Math.max(0, toNumber(program.daily_carbs_g) - totals.carbs_g),
          fat_g: Math.max(0, toNumber(program.daily_fat_g) - totals.fat_g),
        }
      : { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0 };

    return {
      success: true,
      user: {
        id: user.id,
        tier: user.tier || 'free',
        email: user.email,
      },
      profile: user.goal
        ? {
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
          }
        : null,
      program,
      totals,
      remainingMacros,
    };
  } catch (error) {
    console.error('getFoodyFindsContext error:', error);
    return { success: false, error: error.message };
  }
};
