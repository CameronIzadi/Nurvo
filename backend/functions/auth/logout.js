const { verifyToken, unauthorizedResponse } = require('../../shared/auth/verifyToken');

/**
 * User logout
 * POST /auth/logout
 */
exports.handler = async (event) => {
  const headers = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
  };

  const { userId, error: authError } = verifyToken(event);
  if (authError || !userId) {
    return unauthorizedResponse(authError);
  }

  // Tokens are stateless; client should delete token locally.
  return {
    statusCode: 200,
    headers,
    body: JSON.stringify({ success: true }),
  };
};
