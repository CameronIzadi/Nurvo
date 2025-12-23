const db = require('../../shared/db/client');

/**
 * DB Helper: Save chat messages to history
 * Invoked by orchestrator Lambda (not directly by API Gateway)
 */
exports.handler = async (event) => {
  try {
    const { userId, userMessage, aiResponse } = event;

    if (!userId) {
      return {
        success: false,
        error: 'Missing userId',
      };
    }

    // Save user message
    if (userMessage) {
      await db.query(
        `INSERT INTO chat_history (user_id, role, content, created_at)
         VALUES ($1, 'user', $2, NOW())`,
        [userId, userMessage]
      );
    }

    // Save AI response
    if (aiResponse) {
      await db.query(
        `INSERT INTO chat_history (user_id, role, content, created_at)
         VALUES ($1, 'assistant', $2, NOW())`,
        [userId, aiResponse]
      );
    }

    return {
      success: true,
    };
  } catch (error) {
    console.error('saveChatMessages error:', error);
    return {
      success: false,
      error: error.message,
    };
  }
};
