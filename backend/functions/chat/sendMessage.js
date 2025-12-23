const { chat } = require('../../shared/ai/geminiClient');
const { checkRateLimit, incrementUsage } = require('../../shared/middleware/rateLimiter');
const db = require('../../shared/db/client');

/**
 * Send chat message and get AI response
 * POST /chat/message
 */
exports.handler = async (event) => {
  const headers = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
  };

  try {
    const body = JSON.parse(event.body);
    const { message } = body;

    if (!message || !message.trim()) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'Message is required' }),
      };
    }

    // Get user from auth token (JWT verification should be done by middleware/authorizer)
    // For now, extract from request context or use test user
    const userId = event.requestContext?.authorizer?.userId || 'test-user';

    // Get user info and profile
    const userResult = await db.query(
      `SELECT u.id, u.tier, p.goal, p.target_weight_change_per_week
       FROM users u
       LEFT JOIN user_profiles p ON u.id = p.user_id
       WHERE u.id = $1`,
      [userId]
    );

    const user = userResult.rows[0] || { tier: 'free' };
    const tier = user.tier || 'free';

    // Check rate limit
    const rateCheck = await checkRateLimit(userId, 'chat', tier);
    if (!rateCheck.allowed) {
      return {
        statusCode: 429,
        headers,
        body: JSON.stringify({
          error: 'Rate limit exceeded',
          message: `You have used all your chat messages. ${tier === 'free' ? 'Upgrade to Pro for more!' : 'Try again tomorrow.'}`,
          resetAt: rateCheck.resetAt,
        }),
      };
    }

    // Get conversation history (last 10 messages for context)
    const historyResult = await db.query(
      `SELECT role, content FROM chat_history
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT 10`,
      [userId]
    );
    const conversationHistory = historyResult.rows.reverse();

    // Get user's current program for context
    const programResult = await db.query(
      `SELECT daily_calories, daily_protein_g, daily_carbs_g, daily_fat_g
       FROM programs
       WHERE user_id = $1 AND is_active = true
       ORDER BY created_at DESC
       LIMIT 1`,
      [userId]
    );
    const program = programResult.rows[0] || null;

    // Build user profile for AI context
    const userProfile = {
      goal: user.goal,
      target_weight_change_per_week: user.target_weight_change_per_week,
    };

    // Get AI response using Gemini
    const aiResponse = await chat(message, conversationHistory, userProfile, program, tier);

    // Save user message to history
    await db.query(
      `INSERT INTO chat_history (user_id, role, content, created_at)
       VALUES ($1, 'user', $2, NOW())`,
      [userId, message]
    );

    // Save AI response to history
    await db.query(
      `INSERT INTO chat_history (user_id, role, content, created_at)
       VALUES ($1, 'assistant', $2, NOW())`,
      [userId, aiResponse]
    );

    // Increment usage counter
    await incrementUsage(userId, 'chat', tier);

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        response: aiResponse,
        usage: {
          remaining: rateCheck.remaining - 1,
        },
      }),
    };
  } catch (error) {
    console.error('Chat error:', error);

    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        error: 'Failed to process message',
        message: error.message,
      }),
    };
  }
};
