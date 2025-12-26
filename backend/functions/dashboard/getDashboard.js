const db = require('../../shared/db/client');
const { verifyToken, unauthorizedResponse } = require('../../shared/auth/verifyToken');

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

const MEAL_TYPES = new Set(['breakfast', 'lunch', 'dinner', 'snack']);

const getMealWindowForHour = (hour) => {
  if (hour >= 5 && hour < 11) return 'breakfast';
  if (hour >= 11 && hour < 16) return 'lunch';
  if (hour >= 16 && hour < 21) return 'dinner';
  return 'snack';
};

const normalizeMealType = (mealType, loggedAt) => {
  if (mealType && MEAL_TYPES.has(mealType)) {
    return mealType;
  }
  const hour = new Date(loggedAt).getHours();
  return Number.isFinite(hour) ? getMealWindowForHour(hour) : null;
};

const getDateKey = (date) => {
  const local = new Date(date);
  const year = local.getFullYear();
  const month = String(local.getMonth() + 1).padStart(2, '0');
  const day = String(local.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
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
    const name = meal?.name?.toLowerCase?.() || '';
    if (name.includes('breakfast')) totals.breakfast += toNumber(meal.calories);
    else if (name.includes('lunch')) totals.lunch += toNumber(meal.calories);
    else if (name.includes('dinner')) totals.dinner += toNumber(meal.calories);
    else if (name.includes('snack')) totals.snack += toNumber(meal.calories);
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

const sumMealRatios = (mealTypes, ratios) => {
  if (!mealTypes?.size) return 0;
  let ratioSum = 0;
  mealTypes.forEach((mealType) => {
    ratioSum += toNumber(ratios?.[mealType] ?? DEFAULT_MEAL_RATIOS[mealType] ?? 0);
  });
  return Math.min(1, Math.max(0, ratioSum));
};

/**
 * Get dashboard data including projected weight and daily summary
 * GET /dashboard
 */
exports.handler = async (event, context) => {
  const headers = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
  };

  try {
    const requestId = event.requestContext?.requestId;
    const extendedRequestId = event.requestContext?.extendedRequestId;
    const lambdaRequestId = context?.awsRequestId;
    if (requestId) {
      console.log('Dashboard request', { requestId, extendedRequestId, lambdaRequestId });
    }

    // Verify JWT token
    const { userId, error: authError } = verifyToken(event);
    if (authError || !userId) {
      return unauthorizedResponse(authError);
    }
    if (requestId) {
      console.log('Dashboard auth ok', { requestId, userId });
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
      `SELECT daily_calories, daily_protein_g, daily_carbs_g, daily_fat_g, meal_plan
       FROM programs WHERE user_id = $1 AND is_active = true LIMIT 1`,
      [userId]
    );
    const program = programResult.rows[0]
      ? {
          ...programResult.rows[0],
          meal_plan:
            typeof programResult.rows[0].meal_plan === 'string'
              ? (() => {
                  try {
                    return JSON.parse(programResult.rows[0].meal_plan);
                  } catch (error) {
                    console.warn('Dashboard meal_plan parse error:', error.message);
                    return null;
                  }
                })()
              : programResult.rows[0].meal_plan,
        }
      : null;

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
    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(endOfWeek.getDate() + 7);

    const weekMealsResult = await db.query(
      `SELECT calories, meal_type, logged_at
       FROM meals WHERE user_id = $1 AND logged_at >= $2 AND logged_at < $3`,
      [userId, startOfWeek, endOfWeek]
    );

    // Calculate weekly projection
    const goal = profile.goal || 'maintain';
    const targetCalories = toNumber(program?.daily_calories) || 2000;
    const metabolicFactor = toNumber(profile.metabolic_adjustment_factor) || 1;
    const targetWeightChangeLbs = Math.abs(toNumber(profile.target_weight_change_per_week) || 0);
    const targetWeightChangeSigned =
      goal === 'lose_weight'
        ? -targetWeightChangeLbs
        : goal === 'gain_weight'
          ? targetWeightChangeLbs
          : 0;

    const mealRatios = getMealRatiosFromPlan(program?.meal_plan) || DEFAULT_MEAL_RATIOS;
    const dayStats = new Map();
    let actualWeeklyCalories = 0;

    for (const meal of weekMealsResult.rows) {
      const calories = toNumber(meal.calories);
      actualWeeklyCalories += calories;
      const dayKey = getDateKey(meal.logged_at);
      const existing = dayStats.get(dayKey) || { totalCalories: 0, mealTypes: new Set() };
      existing.totalCalories += calories;
      const mealType = normalizeMealType(meal.meal_type, meal.logged_at);
      if (mealType) {
        existing.mealTypes.add(mealType);
      }
      dayStats.set(dayKey, existing);
    }

    const todayKey = getDateKey(today);
    const daysLogged = dayStats.size;
    let totalDeviation = 0;

    // Adjust weekly projection from target calories using logged meals;
    // today's deviation is scaled by expected meal ratios to avoid over-skewing early in the day.
    dayStats.forEach((stats, dayKey) => {
      if (dayKey === todayKey) {
        const ratioSum = sumMealRatios(stats.mealTypes, mealRatios);
        const expectedLoggedCalories = ratioSum > 0 ? targetCalories * ratioSum : stats.totalCalories;
        const estimatedTodayCalories = targetCalories + (stats.totalCalories - expectedLoggedCalories);
        totalDeviation += estimatedTodayCalories - targetCalories;
      } else {
        totalDeviation += stats.totalCalories - targetCalories;
      }
    });

    const projectedWeeklyCalories = targetCalories * 7 + totalDeviation;
    const projectedWeightChange =
      targetWeightChangeSigned + (totalDeviation / 3500) * metabolicFactor;

    // Current and projected weight
    const currentWeight = profile.weight_kg == null ? null : toNumber(profile.weight_kg);
    const projectedWeightChangeSafe = Number.isFinite(projectedWeightChange)
      ? projectedWeightChange
      : 0;
    const projectedWeight = Number.isFinite(currentWeight)
      ? currentWeight + (projectedWeightChangeSafe * 0.453592) // Convert lbs to kg
      : null;
    const projectedWeightKg = Number.isFinite(projectedWeight)
      ? Math.round(projectedWeight * 10) / 10
      : null;
    const projectedChangeLbs = Math.round(projectedWeightChangeSafe * 10) / 10;
    const projectedChangeKg = Math.round(projectedWeightChangeSafe * 0.453592 * 10) / 10;

    const response = {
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
            projected_weight_kg: projectedWeightKg,
            projected_change_lbs: projectedChangeLbs,
            projected_change_kg: projectedChangeKg,
            target_change_per_week_lbs: targetWeightChangeLbs,
            on_track: daysLogged === 0 || Math.abs(projectedWeightChangeSafe) >= targetWeightChangeLbs * 0.8,
          },
          program: program || null,
        },
      }),
    };
    if (requestId) {
      console.log('Dashboard response ok', { requestId });
    }
    return response;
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
