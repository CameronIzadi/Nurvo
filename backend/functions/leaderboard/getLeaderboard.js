const db = require('../../shared/db/client');
const { verifyToken, unauthorizedResponse } = require('../../shared/auth/verifyToken');

/**
 * Get leaderboard data
 * GET /leaderboard?mode=weight|streak&period=W|M|6M|Y|All
 */
exports.handler = async (event) => {
  const headers = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
  };

  try {
    const { userId, error: authError } = verifyToken(event);
    if (authError || !userId) {
      return unauthorizedResponse(authError);
    }

    const queryParams = event.queryStringParameters || {};
    const mode = queryParams.mode || 'weight';
    const period = queryParams.period || 'M';

    if (!['weight', 'streak'].includes(mode)) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'Invalid mode. Use "weight" or "streak"' }),
      };
    }

    const validPeriods = mode === 'weight' ? ['M', '6M', 'Y', 'All'] : ['W', 'M', '6M', 'Y'];
    if (!validPeriods.includes(period)) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: `Invalid period. Use one of: ${validPeriods.join(', ')}` }),
      };
    }

    // Calculate period start date
    const periodStart = getPeriodStartDate(period);

    if (mode === 'weight') {
      const result = await getWeightLeaderboard(userId, periodStart, period);
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ success: true, mode, period, ...result }),
      };
    } else {
      const result = await getStreakLeaderboard(userId, periodStart, period);
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ success: true, mode, period, ...result }),
      };
    }
  } catch (error) {
    console.error('Get leaderboard error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        error: 'Failed to get leaderboard',
        message: error.message,
      }),
    };
  }
};

function getPeriodStartDate(period) {
  const now = new Date();
  switch (period) {
    case 'W':
      return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    case 'M':
      return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    case '6M':
      return new Date(now.getTime() - 180 * 24 * 60 * 60 * 1000);
    case 'Y':
      return new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
    case 'All':
    default:
      return new Date('2020-01-01'); // Far back enough to include all data
  }
}

async function getWeightLeaderboard(userId, periodStart, period) {
  // Get current user's data
  const userData = await getUserWeightData(userId, periodStart);

  // Get friends' data
  const friendsResult = await db.query(
    `SELECT f.friend_id
     FROM friendships f
     WHERE f.user_id = $1`,
    [userId]
  );
  const friendIds = friendsResult.rows.map((r) => r.friend_id);

  // Get weight data for all friends
  const friendsData = await Promise.all(
    friendIds.map((friendId) => getUserWeightData(friendId, periodStart))
  );

  // Calculate progress toward goal for each person
  const allEntries = [
    { ...userData, is_current_user: true },
    ...friendsData.filter((f) => f !== null).map((f) => ({ ...f, is_current_user: false })),
  ].map((entry) => ({
    ...entry,
    progress_toward_goal: calculateProgressTowardGoal(entry),
  }));

  // Sort by progress (descending)
  allEntries.sort((a, b) => b.progress_toward_goal - a.progress_toward_goal);

  // Assign ranks
  allEntries.forEach((entry, index) => {
    entry.rank = index + 1;
  });

  // Find current user's entry
  const currentUserEntry = allEntries.find((e) => e.is_current_user);

  // Get chart data for current user
  const chartData = await getUserWeightChartData(userId, periodStart, period);

  return {
    user_rank: currentUserEntry?.rank || 1,
    user_data: currentUserEntry || userData,
    friends: allEntries.filter((e) => !e.is_current_user),
    chart_data: chartData,
  };
}

async function getUserWeightData(userId, periodStart) {
  // Get user info, profile, and weight data
  const result = await db.query(
    `SELECT
       u.id as user_id,
       u.name,
       u.profile_picture_url,
       p.goal,
       p.weight_kg as current_weight_kg,
       p.starting_weight_kg
     FROM users u
     LEFT JOIN user_profiles p ON p.user_id = u.id
     WHERE u.id = $1`,
    [userId]
  );

  if (result.rows.length === 0) return null;

  const user = result.rows[0];

  // Get starting weight for the period (first weight report in period, or starting_weight_kg)
  const startWeightResult = await db.query(
    `SELECT reported_weight_kg, reported_at
     FROM weight_reports
     WHERE user_id = $1 AND reported_at >= $2
     ORDER BY reported_at ASC
     LIMIT 1`,
    [userId, periodStart]
  );

  let startingWeight = user.starting_weight_kg || user.current_weight_kg;
  if (startWeightResult.rows.length > 0) {
    startingWeight = parseFloat(startWeightResult.rows[0].reported_weight_kg);
  }

  // Get latest weight
  const latestWeightResult = await db.query(
    `SELECT reported_weight_kg
     FROM weight_reports
     WHERE user_id = $1
     ORDER BY reported_at DESC
     LIMIT 1`,
    [userId]
  );

  const currentWeight = latestWeightResult.rows.length > 0
    ? parseFloat(latestWeightResult.rows[0].reported_weight_kg)
    : parseFloat(user.current_weight_kg) || 0;

  return {
    user_id: user.user_id,
    name: user.name,
    profile_picture_url: user.profile_picture_url,
    goal: user.goal,
    starting_weight_kg: startingWeight,
    current_weight_kg: currentWeight,
    weight_change_kg: currentWeight - startingWeight,
  };
}

