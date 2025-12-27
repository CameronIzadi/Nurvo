const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../../shared/db/client');

/**
 * User signup
 * POST /auth/signup
 */
exports.handler = async (event) => {
  const headers = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
  };

  try {
    const body = JSON.parse(event.body);
    const { email, password, username } = body;

    const normalizedEmail = email?.trim().toLowerCase();
    const normalizedUsername = username?.trim().toLowerCase();

    // Validate input
    if (!normalizedEmail || !password || !normalizedUsername) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'Email, username, and password are required' }),
      };
    }

    const usernamePattern = /^[a-z0-9_]{3,20}$/;
    if (!usernamePattern.test(normalizedUsername) || normalizedUsername.includes('@')) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({
          error: 'Username must be 3-20 characters and use letters, numbers, or underscores only',
        }),
      };
    }

    if (password.length < 8) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'Password must be at least 8 characters' }),
      };
    }

    // Check if user already exists
    const existingUser = await db.query(
      'SELECT id FROM users WHERE email = $1 OR username = $2',
      [normalizedEmail, normalizedUsername]
    );
    if (existingUser.rows.length > 0) {
      return {
        statusCode: 409,
        headers,
        body: JSON.stringify({ error: 'User already exists with this email or username' }),
      };
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 12);

    // Calculate trial end date (7 days from now)
    const trialEndsAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    // Create user
    const result = await db.query(
      `INSERT INTO users (email, username, password_hash, tier, trial_ends_at, created_at, updated_at)
       VALUES ($1, $2, $3, 'free', $4, NOW(), NOW())
       RETURNING id, email, username, tier, trial_ends_at, created_at`,
      [normalizedEmail, normalizedUsername, passwordHash, trialEndsAt]
    );

    const user = result.rows[0];

    // Generate JWT token
    const token = jwt.sign(
      { userId: user.id, email: user.email, tier: user.tier },
      process.env.JWT_SECRET,
      { expiresIn: '30d' }
    );

    return {
      statusCode: 201,
      headers,
      body: JSON.stringify({
        success: true,
        token,
        user: {
          id: user.id,
          email: user.email,
          username: user.username,
          tier: user.tier,
          subscription_status: null,
          trial_ends_at: user.trial_ends_at,
          profile: null,
          has_completed_onboarding: false,
        },
      }),
    };
  } catch (error) {
    console.error('Signup error:', error);

    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        error: 'Failed to create account',
        message: error.message,
      }),
    };
  }
};
