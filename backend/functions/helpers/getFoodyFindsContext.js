const db = require('../../shared/db/client');

const toNumber = (value) => {
  const numberValue = Number(value);
  return Number.isFinite(numberValue) ? numberValue : 0;
};

const {
  computeMacroTargets,
  MEAL_WINDOWS,
  getMealRatios,
  getMealWindowForHour,
} = require('../../shared/nutrition/targets');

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

    const computedMacroTargets = computeMacroTargets(user);
    const computedTargets = mealTargets || computedMacroTargets?.meal_targets || null;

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

    const dailyTargets = {
      calories: toNumber(user.daily_calories) || computedMacroTargets?.daily_calories || 0,
      protein_g: toNumber(user.daily_protein_g) || computedMacroTargets?.daily_protein_g || 0,
      carbs_g: toNumber(user.daily_carbs_g) || computedMacroTargets?.daily_carbs_g || 0,
      fat_g: toNumber(user.daily_fat_g) || computedMacroTargets?.daily_fat_g || 0,
    };

    const dailyRemaining = {
      calories: Math.max(0, dailyTargets.calories - totals.calories),
      protein_g: Math.max(0, dailyTargets.protein_g - totals.protein_g),
      carbs_g: Math.max(0, dailyTargets.carbs_g - totals.carbs_g),
      fat_g: Math.max(0, dailyTargets.fat_g - totals.fat_g),
    };

    const mealRatios = getMealRatios(user.goal);
    const ratio = mealRatios?.[mealWindow] || 0.35;
    const fallbackMealTargets = {
      calories: dailyTargets.calories * ratio,
      protein_g: dailyTargets.protein_g * ratio,
      carbs_g: dailyTargets.carbs_g * ratio,
      fat_g: dailyTargets.fat_g * ratio,
    };
    const rawMealTargets = computedTargets?.windows?.[mealWindow] || {};
    const mealCapTargets = {
      calories: toNumber(rawMealTargets.calories) || fallbackMealTargets.calories,
      protein_g: toNumber(rawMealTargets.protein_g) || fallbackMealTargets.protein_g,
      carbs_g: toNumber(rawMealTargets.carbs_g) || fallbackMealTargets.carbs_g,
      fat_g: toNumber(rawMealTargets.fat_g) || fallbackMealTargets.fat_g,
    };
    const bufferedMealCaps = {
      calories: mealCapTargets.calories * 1.2,
      protein_g: mealCapTargets.protein_g * 1.2,
      carbs_g: mealCapTargets.carbs_g * 1.2,
      fat_g: mealCapTargets.fat_g * 1.2,
    };
    const hardLimitTargets = {
      calories: Math.max(0, Math.min(dailyRemaining.calories, bufferedMealCaps.calories)),
      protein_g: Math.max(0, Math.min(dailyRemaining.protein_g, bufferedMealCaps.protein_g)),
      carbs_g: Math.max(0, Math.min(dailyRemaining.carbs_g, bufferedMealCaps.carbs_g)),
      fat_g: Math.max(0, Math.min(dailyRemaining.fat_g, bufferedMealCaps.fat_g)),
    };
    const idealMealTargets = {
      calories: Math.max(0, Math.min(dailyRemaining.calories, mealCapTargets.calories)),
      protein_g: Math.max(0, Math.min(dailyRemaining.protein_g, mealCapTargets.protein_g)),
      carbs_g: Math.max(0, Math.min(dailyRemaining.carbs_g, mealCapTargets.carbs_g)),
      fat_g: Math.max(0, Math.min(dailyRemaining.fat_g, mealCapTargets.fat_g)),
    };

    const constraints = {
      daily_remaining_calories: Math.round(hardLimitTargets.calories),
      daily_remaining_protein_g: Math.round(hardLimitTargets.protein_g),
      daily_remaining_carbs_g: Math.round(hardLimitTargets.carbs_g),
      daily_remaining_fat_g: Math.round(hardLimitTargets.fat_g),
      ideal_meal_calories: Math.round(idealMealTargets.calories),
      ideal_meal_protein_g: Math.round(idealMealTargets.protein_g),
      min_protein_grams: Math.round(idealMealTargets.protein_g),
    };

    const restrictions = [
      ...(user.allergies || []),
      ...(user.medical_conditions || []),
      ...(user.dietary_preference && user.dietary_preference !== 'none'
        ? [user.dietary_preference]
        : []),
    ];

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
      mealTargets: {
        calories: Math.round(mealCapTargets.calories),
        protein_g: Math.round(mealCapTargets.protein_g),
        carbs_g: Math.round(mealCapTargets.carbs_g),
        fat_g: Math.round(mealCapTargets.fat_g),
      },
      remainingMacros: dailyRemaining,
      mealBudget: {
        calories: Math.round(idealMealTargets.calories),
        protein_g: Math.round(idealMealTargets.protein_g),
        carbs_g: Math.round(idealMealTargets.carbs_g),
        fat_g: Math.round(idealMealTargets.fat_g),
      },
      constraints,
      user_preferences: {
        restrictions,
        goal: user.goal || 'maintain',
      },
    };
  } catch (error) {
    console.error('getFoodyFindsContext error:', error);
    return { success: false, error: error.message };
  }
};
