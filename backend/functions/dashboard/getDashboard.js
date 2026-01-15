const db = require('../../shared/db/client');
const { verifyToken, unauthorizedResponse } = require('../../shared/auth/verifyToken');
const {
  computeMacroTargets,
  getMealRatios,
  getMealWindowForHour,
  MEAL_WINDOWS,
  getCaloriesPerPound,
} = require('../../shared/nutrition/targets');

const toNumber = (value) => {
  const numberValue = Number(value);
  return Number.isFinite(numberValue) ? numberValue : 0;
};

const DAY_MS = 24 * 60 * 60 * 1000;
const MEAL_TYPES = new Set(MEAL_WINDOWS);

const normalizeMealType = (mealType, loggedAt, offsetMinutes) => {
  if (mealType && MEAL_TYPES.has(mealType)) {
    return mealType;
  }
  const offsetMs = Number.isFinite(offsetMinutes) ? offsetMinutes * 60 * 1000 : 0;
  const localTime = new Date(new Date(loggedAt).getTime() - offsetMs);
  const hour = localTime.getUTCHours();
  return Number.isFinite(hour) ? getMealWindowForHour(hour) : null;
};

const getTimezoneOffsetMinutes = (event) => {
  const raw = event.queryStringParameters?.timezone_offset_minutes;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : 0;
};

const getLocalDateInfo = (date, offsetMinutes) => {
  const offsetMs = Number.isFinite(offsetMinutes) ? offsetMinutes * 60 * 1000 : 0;
  const local = new Date(date.getTime() - offsetMs);
  return {
    year: local.getUTCFullYear(),
    month: local.getUTCMonth(),
    day: local.getUTCDate(),
    dayOfWeek: local.getUTCDay(),
  };
};

const getUtcBoundaryForLocalDate = (year, month, day, offsetMinutes) => {
  const offsetMs = Number.isFinite(offsetMinutes) ? offsetMinutes * 60 * 1000 : 0;
  return new Date(Date.UTC(year, month, day) + offsetMs);
};

