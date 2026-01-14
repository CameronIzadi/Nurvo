const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../../shared/db/client');

/**
 * User login
 * POST /auth/login
 */
exports.handler = async (event) => {
  const headers = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
  };

  try {
    const body = JSON.parse(event.body);
    const { email, identifier, password } = body;
    const loginEmail = String(email || identifier || '').trim().toLowerCase();

    // Validate input
    if (!loginEmail || !password) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'Email and password are required' }),
      };
    }
    if (!loginEmail.includes('@')) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'Email and password are required' }),
      };
    }

    // Find user
    const result = await db.query(
      `SELECT u.id, u.email, u.password_hash, u.tier, u.trial_ends_at, u.created_at,
              u.name, u.profile_picture_url,
              s.status as subscription_status,
              p.height_cm, p.weight_kg, p.age, p.gender, p.goal, p.intensity,
              p.target_weight_change_per_week, p.allergies, p.food_dislikes,
              p.medical_conditions, p.metabolic_adjustment_factor,
              p.daily_calories, p.daily_protein_g, p.daily_carbs_g, p.daily_fat_g,
              p.meal_targets, p.has_completed_onboarding, p.user_id as profile_id
       FROM users u
       LEFT JOIN subscriptions s ON u.id = s.user_id AND s.status = 'active'
       LEFT JOIN user_profiles p ON u.id = p.user_id
       WHERE u.email = $1`,
      [loginEmail]
    );

    if (result.rows.length === 0) {
      return {
        statusCode: 401,
        headers,
        body: JSON.stringify({ error: 'Invalid email or password' }),
      };
    }

    const user = result.rows[0];

    // Check if password_hash exists (account might be incomplete)
    if (!user.password_hash) {
      console.error('User has no password hash:', user.email);
      return {
        statusCode: 401,
        headers,
        body: JSON.stringify({ error: 'Account setup incomplete. Please contact support or create a new account.' }),
      };
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password_hash);
    if (!isValidPassword) {
      return {
        statusCode: 401,
        headers,
        body: JSON.stringify({ error: 'Invalid email or password' }),
      };
    }

    // Generate JWT token
    const token = jwt.sign(
      { userId: user.id, email: user.email, tier: user.tier },
      process.env.JWT_SECRET,
      { expiresIn: '30d' }
    );

    // Build profile object if exists
    let mealTargets = user.meal_targets;
    if (mealTargets && typeof mealTargets === 'string') {
      try {
        mealTargets = JSON.parse(mealTargets);
      } catch (error) {
        console.warn('Login meal_targets parse error:', error.message);
        mealTargets = null;
      }
    }

    const profile = user.profile_id
      ? {
          height_cm: user.height_cm,
          weight_kg: user.weight_kg,
          age: user.age,
          gender: user.gender,
          goal: user.goal,
          intensity: user.intensity,
          target_weight_change_per_week: user.target_weight_change_per_week,
          allergies: user.allergies || [],
          food_dislikes: user.food_dislikes || [],
          medical_conditions: user.medical_conditions || [],
          metabolic_adjustment_factor: user.metabolic_adjustment_factor || 1,
          daily_calories: user.daily_calories,
          daily_protein_g: user.daily_protein_g,
          daily_carbs_g: user.daily_carbs_g,
          daily_fat_g: user.daily_fat_g,
          meal_targets: mealTargets || null,
        }
      : null;

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        token,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          tier: user.tier,
          subscription_status: user.subscription_status,
          trial_ends_at: user.trial_ends_at,
          created_at: user.created_at,
          profile_picture_url: user.profile_picture_url,
          profile,
          has_completed_onboarding: user.has_completed_onboarding ?? false,
        },
      }),
    };
  } catch (error) {
    console.error('Login error:', error);

    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        error: 'Failed to login',
        message: error.message,
      }),
    };
  }
};
