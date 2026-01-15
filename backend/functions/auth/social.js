const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');
const jwksRsa = require('jwks-rsa');
const jwtLib = require('jsonwebtoken');
const db = require('../../shared/db/client');

// Google OAuth client - uses iOS client ID
const googleClient = new OAuth2Client(process.env.GOOGLE_IOS_CLIENT_ID);

// Apple JWKS client for verifying Apple identity tokens
const appleJwksClient = jwksRsa({
  jwksUri: 'https://appleid.apple.com/auth/keys',
  cache: true,
  cacheMaxAge: 86400000, // 24 hours
});

/**
 * Verify Google ID token
 * Returns { sub, email, name } on success
 */
async function verifyGoogleToken(idToken) {
  try {
    // Accept tokens from any of our client IDs (iOS, Android, Web)
    const ticket = await googleClient.verifyIdToken({
      idToken,
      audience: [
        process.env.GOOGLE_IOS_CLIENT_ID,
        process.env.GOOGLE_ANDROID_CLIENT_ID,
        process.env.GOOGLE_WEB_CLIENT_ID,
      ].filter(Boolean),
    });

    const payload = ticket.getPayload();
    return {
      sub: payload.sub,
      email: payload.email,
      name: payload.name || null,
      email_verified: payload.email_verified,
    };
  } catch (error) {
    console.error('Google token verification failed:', error.message);
    throw new Error('Invalid Google token');
  }
}

/**
 * Verify Apple identity token
 * Returns { sub, email } on success
 */
async function verifyAppleToken(identityToken) {
  try {
    // Decode the token header to get the key ID
    const decodedHeader = jwtLib.decode(identityToken, { complete: true });
    if (!decodedHeader || !decodedHeader.header) {
      throw new Error('Invalid token format');
    }

    const kid = decodedHeader.header.kid;

    // Get the signing key from Apple's JWKS
    const key = await new Promise((resolve, reject) => {
      appleJwksClient.getSigningKey(kid, (err, signingKey) => {
        if (err) reject(err);
        else resolve(signingKey.getPublicKey());
      });
    });

    // Verify the token
    const payload = jwtLib.verify(identityToken, key, {
      algorithms: ['RS256'],
      issuer: 'https://appleid.apple.com',
      audience: process.env.APPLE_BUNDLE_ID || 'com.nurvo.app',
    });

    return {
      sub: payload.sub,
      email: payload.email || null,
      email_verified: payload.email_verified === 'true' || payload.email_verified === true,
    };
  } catch (error) {
    console.error('Apple token verification failed:', error.message);
    throw new Error('Invalid Apple token');
  }
}

/**
 * Social authentication (Google/Apple Sign In)
 * POST /auth/social
 */
exports.handler = async (event) => {
  const headers = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
  };

  try {
    const body = JSON.parse(event.body);
    const { provider, id_token, name: providedName } = body;

    // Validate input
    if (!provider || !['google', 'apple'].includes(provider)) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'Invalid provider. Must be "google" or "apple"' }),
      };
    }

    if (!id_token) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'ID token is required' }),
      };
    }

    // Verify token based on provider
    let tokenData;
    try {
      if (provider === 'google') {
        tokenData = await verifyGoogleToken(id_token);
      } else {
        tokenData = await verifyAppleToken(id_token);
      }
    } catch (verifyError) {
      return {
        statusCode: 401,
        headers,
        body: JSON.stringify({ error: verifyError.message }),
      };
    }

    const { sub: providerUserId, email: tokenEmail, name: tokenName } = tokenData;

    // Apple sometimes doesn't return email after first sign-in
    // In that case, we must look up by provider_user_id
    const email = tokenEmail?.toLowerCase().trim();
    const name = providedName?.trim() || tokenName || null;

    // Check if user already exists by provider_user_id
    let existingUserResult = await db.query(
      `SELECT u.id, u.email, u.name, u.tier, u.trial_ends_at, u.created_at,
              u.profile_picture_url, u.auth_provider, u.provider_user_id,
              s.status as subscription_status,
              p.height_cm, p.weight_kg, p.age, p.gender, p.goal, p.intensity,
              p.target_weight_change_per_week, p.allergies, p.food_dislikes,
              p.medical_conditions, p.metabolic_adjustment_factor,
              p.daily_calories, p.daily_protein_g, p.daily_carbs_g, p.daily_fat_g,
              p.meal_targets, p.has_completed_onboarding, p.user_id as profile_id
       FROM users u
       LEFT JOIN subscriptions s ON u.id = s.user_id AND s.status = 'active'
       LEFT JOIN user_profiles p ON u.id = p.user_id
       WHERE u.auth_provider = $1 AND u.provider_user_id = $2`,
      [provider, providerUserId]
    );

    let user;
    let isNewUser = false;

    if (existingUserResult.rows.length > 0) {
      // User exists with this OAuth provider - log them in
      user = existingUserResult.rows[0];

      // Update email/name if they've changed
      if (email && email !== user.email) {
        await db.query(
          'UPDATE users SET email = $1, updated_at = NOW() WHERE id = $2',
          [email, user.id]
        );
        user.email = email;
      }
    } else if (email) {
      // Check if user exists with this email (might have signed up with email/password)
      const emailUserResult = await db.query(
        `SELECT u.id, u.email, u.name, u.tier, u.trial_ends_at, u.created_at,
                u.profile_picture_url, u.auth_provider, u.provider_user_id,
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
        [email]
      );

      if (emailUserResult.rows.length > 0) {
        // User exists with this email - link OAuth provider to existing account
        user = emailUserResult.rows[0];

        // Only link if they don't already have a different OAuth provider
        if (user.auth_provider === 'email' || user.auth_provider === provider) {
          await db.query(
            `UPDATE users SET auth_provider = $1, provider_user_id = $2, updated_at = NOW()
             WHERE id = $3`,
            [provider, providerUserId, user.id]
          );
          user.auth_provider = provider;
          user.provider_user_id = providerUserId;
        } else {
          // User has a different OAuth provider linked
          return {
            statusCode: 409,
            headers,
            body: JSON.stringify({
              error: `This email is already associated with ${user.auth_provider} sign-in. Please use that method to log in.`,
            }),
          };
        }
      } else {
        // Create new user
        isNewUser = true;
        const trialEndsAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

        const insertResult = await db.query(
          `INSERT INTO users (email, name, auth_provider, provider_user_id, tier, trial_ends_at, created_at, updated_at)
           VALUES ($1, $2, $3, $4, 'free', $5, NOW(), NOW())
           RETURNING id, email, name, tier, trial_ends_at, created_at, profile_picture_url, auth_provider`,
          [email, name, provider, providerUserId, trialEndsAt]
        );

        user = {
          ...insertResult.rows[0],
          subscription_status: null,
          profile_id: null,
        };
      }
    } else {
      // No email from provider and no existing user with this provider_user_id
      // This can happen with Apple if user hides email and this is first sign-in
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({
          error: 'Email is required for first-time sign up. Please share your email with the app.',
        }),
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
        console.warn('Social auth meal_targets parse error:', error.message);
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
      statusCode: isNewUser ? 201 : 200,
      headers,
      body: JSON.stringify({
        success: true,
        token,
        is_new_user: isNewUser,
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
    console.error('Social auth error:', error);

    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        error: 'Failed to authenticate',
        message: error.message,
      }),
    };
  }
};
