const db = require('../../shared/db/client');

const toNumber = (value) => {
  const numberValue = Number(value);
  return Number.isFinite(numberValue) ? numberValue : 0;
};

const { computeMacroTargets, MEAL_WINDOWS, getMealWindowForHour } = require('../../shared/nutrition/targets');

const normalizeMealType = (mealType, loggedAt, offsetMinutes) => {
  if (mealType && MEAL_WINDOWS.includes(mealType)) {
    return mealType;
  }
  const offsetMs = Number.isFinite(offsetMinutes) ? offsetMinutes * 60 * 1000 : 0;
  const localTime = new Date(new Date(loggedAt).getTime() - offsetMs);
  return getMealWindowForHour(localTime.getUTCHours());
};

/**
 * DB Helper: Get Foody Finds context for AI scoring
 * Returns user tier, profile, and remaining macros for today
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
              p.medical_conditions, p.metabolic_adjustment_factor,
              p.daily_calories, p.daily_protein_g, p.daily_carbs_g, p.daily_fat_g,
              p.meal_targets
       FROM users u
       LEFT JOIN user_profiles p ON u.id = p.user_id
       WHERE u.id = $1`,
      [userId]
    );

    if (userResult.rows.length === 0) {
      return { success: false, error: 'User not found' };
    }

    const user = userResult.rows[0];

    let mealTargets = user.meal_targets;
    if (mealTargets && typeof mealTargets === 'string') {
      try {
        mealTargets = JSON.parse(mealTargets);
      } catch (error) {
        console.warn('getFoodyFindsContext meal_targets parse error:', error.message);
        mealTargets = null;
      }
    }

    const computedTargets = mealTargets || computeMacroTargets(user)?.meal_targets || null;

    const timezoneOffsetMinutes = toNumber(event.timezone_offset_minutes);
    const offsetMs = Number.isFinite(timezoneOffsetMinutes) ? timezoneOffsetMinutes * 60 * 1000 : 0;
    const now = new Date();
    const localNow = new Date(now.getTime() - offsetMs);
    const computedMealWindow = getMealWindowForHour(localNow.getHours());
    const mealWindow =
      event.meal_window && MEAL_WINDOWS.includes(event.meal_window)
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
        normalizeMealType(meal.meal_type, meal.logged_at, timezoneOffsetMinutes);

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

    const windowTargets = computedTargets?.windows?.[mealWindow] || {
      calories: 0,
      protein_g: 0,
      carbs_g: 0,
      fat_g: 0,
    };

    const remainingMacros = {
      calories: Math.max(0, toNumber(windowTargets.calories) - mealTotals.calories),
      protein_g: Math.max(0, toNumber(windowTargets.protein_g) - mealTotals.protein_g),
      carbs_g: Math.max(0, toNumber(windowTargets.carbs_g) - mealTotals.carbs_g),
      fat_g: Math.max(0, toNumber(windowTargets.fat_g) - mealTotals.fat_g),
    };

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
            daily_calories: user.daily_calories,
            daily_protein_g: user.daily_protein_g,
            daily_carbs_g: user.daily_carbs_g,
            daily_fat_g: user.daily_fat_g,
            meal_targets: computedTargets || null,
          }
        : null,
      totals,
      mealWindow,
      mealTotals,
      mealTargets: windowTargets,
      remainingMacros,
    };
  } catch (error) {
    console.error('getFoodyFindsContext error:', error);
    return { success: false, error: error.message };
  }
};
