const db = require('../../shared/db/client');

/**
 * RevenueCat webhook handler for subscription events
 * POST /webhooks/revenuecat
 */
exports.handler = async (event) => {
  const headers = {
    'Content-Type': 'application/json',
  };

  try {
    const webhookSecret = process.env.REVENUECAT_WEBHOOK_SECRET;
    if (webhookSecret) {
      const authHeader = event.headers?.Authorization || event.headers?.authorization;
      if (authHeader !== `Bearer ${webhookSecret}`) {
        return {
          statusCode: 401,
          headers,
          body: JSON.stringify({ error: 'Unauthorized' }),
        };
      }
    }

    const body = JSON.parse(event.body);
    const { event: rcEvent } = body;

    if (!rcEvent) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'Invalid webhook payload' }),
      };
    }

    const {
      type,
      app_user_id,
      product_id,
      expiration_at_ms,
      purchased_at_ms,
    } = rcEvent;

    console.log(`RevenueCat webhook: ${type} for user ${app_user_id}`);

    // Find user by RevenueCat app_user_id (stored as external_id or email)
    const userResult = await db.query(
      `SELECT id FROM users WHERE id = $1 OR email = $1`,
      [app_user_id]
    );

    if (userResult.rows.length === 0) {
      console.warn(`User not found for RevenueCat ID: ${app_user_id}`);
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ received: true, warning: 'User not found' }),
      };
    }

    const userId = userResult.rows[0].id;

    switch (type) {
      case 'INITIAL_PURCHASE':
      case 'RENEWAL':
      case 'PRODUCT_CHANGE':
        // Activate/update subscription
        await db.query(
          `INSERT INTO subscriptions (user_id, product_id, status, purchased_at, expires_at, updated_at)
           VALUES ($1, $2, 'active', $3, $4, NOW())
           ON CONFLICT (user_id) DO UPDATE SET
             product_id = EXCLUDED.product_id,
             status = 'active',
             expires_at = EXCLUDED.expires_at,
             updated_at = NOW()`,
          [
            userId,
            product_id,
            purchased_at_ms ? new Date(purchased_at_ms) : new Date(),
            expiration_at_ms ? new Date(expiration_at_ms) : null,
          ]
        );

        // Upgrade user tier to pro
        await db.query(
          `UPDATE users SET tier = 'pro', updated_at = NOW() WHERE id = $1`,
          [userId]
        );
        break;

      case 'CANCELLATION':
        // Mark subscription as canceled (will expire at end of period)
        await db.query(
          `UPDATE subscriptions SET status = 'canceled', updated_at = NOW() WHERE user_id = $1`,
          [userId]
        );
        break;

      case 'EXPIRATION':
        // Subscription expired
        await db.query(
          `UPDATE subscriptions SET status = 'expired', updated_at = NOW() WHERE user_id = $1`,
          [userId]
        );

        // Downgrade user tier to free
        await db.query(
          `UPDATE users SET tier = 'free', updated_at = NOW() WHERE id = $1`,
          [userId]
        );
        break;

      case 'BILLING_ISSUE':
        // Payment failed
        await db.query(
          `UPDATE subscriptions SET status = 'billing_issue', updated_at = NOW() WHERE user_id = $1`,
          [userId]
        );
        break;

      default:
        console.log(`Unhandled RevenueCat event type: ${type}`);
    }

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ received: true }),
    };
  } catch (error) {
    console.error('RevenueCat webhook error:', error);

    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        error: 'Webhook processing failed',
        message: error.message,
      }),
    };
  }
};
