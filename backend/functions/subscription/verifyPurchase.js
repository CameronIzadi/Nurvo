const db = require('../../shared/db/client');
const { verifyToken, unauthorizedResponse } = require('../../shared/auth/verifyToken');

/**
 * Verify purchase (placeholder)
 * POST /subscription/verify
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

    const result = await db.query(
      `SELECT u.tier,
              s.status, s.product_id, s.platform,
              s.purchased_at, s.expires_at, s.revenuecat_customer_id
       FROM users u
       LEFT JOIN subscriptions s ON u.id = s.user_id
       WHERE u.id = $1
       ORDER BY s.created_at DESC
       LIMIT 1`,
      [userId]
    );

    const row = result.rows[0] || {};

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: false,
        message: 'Purchase verification is handled via RevenueCat webhooks.',
        subscription: {
          tier: row.tier || null,
          status: row.status || null,
          product_id: row.product_id || null,
          platform: row.platform || null,
          purchased_at: row.purchased_at || null,
          expires_at: row.expires_at || null,
          revenuecat_customer_id: row.revenuecat_customer_id || null,
        },
      }),
    };
  } catch (error) {
    console.error('Verify purchase error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        error: 'Failed to verify purchase',
        message: error.message,
      }),
    };
  }
};