function calculateProgressTowardGoal(entry) {
  const { goal, starting_weight_kg, current_weight_kg } = entry;

  if (!starting_weight_kg || !current_weight_kg) return 0;

  const change = current_weight_kg - starting_weight_kg;

  if (goal === 'lose_weight') {
    // Negative change is progress (lost weight) - invert so loss is positive progress
    return -change;
  } else if (goal === 'gain_weight') {
    // Positive change is progress (gained weight)
    return change;
  } else {
    // Maintain: smaller absolute change is better
    // Invert so smaller changes rank higher
    return -Math.abs(change);
  }
}

async function getUserWeightChartData(userId, periodStart, period) {
  // Get weight reports for the period
  const result = await db.query(
    `SELECT reported_weight_kg, reported_at
     FROM weight_reports
     WHERE user_id = $1 AND reported_at >= $2
     ORDER BY reported_at ASC`,
    [userId, periodStart]
  );

  if (result.rows.length === 0) {
    return [];
  }

  // Group by appropriate intervals based on period
  const chartData = [];
  const firstWeight = parseFloat(result.rows[0].reported_weight_kg);

  if (period === 'W') {
    // Daily data points
    const days = {};
    result.rows.forEach((row) => {
      const date = new Date(row.reported_at).toISOString().split('T')[0];
      days[date] = parseFloat(row.reported_weight_kg);
    });
    Object.entries(days).forEach(([date, weight]) => {
      chartData.push({
        date,
        label: new Date(date).toLocaleDateString('en-US', { weekday: 'short' }),
        value: weight - firstWeight, // Show change from start
      });
    });
  } else if (period === 'M') {
    // Weekly averages
    const weeks = {};
    result.rows.forEach((row) => {
      const date = new Date(row.reported_at);
      const weekNum = Math.floor((date - periodStart) / (7 * 24 * 60 * 60 * 1000));
      if (!weeks[weekNum]) weeks[weekNum] = [];
      weeks[weekNum].push(parseFloat(row.reported_weight_kg));
    });
    Object.entries(weeks).forEach(([weekNum, weights]) => {
      const avg = weights.reduce((a, b) => a + b, 0) / weights.length;
      chartData.push({
        date: `Week ${parseInt(weekNum) + 1}`,
        label: `W${parseInt(weekNum) + 1}`,
        value: avg - firstWeight,
      });
    });
  } else {
    // Monthly averages for 6M, Y, All
    const months = {};
    result.rows.forEach((row) => {
      const date = new Date(row.reported_at);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      if (!months[monthKey]) months[monthKey] = [];
      months[monthKey].push(parseFloat(row.reported_weight_kg));
    });
    Object.entries(months).forEach(([monthKey, weights]) => {
      const avg = weights.reduce((a, b) => a + b, 0) / weights.length;
      const [year, month] = monthKey.split('-');
      chartData.push({
        date: monthKey,
        label: new Date(year, parseInt(month) - 1).toLocaleDateString('en-US', { month: 'short' }),
        value: avg - firstWeight,
      });
    });
  }

  return chartData;
}

