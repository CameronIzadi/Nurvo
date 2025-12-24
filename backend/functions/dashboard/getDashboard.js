const db = require('../../shared/db/client');
const { verifyToken, unauthorizedResponse } = require('../../shared/auth/verifyToken');

const toNumber = (value) => {
  const numberValue = Number(value);
  return Number.isFinite(numberValue) ? numberValue : 0;
};

/**
 * Get dashboard data including projected weight and daily summary
 * GET /dashboard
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

    // Get user profile
    const profileResult = await db.query(
      `SELECT weight_kg, goal, intensity, target_weight_change_per_week, metabolic_adjustment_factor
       FROM user_profiles WHERE user_id = $1`,
      [userId]
    );
    const profile = profileResult.rows[0];

    if (!profile) {
      return {
        statusCode: 404,
        headers,
        body: JSON.stringify({ error: 'Profile not found. Please complete onboarding.' }),
      };
    }

    // Get current program
    const programResult = await db.query(
      `SELECT daily_calories, daily_protein_g, daily_carbs_g, daily_fat_g
       FROM programs WHERE user_id = $1 AND is_active = true LIMIT 1`,
      [userId]
    );
    const program = programResult.rows[0];

    // Get today's meals
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const mealsResult = await db.query(
      `SELECT calories, protein_g, carbs_g, fat_g FROM meals
       WHERE user_id = $1 AND logged_at >= $2 AND logged_at < $3`,
      [userId, today, tomorrow]
    );

    const todayTotals = mealsResult.rows.reduce(
      (acc, meal) => ({
        calories: acc.calories + toNumber(meal.calories),
        protein_g: acc.protein_g + toNumber(meal.protein_g),
        carbs_g: acc.carbs_g + toNumber(meal.carbs_g),
        fat_g: acc.fat_g + toNumber(meal.fat_g),
      }),
      { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0 }
    );

    // Get this week's calorie data for projection
    const startOfWeek = new Date(today);
    startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay());

    const weekMealsResult = await db.query(
      `SELECT DATE(logged_at) as date, SUM(calories) as total_calories
       FROM meals WHERE user_id = $1 AND logged_at >= $2
       GROUP BY DATE(logged_at)`,
      [userId, startOfWeek]
    );

    // Calculate weekly projection
    const targetCalories = program?.daily_calories || 2000;
    const metabolicFactor = profile.metabolic_adjustment_factor || 1;
    const targetWeightChangeLbs = profile.target_weight_change_per_week || 0.5;

    let actualWeeklyCalories = weekMealsResult.rows.reduce(
      (sum, day) => sum + toNumber(day.total_calories),
      0
    );
    const daysLogged = weekMealsResult.rows.length;

    let projectedWeightChange;
    let projectedWeeklyCalories = 0;

    if (daysLogged === 0) {
      // No meals logged yet - assume user is on track with their target
      projectedWeightChange = profile.goal === 'lose_weight'
        ? -targetWeightChangeLbs
        : targetWeightChangeLbs;
      projectedWeeklyCalories = targetCalories * 7; // Assume on target
    } else {
      // Calculate based on actual logged meals
      projectedWeeklyCalories = (actualWeeklyCalories / daysLogged) * 7;
      const expectedDeficit = targetCalories * 7 - projectedWeeklyCalories;
      projectedWeightChange = (expectedDeficit / 3500) * metabolicFactor;

      // Apply goal direction
      if (profile.goal === 'lose_weight') {
        projectedWeightChange = -Math.abs(projectedWeightChange);
      }
    }

    // Current and projected weight
    const currentWeight = profile.weight_kg;
    const projectedWeight = currentWeight + (projectedWeightChange * 0.453592); // Convert lbs to kg

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        dashboard: {
          today: {
            calories: todayTotals.calories,
            protein_g: todayTotals.protein_g,
            carbs_g: todayTotals.carbs_g,
            fat_g: todayTotals.fat_g,
            target_calories: targetCalories,
            calories_remaining: Math.max(0, targetCalories - todayTotals.calories),
          },
          weekly: {
            calories_logged: actualWeeklyCalories,
            days_logged: daysLogged,
            projected_calories: projectedWeeklyCalories,
          },
          projection: {
            current_weight_kg: currentWeight,
            projected_weight_kg: Math.round(projectedWeight * 10) / 10,
            projected_change_lbs: Math.round(projectedWeightChange * 10) / 10,
            projected_change_kg: Math.round(projectedWeightChange * 0.453592 * 10) / 10,
            target_change_per_week_lbs: targetWeightChangeLbs,
            on_track: daysLogged === 0 || Math.abs(projectedWeightChange) >= targetWeightChangeLbs * 0.8,
          },
          program: program || null,
        },
      }),
    };
  } catch (error) {
    console.error('Dashboard error:', error);

    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        error: 'Failed to get dashboard',
        message: error.message,
      }),
    };
  }
};
