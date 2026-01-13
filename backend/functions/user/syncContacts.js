const db = require('../../shared/db/client');
const { verifyToken, unauthorizedResponse } = require('../../shared/auth/verifyToken');

/**
 * Sync phone contacts to find friends
 * POST /user/contacts/sync
 *
 * Input: {
 *   phone_hashes: string[],      - SHA-256 hashes of contact phone numbers
 *   user_phone_hash?: string     - SHA-256 hash of the user's own phone number
 * }
 * Output: { success: true, friends_found: number, friends: Friend[] }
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

    const body = JSON.parse(event.body || '{}');
    const { phone_hashes, user_phone_hash } = body;

    if (!Array.isArray(phone_hashes) || phone_hashes.length === 0) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'phone_hashes array is required' }),
      };
    }

    // Validate and store user's own phone hash if provided
    const validUserHash = typeof user_phone_hash === 'string' && /^[a-f0-9]{64}$/i.test(user_phone_hash)
      ? user_phone_hash.toLowerCase()
      : null;

    // Validate hashes (should be 64 char hex strings)
    const validHashes = phone_hashes.filter(
      (h) => typeof h === 'string' && /^[a-f0-9]{64}$/i.test(h)
    );

    if (validHashes.length === 0) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'No valid phone hashes provided' }),
      };
    }

    // Start transaction
    await db.query('BEGIN');

    try {
      // Delete existing contacts for this user
      await db.query('DELETE FROM user_contacts WHERE user_id = $1', [userId]);

      // Insert new contacts (batch insert)
      if (validHashes.length > 0) {
        const values = validHashes
          .map((_, i) => `($1, $${i + 2})`)
          .join(', ');
        await db.query(
          `INSERT INTO user_contacts (user_id, phone_hash) VALUES ${values}
           ON CONFLICT (user_id, phone_hash) DO NOTHING`,
          [userId, ...validHashes]
        );
      }

      // Find mutual friends:
      // Users who have my phone number in their contacts AND whose phone I have in my contacts
      // This requires users to have their phone_hash set in the users table
      const mutualFriendsResult = await db.query(
        `SELECT DISTINCT u.id, u.name, u.profile_picture_url
         FROM users u
         -- They have my phone in their contacts
         INNER JOIN user_contacts their_contacts ON their_contacts.user_id = u.id
         -- I have their phone in my contacts
         INNER JOIN user_contacts my_contacts ON my_contacts.user_id = $1
         WHERE
           -- Their phone_hash matches one of my contacts
           u.phone_hash = my_contacts.phone_hash
           -- My phone_hash matches one of their contacts
           AND their_contacts.phone_hash = (SELECT phone_hash FROM users WHERE id = $1)
           -- Not myself
           AND u.id != $1
           -- They have a phone_hash set
           AND u.phone_hash IS NOT NULL`,
        [userId]
      );

      const mutualFriends = mutualFriendsResult.rows;

      // Create friendship records (bidirectional)
      for (const friend of mutualFriends) {
        // Insert both directions
        await db.query(
          `INSERT INTO friendships (user_id, friend_id)
           VALUES ($1, $2), ($2, $1)
           ON CONFLICT (user_id, friend_id) DO NOTHING`,
          [userId, friend.id]
        );
      }

      // Update user's contacts_synced_at timestamp and phone_hash if provided
      if (validUserHash) {
        await db.query(
          'UPDATE users SET contacts_synced_at = NOW(), phone_hash = $2 WHERE id = $1',
          [userId, validUserHash]
        );
      } else {
        await db.query(
          'UPDATE users SET contacts_synced_at = NOW() WHERE id = $1',
          [userId]
        );
      }

      await db.query('COMMIT');

      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          success: true,
          contacts_stored: validHashes.length,
          friends_found: mutualFriends.length,
          friends: mutualFriends.map((f) => ({
            id: f.id,
            name: f.name,
            profile_picture_url: f.profile_picture_url,
          })),
        }),
      };
    } catch (txError) {
      await db.query('ROLLBACK');
      throw txError;
    }
  } catch (error) {
    console.error('Sync contacts error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        error: 'Failed to sync contacts',
        message: error.message,
      }),
    };
  }
};