async function getStreakLeaderboard(userId, periodStart, period) {
  // Get current user's streak data
  const userData = await getUserStreakData(userId, periodStart);

  // Get friends' data
  const friendsResult = await db.query(
    `SELECT f.friend_id
     FROM friendships f
     WHERE f.user_id = $1`,
    [userId]
  );
  const friendIds = friendsResult.rows.map((r) => r.friend_id);

  // Get streak data for all friends
  const friendsData = await Promise.all(
    friendIds.map((friendId) => getUserStreakData(friendId, periodStart))
  );

  // Combine and sort
  const allEntries = [
    { ...userData, is_current_user: true },
    ...friendsData.filter((f) => f !== null).map((f) => ({ ...f, is_current_user: false })),
  ];

  // Sort by current streak (descending)
  allEntries.sort((a, b) => b.current_streak - a.current_streak);

  // Assign ranks
  allEntries.forEach((entry, index) => {
    entry.rank = index + 1;
  });

  // Find current user's entry
  const currentUserEntry = allEntries.find((e) => e.is_current_user);

  // Get chart data for current user (streak days in period)
  const chartData = await getUserStreakChartData(userId, periodStart, period);

  return {
    user_rank: currentUserEntry?.rank || 1,
    user_data: currentUserEntry || userData,
    friends: allEntries.filter((e) => !e.is_current_user),
    chart_data: chartData,
  };
}

async function getUserStreakData(userId, periodStart) {
  // Get user info and streak data
  const result = await db.query(
    `SELECT
       u.id as user_id,
       u.name,
       u.profile_picture_url,
       COALESCE(s.current_streak, 0) as current_streak,
       COALESCE(s.longest_streak, 0) as longest_streak
     FROM users u
     LEFT JOIN user_streaks s ON s.user_id = u.id
     WHERE u.id = $1`,
    [userId]
  );

  if (result.rows.length === 0) return null;

  const user = result.rows[0];

  // Calculate consistency percentage for the period
  const daysInPeriod = Math.ceil((new Date() - periodStart) / (24 * 60 * 60 * 1000));
  const activeDaysResult = await db.query(
    `SELECT COUNT(DISTINCT DATE(logged_at)) as active_days
     FROM meals
     WHERE user_id = $1 AND logged_at >= $2`,
    [userId, periodStart]
  );
  const activeDays = parseInt(activeDaysResult.rows[0]?.active_days) || 0;
  const consistencyPercentage = Math.round((activeDays / daysInPeriod) * 100);

  return {
    user_id: user.user_id,
    name: user.name,
    profile_picture_url: user.profile_picture_url,
    current_streak: parseInt(user.current_streak) || 0,
    longest_streak: parseInt(user.longest_streak) || 0,
    consistency_percentage: consistencyPercentage,
    active_days: activeDays,
    days_in_period: daysInPeriod,
  };
}

async function getUserStreakChartData(userId, periodStart, period) {
  // Get daily activity for the period
  const result = await db.query(
    `SELECT DATE(logged_at) as date, COUNT(*) as meals_logged
     FROM meals
     WHERE user_id = $1 AND logged_at >= $2
     GROUP BY DATE(logged_at)
     ORDER BY DATE(logged_at)`,
    [userId, periodStart]
  );

  const chartData = [];

  if (period === 'W') {
    // Daily streak indicator (1 for active, 0 for not)
    const activeDays = new Set(result.rows.map((r) => r.date.toISOString().split('T')[0]));
    for (let i = 6; i >= 0; i--) {
      const date = new Date(new Date().getTime() - i * 24 * 60 * 60 * 1000);
      const dateStr = date.toISOString().split('T')[0];
      chartData.push({
        date: dateStr,
        label: date.toLocaleDateString('en-US', { weekday: 'short' }),
        value: activeDays.has(dateStr) ? 1 : 0,
      });
    }
  } else {
    // Weekly/Monthly summary of active days
    const activeDays = result.rows.map((r) => new Date(r.date));

    if (period === 'M') {
      // Group by week
      const weeks = [0, 0, 0, 0];
      activeDays.forEach((date) => {
        const weekNum = Math.min(3, Math.floor((new Date() - date) / (7 * 24 * 60 * 60 * 1000)));
        weeks[3 - weekNum]++;
      });
      weeks.forEach((count, i) => {
        chartData.push({
          date: `Week ${i + 1}`,
          label: `W${i + 1}`,
          value: count,
        });
      });
    } else {
      // Group by month
      const months = {};
      activeDays.forEach((date) => {
        const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        months[monthKey] = (months[monthKey] || 0) + 1;
      });
      Object.entries(months).forEach(([monthKey, count]) => {
        const [year, month] = monthKey.split('-');
        chartData.push({
          date: monthKey,
          label: new Date(year, parseInt(month) - 1).toLocaleDateString('en-US', { month: 'short' }),
          value: count,
        });
      });
    }
  }

  return chartData;
}
