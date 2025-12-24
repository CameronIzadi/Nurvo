const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET;

/**
 * Verify JWT token and extract user ID
 * @param {object} event - Lambda event object
 * @returns {{ userId: string, error?: string }}
 */
function verifyToken(event) {
  try {
    const authHeader = event.headers?.Authorization || event.headers?.authorization;

    if (!authHeader) {
      return { userId: null, error: 'No authorization header' };
    }

    const token = authHeader.replace('Bearer ', '');

    if (!token) {
      return { userId: null, error: 'No token provided' };
    }

    const decoded = jwt.verify(token, JWT_SECRET);

    return {
      userId: decoded.userId,
      tier: decoded.tier,
      email: decoded.email,
      error: null,
    };
  } catch (error) {
    console.error('Token verification error:', error.message);
    return { userId: null, error: 'Invalid or expired token' };
  }
}

/**
 * Create unauthorized response
 */
function unauthorizedResponse(message = 'Unauthorized') {
  return {
    statusCode: 401,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
    },
    body: JSON.stringify({ error: message }),
  };
}

module.exports = { verifyToken, unauthorizedResponse };
