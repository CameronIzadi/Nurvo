const db = require('../../shared/db/client');

/**
 * Check if a day qualifies for streak
 * Criteria: 2+ distinct meal windows logged OR 60%+ of target calories
 */
async function checkStreakDay(userId, date) {
  // Get user's target calories
  const profileResult = await db.query(
    `SELECT daily_calories FROM user_profiles WHERE user_id = $1`,
    [userId]
  );
  const targetCalories = profileResult.rows[0]?.daily_calories || 2000;

  // Get day's meal data - count distinct meal types and total calories
  const mealsResult = await db.query(
    `SELECT
       COUNT(DISTINCT meal_type) as distinct_meal_types,
       COALESCE(SUM(calories), 0) as total_calories
     FROM meals
     WHERE user_id = $1 AND DATE(logged_at) = $2`,
    [userId, date]
  );

  const { distinct_meal_types, total_calories } = mealsResult.rows[0] || {};
  const distinctMealTypes = parseInt(distinct_meal_types) || 0;
  const totalCalories = parseFloat(total_calories) || 0;
  const caloriePercentage = totalCalories / targetCalories;

  // Day counts if: 2+ meal windows OR 60%+ target calories
  return distinctMealTypes >= 2 || caloriePercentage >= 0.6;
}

/**
 * Update user streak based on today's activity
 * Called after meal is logged
 */
async function updateUserStreak(userId, timezone_offset_minutes = 0) {
  // Calculate today's date in user's timezone
  const now = new Date();
  const userOffset = timezone_offset_minutes * 60 * 1000;
  const userNow = new Date(now.getTime() - userOffset);
  const today = userNow.toISOString().split('T')[0];

  const isActiveToday = await checkStreakDay(userId, today);

  if (!isActiveToday) {
    // Day criteria not met yet, no streak update needed
    return { updated: false, current_streak: null };
  }

  // Get current streak record
  const currentResult = await db.query(
    `SELECT current_streak, longest_streak, last_active_date
     FROM user_streaks WHERE user_id = $1`,
    [userId]
  );

  let currentStreak = 0;
  let longestStreak = 0;
  let lastActiveDate = null;

  if (currentResult.rows.length > 0) {
    currentStreak = currentResult.rows[0].current_streak || 0;
    longestStreak = currentResult.rows[0].longest_streak || 0;
    lastActiveDate = currentResult.rows[0].last_active_date;
  }

  // Calculate yesterday's date
  const yesterday = new Date(userNow);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = yesterday.toISOString().split('T')[0];

  // Convert lastActiveDate to string for comparison
  const lastActiveDateStr = lastActiveDate
    ? new Date(lastActiveDate).toISOString().split('T')[0]
    : null;

  if (lastActiveDateStr === today) {
    // Already counted today - no change
    return { updated: false, current_streak: currentStreak };
  } else if (lastActiveDateStr === yesterdayStr) {
    // Continuing streak from yesterday
    currentStreak += 1;
  } else {
    // Streak broken or first day - start new streak
    currentStreak = 1;
  }

  // Update longest streak if current exceeds it
  longestStreak = Math.max(longestStreak, currentStreak);

  // Upsert streak record
  await db.query(
    `INSERT INTO user_streaks (user_id, current_streak, longest_streak, last_active_date, updated_at)
     VALUES ($1, $2, $3, $4, now())
     ON CONFLICT (user_id) DO UPDATE SET
       current_streak = $2,
       longest_streak = $3,
       last_active_date = $4,
       updated_at = now()`,
    [userId, currentStreak, longestStreak, today]
  );

  return { updated: true, current_streak: currentStreak, longest_streak: longestStreak };
}

/**
 * Lambda handler for internal invocation
 */
exports.handler = async (event) => {
  try {
    const { userId, timezone_offset_minutes } = event;

    if (!userId) {
      return { success: false, error: 'userId is required' };
    }

    const result = await updateUserStreak(userId, timezone_offset_minutes || 0);
    return { success: true, ...result };
  } catch (error) {
    console.error('updateStreak error:', error);
    return { success: false, error: error.message };
  }
};

// Export for direct use
exports.updateUserStreak = updateUserStreak;
