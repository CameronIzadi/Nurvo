const db = require('../../shared/db/client');
const { verifyToken, unauthorizedResponse } = require('../../shared/auth/verifyToken');

/**
 * Get user's usage statistics
 * GET /user/usage
 */
exports.handler = async (event) => {
  const headers = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
  };

  try {
    // Verify JWT token
    const { userId, error: authError } = verifyToken(event);
    if (authError || !userId) {
      return unauthorizedResponse(authError);
    }

    // Get today's date boundaries
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // Get start of week (Sunday)
    const startOfWeek = new Date(today);
    startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay());

    // Count photos this week
    const photosWeekResult = await db.query(
      `SELECT COUNT(*) as count FROM meals
       WHERE user_id = $1 AND logged_at >= $2`,
      [userId, startOfWeek]
    );

    // Count photos today
    const photosTodayResult = await db.query(
      `SELECT COUNT(*) as count FROM meals
       WHERE user_id = $1 AND logged_at >= $2 AND logged_at < $3`,
      [userId, today, tomorrow]
    );

    // Count chat messages today
    const chatTodayResult = await db.query(
      `SELECT COUNT(*) as count FROM chat_history
       WHERE user_id = $1 AND role = 'user' AND created_at >= $2 AND created_at < $3`,
      [userId, today, tomorrow]
    );

    // Count program tweaks
    const programTweaksResult = await db.query(
      `SELECT COUNT(*) as count FROM programs
       WHERE user_id = $1`,
      [userId]
    );

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        usage: {
          photos_this_week: parseInt(photosWeekResult.rows[0].count, 10),
          photos_today: parseInt(photosTodayResult.rows[0].count, 10),
          chat_today: parseInt(chatTodayResult.rows[0].count, 10),
          program_tweaks_used: Math.max(0, parseInt(programTweaksResult.rows[0].count, 10) - 1),
        },
      }),
    };
  } catch (error) {
    console.error('Get usage error:', error);

    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        error: 'Failed to get usage',
        message: error.message,
      }),
    };
  }
};
