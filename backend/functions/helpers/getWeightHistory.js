const db = require('../../shared/db/client');
const { computeMacroTargets } = require('../../shared/nutrition/targets');

const toNumber = (value) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

/**
 * Get weight history for a user based on calorie deviations from daily_summaries
 * Returns weekly weight data points for graphing
 *
 * @param {Object} event
 * @param {string} event.userId - User ID
 * @param {number} [event.weeksBack] - Number of weeks of history to fetch (default: 12)
 */
exports.handler = async (event) => {
  try {
    const { userId, weeksBack = 12 } = event;

    if (!userId) {
      return { success: false, error: 'Missing userId' };
    }

    // Get user profile for starting weight and targets
    const profileResult = await db.query(
      `SELECT weight_kg, starting_weight_kg, goal_start_date, goal,
              target_weight_change_per_week, metabolic_adjustment_factor,
              daily_calories, daily_protein_g, daily_carbs_g, daily_fat_g
       FROM user_profiles WHERE user_id = $1`,
      [userId]
    );
    const profile = profileResult.rows[0];

    if (!profile) {
      return { success: false, error: 'Profile not found' };
    }

    // Determine starting weight and date
    const startingWeight = toNumber(profile.starting_weight_kg) || toNumber(profile.weight_kg);
    const goalStartDate = profile.goal_start_date
      ? new Date(profile.goal_start_date)
      : new Date(Date.now() - weeksBack * 7 * 24 * 60 * 60 * 1000);

    // Get target values
    const computedTargets = computeMacroTargets(profile);
    const targetCalories = toNumber(profile.daily_calories) || computedTargets?.daily_calories || 2000;
    const metabolicFactor = toNumber(profile.metabolic_adjustment_factor) || 1;
    const goal = profile.goal || 'maintain';
    const targetWeightChangeLbs = Math.abs(toNumber(profile.target_weight_change_per_week) || 0);
    const targetWeightChangeSigned =
      goal === 'lose_weight'
        ? -targetWeightChangeLbs
        : goal === 'gain_weight'
          ? targetWeightChangeLbs
          : 0;

    // Calculate date range
    const endDate = new Date();
    const startDate = new Date(Math.max(goalStartDate.getTime(), endDate.getTime() - weeksBack * 7 * 24 * 60 * 60 * 1000));

    // Query meals directly for historical data (more reliable than daily_summaries)
    const mealsResult = await db.query(
      `SELECT logged_at, calories
       FROM meals
       WHERE user_id = $1 AND logged_at >= $2 AND logged_at <= $3
       ORDER BY logged_at ASC`,
      [userId, startDate, endDate]
    );

    if (mealsResult.rows.length === 0) {
      return {
        success: true,
        data: {
          starting_weight_lbs: startingWeight * 2.205,
          current_weight_lbs: startingWeight * 2.205,
          history: [],
        },
      };
    }

    // Group meals by day first
    const dailyCalories = new Map();
    for (const meal of mealsResult.rows) {
      const date = new Date(meal.logged_at);
      const dayKey = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`;
      const existing = dailyCalories.get(dayKey) || { totalCalories: 0, mealsCount: 0 };
      existing.totalCalories += toNumber(meal.calories);
      existing.mealsCount += 1;
      dailyCalories.set(dayKey, existing);
    }

    // Group by week (Monday start) and calculate cumulative deviation
    const weeklyData = new Map();
    let cumulativeDeviation = 0;

    // Sort days chronologically
    const sortedDays = Array.from(dailyCalories.entries()).sort((a, b) => a[0].localeCompare(b[0]));

    for (const [dayKey, dayData] of sortedDays) {
      const date = new Date(`${dayKey}T12:00:00Z`);
      cumulativeDeviation += dayData.totalCalories - targetCalories;

      // Get Monday of this week
      const dayOfWeek = date.getUTCDay();
      const mondayOffset = (dayOfWeek + 6) % 7;
      const monday = new Date(date);
      monday.setUTCDate(date.getUTCDate() - mondayOffset);
      const weekKey = monday.toISOString().split('T')[0];

      // Store latest cumulative deviation for this week
      const existingWeek = weeklyData.get(weekKey) || { weekStart: weekKey, cumulativeDeviation: 0, daysLogged: 0 };
      existingWeek.cumulativeDeviation = cumulativeDeviation;
      existingWeek.daysLogged += 1;
      weeklyData.set(weekKey, existingWeek);
    }

    // Convert to weight history array
    const startingWeightLbs = startingWeight * 2.205;
    const history = [];

    const sortedWeeks = Array.from(weeklyData.entries()).sort((a, b) => a[0].localeCompare(b[0]));

    for (const [weekKey, weekData] of sortedWeeks) {
      // Calculate projected weight change from cumulative calorie deviation
      // Base weight change from goal + actual deviation
      const weeksSinceStart = Math.max(1, Math.floor((new Date(weekKey).getTime() - startDate.getTime()) / (7 * 24 * 60 * 60 * 1000)) + 1);
      const baseWeightChange = targetWeightChangeSigned * weeksSinceStart;
      const deviationWeightChange = (weekData.cumulativeDeviation / 3500) * metabolicFactor;
      const totalWeightChange = baseWeightChange + deviationWeightChange;
      const projectedWeight = startingWeightLbs + totalWeightChange;

      history.push({
        date: weekKey,
        weight: Math.round(projectedWeight * 10) / 10,
        days_logged: weekData.daysLogged,
      });
    }

    // Current weight is the latest projected weight
    const currentWeight = history.length > 0
      ? history[history.length - 1].weight
      : startingWeightLbs;

    return {
      success: true,
      data: {
        starting_weight_lbs: Math.round(startingWeightLbs * 10) / 10,
        current_weight_lbs: Math.round(currentWeight * 10) / 10,
        history,
      },
    };
  } catch (error) {
    console.error('getWeightHistory error:', error);
    return { success: false, error: error.message };
  }
};
