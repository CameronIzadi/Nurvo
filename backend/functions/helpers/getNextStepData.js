const db = require('../../shared/db/client');
const { getMealWindowForHour } = require('../../shared/nutrition/targets');

const DAY_MS = 24 * 60 * 60 * 1000;

const toNumber = (value) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

const getLocalDateInfo = (date, offsetMinutes) => {
  const offsetMs = Number.isFinite(offsetMinutes) ? offsetMinutes * 60 * 1000 : 0;
  const local = new Date(date.getTime() - offsetMs);
  return {
    year: local.getUTCFullYear(),
    month: local.getUTCMonth(),
    day: local.getUTCDate(),
    hour: local.getUTCHours(),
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

/**
 * Helper: Get data needed for AI next step generation
 * Invoked by getNextStep orchestrator
 */
exports.handler = async (event) => {
  try {
    const { userId, timezoneOffsetMinutes = 0 } = event;

    if (!userId) {
      return { success: false, error: 'Missing userId' };
    }

    const now = new Date();
    const localInfo = getLocalDateInfo(now, timezoneOffsetMinutes);
    const dateKey = getLocalDateKey(now, timezoneOffsetMinutes);
    const mealWindow = getMealWindowForHour(localInfo.hour);

    // Get user profile
    const profileResult = await db.query(
      `SELECT goal, target_weight_change_per_week, daily_calories
       FROM user_profiles WHERE user_id = $1`,
      [userId]
    );
    const profile = profileResult.rows[0];

    if (!profile) {
      return { success: false, error: 'Profile not found' };
    }

    // Get today's meal totals
    const startOfToday = getUtcBoundaryForLocalDate(
      localInfo.year,
      localInfo.month,
      localInfo.day,
      timezoneOffsetMinutes
    );
    const startOfTomorrow = new Date(startOfToday.getTime() + DAY_MS);

    const mealsResult = await db.query(
      `SELECT COALESCE(SUM(calories), 0) as calories,
              COALESCE(SUM(protein_g), 0) as protein_g,
              COUNT(*) as meals_logged
       FROM meals
       WHERE user_id = $1 AND logged_at >= $2 AND logged_at < $3`,
      [userId, startOfToday, startOfTomorrow]
    );
    const todayStats = mealsResult.rows[0];

    return {
      success: true,
      data: {
        dateKey,
        mealWindow,
        goal: profile.goal,
        targetWeeklyChange: toNumber(profile.target_weight_change_per_week),
        targetDailyCalories: toNumber(profile.daily_calories) || 2000,
        todayTotals: {
          calories: toNumber(todayStats.calories),
          protein_g: toNumber(todayStats.protein_g),
        },
        mealsLogged: toNumber(todayStats.meals_logged),
      },
    };
  } catch (error) {
    console.error('getNextStepData error:', error);
    return { success: false, error: error.message };
  }
};
