const { verifyToken, unauthorizedResponse } = require('../../shared/auth/verifyToken');
const db = require('../../shared/db/client');

/**
 * Get user's progress photos for before/after comparison
 * GET /user/progress-photos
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

    // Get all progress photos for the user, ordered by date
    const result = await db.query(
      `SELECT id, photo_url, photo_type, weight_kg, notes, taken_at, created_at
       FROM progress_photos
       WHERE user_id = $1
       ORDER BY taken_at ASC`,
      [userId]
    );

    // Also get the before_photo_url from user_profiles for quick access
    const profileResult = await db.query(
      `SELECT before_photo_url FROM user_profiles WHERE user_id = $1`,
      [userId]
    );

    const beforePhotoUrl = profileResult.rows[0]?.before_photo_url || null;

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        photos: result.rows,
        before_photo_url: beforePhotoUrl,
        total: result.rows.length,
      }),
    };
  } catch (error) {
    console.error('Get progress photos error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        error: 'Failed to get progress photos',
        message: error.message,
      }),
    };
  }
};