const getLocalDateKey = (date, offsetMinutes) => {
  const offsetMs = Number.isFinite(offsetMinutes) ? offsetMinutes * 60 * 1000 : 0;
  const local = new Date(date.getTime() - offsetMs);
  const year = local.getUTCFullYear();
  const month = String(local.getUTCMonth() + 1).padStart(2, '0');
  const day = String(local.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const sumMealRatios = (mealTypes, ratios) => {
  if (!mealTypes?.size) return 0;
  let ratioSum = 0;
  mealTypes.forEach((mealType) => {
    ratioSum += toNumber(ratios?.[mealType] ?? 0);
  });
  return Math.min(1, Math.max(0, ratioSum));
};

const getCompletedMealWindowsForHour = (hour) => {
  if (!Number.isFinite(hour)) return new Set();
  if (hour >= 16) return new Set(['breakfast', 'lunch']);
  if (hour >= 11) return new Set(['breakfast']);
  return new Set();
};

const getExpectedMealWindowsForToday = (stats, currentMealWindow, hour) => {
  const expected = getCompletedMealWindowsForHour(hour);
  if (currentMealWindow && stats?.mealTypes?.has(currentMealWindow)) {
    expected.add(currentMealWindow);
  }
  return expected;
};

const getEstimatedTodayCalories = (stats, targetCalories, mealRatios, expectedMealTypes) => {
  const totalCalories = toNumber(stats?.totalCalories);
  const ratioSum = sumMealRatios(expectedMealTypes, mealRatios);
  const expectedLoggedCalories = ratioSum > 0 ? targetCalories * ratioSum : totalCalories;
  return targetCalories + (totalCalories - expectedLoggedCalories);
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
      `SELECT height_cm, weight_kg, age, gender, goal, intensity,
              target_weight_change_per_week, metabolic_adjustment_factor,
              daily_calories, daily_protein_g, daily_carbs_g, daily_fat_g, meal_targets,
              goal_start_date, starting_weight_kg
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

    let mealTargets = profile.meal_targets;
    if (mealTargets && typeof mealTargets === 'string') {
      try {
        mealTargets = JSON.parse(mealTargets);
      } catch (error) {
        console.warn('Dashboard meal_targets parse error:', error.message);
        mealTargets = null;
      }
    }

    const computedTargets = computeMacroTargets(profile);
    const dailyTargets = {
      daily_calories: toNumber(profile.daily_calories) || computedTargets?.daily_calories || 2000,
      daily_protein_g: toNumber(profile.daily_protein_g) || computedTargets?.daily_protein_g || 150,
      daily_carbs_g: toNumber(profile.daily_carbs_g) || computedTargets?.daily_carbs_g || 200,
      daily_fat_g: toNumber(profile.daily_fat_g) || computedTargets?.daily_fat_g || 70,
    };
    const effectiveMealTargets = mealTargets || computedTargets?.meal_targets || null;

    const timezoneOffsetMinutes = getTimezoneOffsetMinutes(event);
    const now = new Date();

    // Calculate weeks into program for time-adjusted calorie calculations
    // Research: Hall KD, et al. Lancet 2011 - early weight loss includes water/glycogen
    const goalStartDate = profile.goal_start_date ? new Date(profile.goal_start_date) : null;
    const weeksIntoProgram = goalStartDate
      ? Math.floor((now.getTime() - goalStartDate.getTime()) / (7 * DAY_MS))
      : 12; // Default to steady-state if no start date
    const calPerPound = getCaloriesPerPound(weeksIntoProgram);
    const offsetMs = Number.isFinite(timezoneOffsetMinutes) ? timezoneOffsetMinutes * 60 * 1000 : 0;
    const localNow = new Date(now.getTime() - offsetMs);
    const localHour = localNow.getUTCHours();
    const localInfo = getLocalDateInfo(now, timezoneOffsetMinutes);
    const currentMealWindow = getMealWindowForHour(localHour);

    // Get today's meals (local midnight boundaries)
    const startOfToday = getUtcBoundaryForLocalDate(
      localInfo.year,
      localInfo.month,
      localInfo.day,
      timezoneOffsetMinutes
    );
    const startOfTomorrow = new Date(startOfToday.getTime() + DAY_MS);

    const mealsResult = await db.query(
      `SELECT calories, protein_g, carbs_g, fat_g FROM meals
       WHERE user_id = $1 AND logged_at >= $2 AND logged_at < $3`,
      [userId, startOfToday, startOfTomorrow]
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

    // Get this week's calorie data for projection (local week boundaries, Monday start)
    const daysSinceMonday = (localInfo.dayOfWeek + 6) % 7;
    const startOfWeek = getUtcBoundaryForLocalDate(
      localInfo.year,
      localInfo.month,
      localInfo.day - daysSinceMonday,
      timezoneOffsetMinutes
    );
    const endOfWeek = new Date(startOfWeek.getTime() + DAY_MS * 7);

    const weekMealsResult = await db.query(
      `SELECT calories, meal_type, logged_at
       FROM meals WHERE user_id = $1 AND logged_at >= $2 AND logged_at < $3`,
      [userId, startOfWeek, endOfWeek]
    );

    // Calculate weekly projection
    const goal = profile.goal || 'maintain';
    const targetCalories = toNumber(dailyTargets.daily_calories) || 2000;
    const targetProtein = toNumber(dailyTargets.daily_protein_g) || 150;
    const targetCarbs = toNumber(dailyTargets.daily_carbs_g) || 200;
    const targetFat = toNumber(dailyTargets.daily_fat_g) || 70;
    const metabolicFactor = toNumber(profile.metabolic_adjustment_factor) || 1;
    const targetWeightChangeLbs = Math.abs(toNumber(profile.target_weight_change_per_week) || 0);
    const targetWeightChangeSigned =
      goal === 'lose_weight'
        ? -targetWeightChangeLbs
        : goal === 'gain_weight'
          ? targetWeightChangeLbs
          : 0;

    const mealRatios = effectiveMealTargets?.ratios || getMealRatios(profile.goal);
    const dayStats = new Map();
    let actualWeeklyCalories = 0;

    for (const meal of weekMealsResult.rows) {
      const calories = toNumber(meal.calories);
      actualWeeklyCalories += calories;
      const dayKey = getLocalDateKey(meal.logged_at, timezoneOffsetMinutes);
      const existing = dayStats.get(dayKey) || { totalCalories: 0, mealTypes: new Set(), mealsCount: 0 };
      existing.totalCalories += calories;
      existing.mealsCount += 1;
      const mealType = normalizeMealType(meal.meal_type, meal.logged_at, timezoneOffsetMinutes);
      if (mealType) {
        existing.mealTypes.add(mealType);
      }
      dayStats.set(dayKey, existing);
    }

    const todayKey = getLocalDateKey(startOfToday, timezoneOffsetMinutes);
    const daysLogged = dayStats.size;
    let totalDeviation = 0;

    // Adjust weekly projection from target calories using logged meals;
    // today's deviation is scaled by expected meal ratios to avoid over-skewing early in the day.
    dayStats.forEach((stats, dayKey) => {
      if (dayKey === todayKey) {
        const expectedMealTypes = getExpectedMealWindowsForToday(
          stats,
          currentMealWindow,
          localHour
        );
        const estimatedTodayCalories = getEstimatedTodayCalories(
          stats,
          targetCalories,
          mealRatios,
          expectedMealTypes
        );
        totalDeviation += estimatedTodayCalories - targetCalories;
      } else {
        totalDeviation += stats.totalCalories - targetCalories;
      }
    });

    const projectedWeeklyCalories = targetCalories * 7 + totalDeviation;
    const projectedWeightChange =
      targetWeightChangeSigned + (totalDeviation / calPerPound) * metabolicFactor;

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

    const weekStartKey = getLocalDateKey(startOfWeek, timezoneOffsetMinutes);
    const weekEndKey = getLocalDateKey(
      new Date(startOfWeek.getTime() + DAY_MS * 6),
      timezoneOffsetMinutes
    );

    const trendDays = [];
    for (let i = 0; i < 7; i += 1) {
      const dayUtc = new Date(startOfWeek.getTime() + DAY_MS * i);
      const dayKey = getLocalDateKey(dayUtc, timezoneOffsetMinutes);
      const stats = dayStats.get(dayKey) || { totalCalories: 0, mealTypes: new Set(), mealsCount: 0 };
      let effectiveCalories = stats.totalCalories;
      if (dayKey === todayKey && stats.mealTypes?.size) {
        const expectedMealTypes = getExpectedMealWindowsForToday(
          stats,
          currentMealWindow,
          localHour
        );
        effectiveCalories = getEstimatedTodayCalories(
          stats,
          targetCalories,
          mealRatios,
          expectedMealTypes
        );
      }
      const dailyDeviation = effectiveCalories - targetCalories;
      const dailyProjected =
        targetWeightChangeSigned + (dailyDeviation / calPerPound) * metabolicFactor;
      trendDays.push({
        date: dayKey,
        calories: Math.round(stats.totalCalories),
        projected_change_lbs: Math.round(dailyProjected * 10) / 10,
        meals_logged: stats.mealsCount,
      });
    }

    const prevWeekStart = new Date(startOfWeek.getTime() - DAY_MS * 7);
    const prevWeekEnd = startOfWeek;
    const prevWeekStartKey = getLocalDateKey(prevWeekStart, timezoneOffsetMinutes);
    const prevWeekEndKey = getLocalDateKey(
      new Date(prevWeekEnd.getTime() - DAY_MS),
      timezoneOffsetMinutes
    );

    const prevWeekMealsCheck = await db.query(
      `SELECT 1 FROM meals WHERE user_id = $1 AND logged_at >= $2 AND logged_at < $3 LIMIT 1`,
      [userId, prevWeekStart, prevWeekEnd]
    );
    const weeklyRecapAvailable = prevWeekMealsCheck.rows.length > 0;

    // Calculate weight history from meals (last 12 weeks)
    const startingWeightKg = toNumber(profile.starting_weight_kg) || currentWeight;
    const startingWeightLbs = startingWeightKg * 2.205;
    const weeksBack = 12;
    const historyStartDate = new Date(now.getTime() - weeksBack * 7 * DAY_MS);

    // Query meals directly for historical data (more reliable than daily_summaries)
    const historyMealsResult = await db.query(
      `SELECT logged_at, calories
       FROM meals
       WHERE user_id = $1 AND logged_at >= $2 AND logged_at <= $3
       ORDER BY logged_at ASC`,
      [userId, historyStartDate, now]
    );

    // Group meals by day, then aggregate by week
    const dailyCalories = new Map();
    for (const meal of historyMealsResult.rows) {
      const dayKey = getLocalDateKey(meal.logged_at, timezoneOffsetMinutes);
      const existing = dailyCalories.get(dayKey) || { totalCalories: 0, mealsCount: 0 };
      existing.totalCalories += toNumber(meal.calories);
      existing.mealsCount += 1;
      dailyCalories.set(dayKey, existing);
    }

    // Group daily data by week and calculate cumulative weight change
    const weeklyWeightData = new Map();
    let cumulativeDeviation = 0;

    // Sort days chronologically
    const sortedDays = Array.from(dailyCalories.entries()).sort((a, b) => a[0].localeCompare(b[0]));

    for (const [dayKey, dayData] of sortedDays) {
      const date = new Date(`${dayKey}T12:00:00Z`);
      cumulativeDeviation += dayData.totalCalories - targetCalories;

      // Get Monday of this week
      const dayOfWeekNum = date.getUTCDay();
      const mondayOff = (dayOfWeekNum + 6) % 7;
      const monday = new Date(date);
      monday.setUTCDate(date.getUTCDate() - mondayOff);
      const weekKey = monday.toISOString().split('T')[0];

      const existingWeek = weeklyWeightData.get(weekKey) || { weekStart: weekKey, cumulativeDeviation: 0, daysLogged: 0 };
      existingWeek.cumulativeDeviation = cumulativeDeviation;
      existingWeek.daysLogged += 1;
      weeklyWeightData.set(weekKey, existingWeek);
    }

    // Build weight history array
    const weightHistory = [];
    const sortedWeeks = Array.from(weeklyWeightData.entries()).sort((a, b) => a[0].localeCompare(b[0]));

    for (const [wKey, wData] of sortedWeeks) {
      const weeksSinceStart = Math.max(1, Math.floor((new Date(wKey).getTime() - historyStartDate.getTime()) / (7 * DAY_MS)) + 1);
      const baseWeightChange = targetWeightChangeSigned * weeksSinceStart;
      const deviationWeightChange = (wData.cumulativeDeviation / calPerPound) * metabolicFactor;
      const totalWeightChange = baseWeightChange + deviationWeightChange;
      const projectedWeightLbs = startingWeightLbs + totalWeightChange;

      weightHistory.push({
        date: wKey,
        weight: Math.round(projectedWeightLbs * 10) / 10,
        days_logged: wData.daysLogged,
      });
    }

    // Ensure current week is in weight history with proper cumulative calculation
    const currentWeekInHistory = weightHistory.length > 0 &&
      weightHistory[weightHistory.length - 1]?.date === weekStartKey;

    if (!currentWeekInHistory) {
      // Current week not in history - calculate proper cumulative weight
      let currentWeekProjectedWeight;

      if (weightHistory.length > 0) {
        // Have previous weeks - add this week's change to last known weight
        const lastKnownWeight = weightHistory[weightHistory.length - 1].weight;
        // Only add change if we have meal data this week, otherwise keep last weight
        currentWeekProjectedWeight = daysLogged > 0
          ? lastKnownWeight + projectedWeightChangeSafe
          : lastKnownWeight;
      } else {
        // No history at all - use starting weight
        // Only project change if we have meal data
        currentWeekProjectedWeight = daysLogged > 0
          ? startingWeightLbs + projectedWeightChangeSafe
          : startingWeightLbs;
      }

      weightHistory.push({
        date: weekStartKey,
        weight: Math.round(currentWeekProjectedWeight * 10) / 10,
        days_logged: daysLogged,
      });
    }

    // Check if user has reported weight by looking at weight_reports table
    const weightReportCheck = await db.query(
      `SELECT 1 FROM weight_reports WHERE user_id = $1 LIMIT 1`,
      [userId]
    );
    const hasReportedWeight = weightReportCheck.rows.length > 0;

    // Calculate current weight in lbs
    // - Pro users with weight reports: use actual reported weight from profile
    // - Free users / no reports: use cumulative projected weight from history
    const actualCurrentWeightLbs = currentWeight ? currentWeight * 2.205 : startingWeightLbs;
    const projectedFromHistoryLbs = weightHistory[weightHistory.length - 1].weight;
    const currentWeightLbs = hasReportedWeight ? actualCurrentWeightLbs : projectedFromHistoryLbs;

    // If user reported weight, update current week entry in history to show actual
    if (hasReportedWeight) {
      weightHistory[weightHistory.length - 1].weight = Math.round(actualCurrentWeightLbs * 10) / 10;
    }

    // Recalculate projection using correct current weight
    // For pro users: use reported weight; for free users: use projected from history
    const currentWeightKgFinal = currentWeightLbs / 2.205;
    const projectedWeightKgFinal = hasReportedWeight
      ? Math.round((currentWeightKgFinal + projectedWeightChangeSafe * 0.453592) * 10) / 10
      : Math.round(currentWeightKgFinal * 10) / 10; // Free users: history already includes this week's projection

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
            target_protein_g: targetProtein,
            target_carbs_g: targetCarbs,
            target_fat_g: targetFat,
            calories_remaining: Math.max(0, targetCalories - todayTotals.calories),
          },
          weekly: {
            calories_logged: actualWeeklyCalories,
            days_logged: daysLogged,
            projected_calories: projectedWeeklyCalories,
          },
          projection: {
            current_weight_kg: Math.round(currentWeightKgFinal * 10) / 10,
            projected_weight_kg: projectedWeightKgFinal,
            projected_change_lbs: projectedChangeLbs,
            projected_change_kg: projectedChangeKg,
            target_change_per_week_lbs: targetWeightChangeLbs,
            on_track: daysLogged === 0 || Math.abs(projectedWeightChangeSafe) >= targetWeightChangeLbs * 0.8,
          },
          weight_history: {
            starting_weight_lbs: Math.round(startingWeightLbs * 10) / 10,
            current_weight_lbs: Math.round(currentWeightLbs * 10) / 10,
            history: weightHistory,
          },
          trends: {
            week_start: weekStartKey,
            week_end: weekEndKey,
            today_index: daysSinceMonday,
            today_meals_count: dayStats.get(todayKey)?.mealsCount || 0,
            target_weekly_change_lbs: targetWeightChangeSigned,
            target_daily_calories: targetCalories,
            days: trendDays,
          },
          weekly_recap: {
            available: weeklyRecapAvailable,
            week_start: prevWeekStartKey,
            week_end: prevWeekEndKey,
          },
          targets: {
            daily: {
              calories: targetCalories,
              protein_g: targetProtein,
              carbs_g: targetCarbs,
              fat_g: targetFat,
            },
            meals: effectiveMealTargets?.windows || null,
            ratios: mealRatios,
          },
          meal_window: currentMealWindow,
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
