const db = require('../../shared/db/client');
const { verifyToken, unauthorizedResponse } = require('../../shared/auth/verifyToken');

/**
 * Get user's friends list
 * GET /user/friends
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

    // Check if user has synced contacts
    const userResult = await db.query(
      'SELECT contacts_synced_at FROM users WHERE id = $1',
      [userId]
    );

    const contactsSynced = !!userResult.rows[0]?.contacts_synced_at;

    // Get friends
    const friendsResult = await db.query(
      `SELECT u.id, u.name, u.profile_picture_url, f.created_at as friends_since
       FROM friendships f
       INNER JOIN users u ON u.id = f.friend_id
       WHERE f.user_id = $1
       ORDER BY u.name ASC`,
      [userId]
    );

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        contacts_synced: contactsSynced,
        friends_count: friendsResult.rows.length,
        friends: friendsResult.rows.map((f) => ({
          id: f.id,
          name: f.name,
          profile_picture_url: f.profile_picture_url,
          friends_since: f.friends_since,
        })),
      }),
    };
  } catch (error) {
    console.error('Get friends error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        error: 'Failed to get friends',
        message: error.message,
      }),
    };
  }
};
