const db = require('../../shared/db/client');

const toNumber = (value) => {
  const numberValue = Number(value);
  return Number.isFinite(numberValue) ? numberValue : 0;
};

const DEFAULT_MEAL_RATIOS = {
  breakfast: 0.25,
  lunch: 0.35,
  dinner: 0.3,
  snack: 0.1,
};

const getMealWindowForHour = (hour) => {
  if (hour >= 5 && hour < 11) return 'breakfast';
  if (hour >= 11 && hour < 16) return 'lunch';
  if (hour >= 16 && hour < 21) return 'dinner';
  return 'snack';
};

const parseHourFromTime = (timeValue) => {
  if (!timeValue || typeof timeValue !== 'string') {
    return null;
  }

  const match = timeValue.match(/(\\d{1,2})(?::\\d{2})?\\s*(AM|PM)?/i);
  if (!match) return null;

  let hour = Number(match[1]);
  if (!Number.isFinite(hour)) return null;

  const meridiem = match[2]?.toLowerCase();
  if (meridiem === 'pm' && hour < 12) hour += 12;
  if (meridiem === 'am' && hour === 12) hour = 0;

  return hour;
};

const inferMealType = (meal) => {
  const name = meal?.name?.toLowerCase?.() || '';

  if (name.includes('breakfast')) return 'breakfast';
  if (name.includes('lunch')) return 'lunch';
  if (name.includes('dinner')) return 'dinner';
  if (name.includes('snack')) return 'snack';

  const hour = parseHourFromTime(meal?.time);
  if (Number.isFinite(hour)) {
    return getMealWindowForHour(hour);
  }

  return null;
};

const getMealRatiosFromPlan = (mealPlan) => {
  if (!Array.isArray(mealPlan)) return null;

  const dayPlan = mealPlan.find((day) => Array.isArray(day?.meals) && day.meals.length);
  if (!dayPlan) return null;

  const totals = {
    breakfast: 0,
    lunch: 0,
    dinner: 0,
    snack: 0,
  };

  for (const meal of dayPlan.meals) {
    const mealType = inferMealType(meal);
    if (!mealType) continue;
    totals[mealType] += toNumber(meal.calories);
  }

  const totalCalories = Object.values(totals).reduce((sum, value) => sum + value, 0);
  if (!totalCalories) return null;

  return {
    breakfast: totals.breakfast / totalCalories,
    lunch: totals.lunch / totalCalories,
    dinner: totals.dinner / totalCalories,
    snack: totals.snack / totalCalories,
  };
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
      `SELECT daily_calories, daily_protein_g, daily_carbs_g, daily_fat_g, meal_plan
       FROM programs
       WHERE user_id = $1 AND is_active = true
       ORDER BY created_at DESC
       LIMIT 1`,
      [userId]
    );

    const program = programResult.rows[0]
      ? {
          ...programResult.rows[0],
          meal_plan:
            typeof programResult.rows[0].meal_plan === 'string'
              ? JSON.parse(programResult.rows[0].meal_plan)
              : programResult.rows[0].meal_plan,
        }
      : null;

    const timezoneOffsetMinutes = toNumber(event.timezone_offset_minutes);
    const offsetMs = Number.isFinite(timezoneOffsetMinutes) ? timezoneOffsetMinutes * 60 * 1000 : 0;
    const now = new Date();
    const localNow = new Date(now.getTime() - offsetMs);
    const computedMealWindow = getMealWindowForHour(localNow.getHours());
    const mealWindow =
      event.meal_window && ['breakfast', 'lunch', 'dinner', 'snack'].includes(event.meal_window)
        ? event.meal_window
        : computedMealWindow;

    const localStart = new Date(localNow);
    localStart.setHours(0, 0, 0, 0);
    const localEnd = new Date(localStart);
    localEnd.setDate(localEnd.getDate() + 1);

    const startUtc = new Date(localStart.getTime() + offsetMs);
    const endUtc = new Date(localEnd.getTime() + offsetMs);

    const mealsResult = await db.query(
      `SELECT calories, protein_g, carbs_g, fat_g, meal_type, logged_at
       FROM meals
       WHERE user_id = $1 AND logged_at >= $2 AND logged_at < $3`,
      [userId, startUtc, endUtc]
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

    const mealTotals = mealsResult.rows.reduce((acc, meal) => {
      const inferredMealType =
        meal.meal_type || getMealWindowForHour(new Date(new Date(meal.logged_at).getTime() - offsetMs).getHours());

      if (inferredMealType !== mealWindow) {
        return acc;
      }

      return {
        calories: acc.calories + toNumber(meal.calories),
        protein_g: acc.protein_g + toNumber(meal.protein_g),
        carbs_g: acc.carbs_g + toNumber(meal.carbs_g),
        fat_g: acc.fat_g + toNumber(meal.fat_g),
      };
    }, { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0 });

    const mealRatios = getMealRatiosFromPlan(program?.meal_plan) || DEFAULT_MEAL_RATIOS;
    const mealRatio = mealRatios[mealWindow] || DEFAULT_MEAL_RATIOS[mealWindow];

    const mealTargets = program
      ? {
          calories: Math.round(toNumber(program.daily_calories) * mealRatio),
          protein_g: Math.round(toNumber(program.daily_protein_g) * mealRatio),
          carbs_g: Math.round(toNumber(program.daily_carbs_g) * mealRatio),
          fat_g: Math.round(toNumber(program.daily_fat_g) * mealRatio),
        }
      : { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0 };

    const remainingMacros = program
      ? {
          calories: Math.max(0, mealTargets.calories - mealTotals.calories),
          protein_g: Math.max(0, mealTargets.protein_g - mealTotals.protein_g),
          carbs_g: Math.max(0, mealTargets.carbs_g - mealTotals.carbs_g),
          fat_g: Math.max(0, mealTargets.fat_g - mealTotals.fat_g),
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
      mealWindow,
      mealTotals,
      mealTargets,
      remainingMacros,
    };
  } catch (error) {
    console.error('getFoodyFindsContext error:', error);
    return { success: false, error: error.message };
  }
};
