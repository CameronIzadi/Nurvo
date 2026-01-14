const db = require('../../shared/db/client');
const { computeMacroTargets } = require('../../shared/nutrition/targets');

const DAY_MS = 24 * 60 * 60 * 1000;

const toNumber = (value) => {
  const numberValue = Number(value);
  return Number.isFinite(numberValue) ? numberValue : 0;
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
 * DB Helper: Get weekly recap data
 */
exports.handler = async (event) => {
  try {
    const { userId, startDate, endDate, timezoneOffsetMinutes = 0 } = event || {};

    if (!userId || !startDate || !endDate) {
      return {
        success: false,
        error: 'Missing userId or date range',
      };
    }

    const start = new Date(startDate);
    const end = new Date(endDate);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      return {
        success: false,
        error: 'Invalid date range',
      };
    }

    const profileResult = await db.query(
      `SELECT height_cm, weight_kg, age, gender, goal,
              target_weight_change_per_week, metabolic_adjustment_factor,
              daily_calories, daily_protein_g, daily_carbs_g, daily_fat_g, meal_targets
       FROM user_profiles WHERE user_id = $1`,
      [userId]
    );
    const profile = profileResult.rows[0] || {};

    const mealsResult = await db.query(
      `SELECT id, food_name, calories, protein_g, carbs_g, fat_g, image_url, logged_at
       FROM meals
       WHERE user_id = $1 AND logged_at >= $2 AND logged_at < $3
       ORDER BY logged_at ASC`,
      [userId, start, end]
    );

    const goal = profile.goal || 'maintain';
    const computedTargets = computeMacroTargets(profile);
    const targetCalories =
      toNumber(profile.daily_calories) || computedTargets?.daily_calories || 2000;
    const metabolicFactor = toNumber(profile.metabolic_adjustment_factor) || 1;
    const targetWeightChangeLbs = Math.abs(toNumber(profile.target_weight_change_per_week) || 0);
    const targetWeightChangeSigned =
      goal === 'lose_weight'
        ? -targetWeightChangeLbs
        : goal === 'gain_weight'
          ? targetWeightChangeLbs
          : 0;

    // Get water intake from daily_summaries
    const waterResult = await db.query(
      `SELECT date, water_cups
       FROM daily_summaries
       WHERE user_id = $1 AND date >= $2 AND date <= $3`,
      [userId, start.toISOString().split('T')[0], end.toISOString().split('T')[0]]
    );
    const waterByDate = new Map();
    waterResult.rows.forEach((row) => {
      const dateKey = row.date instanceof Date
        ? row.date.toISOString().split('T')[0]
        : String(row.date);
      waterByDate.set(dateKey, toNumber(row.water_cups));
    });

    const dayTotals = new Map();
    mealsResult.rows.forEach((meal) => {
      const dayKey = getLocalDateKey(meal.logged_at, timezoneOffsetMinutes);
      const existing = dayTotals.get(dayKey) || { calories: 0 };
      existing.calories += toNumber(meal.calories);
      dayTotals.set(dayKey, existing);
    });

    const trendDays = [];
    let totalWaterCups = 0;
    let daysWithWater = 0;
    for (let i = 0; i < 7; i += 1) {
      const dayUtc = new Date(start.getTime() + DAY_MS * i);
      const dayKey = getLocalDateKey(dayUtc, timezoneOffsetMinutes);
      const totals = dayTotals.get(dayKey) || { calories: 0 };
      const waterCups = waterByDate.get(dayKey) || 0;
      const dailyDeviation = totals.calories - targetCalories;
      const dailyProjected =
        targetWeightChangeSigned + (dailyDeviation / 3500) * metabolicFactor;
      trendDays.push({
        date: dayKey,
        calories: Math.round(totals.calories),
        projected_change_lbs: Math.round(dailyProjected * 10) / 10,
        water_cups: waterCups,
      });
      if (waterCups > 0) {
        totalWaterCups += waterCups;
        daysWithWater += 1;
      }
    }
    const avgWaterCups = daysWithWater > 0 ? Math.round((totalWaterCups / daysWithWater) * 10) / 10 : 0;

    const meals = mealsResult.rows.map((meal) => ({
      id: meal.id,
      name: meal.food_name,
      calories: toNumber(meal.calories),
      protein_g: toNumber(meal.protein_g),
      carbs_g: toNumber(meal.carbs_g),
      fat_g: toNumber(meal.fat_g),
      image_url: meal.image_url || null,
      date: getLocalDateKey(meal.logged_at, timezoneOffsetMinutes),
    }));

    return {
      success: true,
      data: {
        goal,
        target_weekly_change_lbs: targetWeightChangeSigned,
        target_daily_calories: targetCalories,
        trend_days: trendDays,
        meals,
        meals_count: meals.length,
        water: {
          avg_cups_per_day: avgWaterCups,
          total_cups: totalWaterCups,
          days_tracked: daysWithWater,
        },
      },
    };
  } catch (error) {
    console.error('getWeeklyRecapData error:', error);
    return {
      success: false,
      error: error.message,
    };
  }
};
