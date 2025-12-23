const db = require('../../shared/db/client');
const { verifyToken, unauthorizedResponse } = require('../../shared/auth/verifyToken');

/**
 * Get chat history for user
 * GET /chat/history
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

    const result = await db.query(
      `SELECT id, role, content, created_at as timestamp
       FROM chat_history
       WHERE user_id = $1
       ORDER BY created_at ASC
       LIMIT 100`,
      [userId]
    );

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        messages: result.rows,
      }),
    };
  } catch (error) {
    console.error('Get chat history error:', error);

    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        error: 'Failed to get chat history',
        message: error.message,
      }),
    };
  }
};
