const { sendFeedbackEmail } = require("../../shared/email/sendFeedbackEmail");
const { verifyToken, unauthorizedResponse } = require("../../shared/auth/verifyToken");

/**
 * Handle feedback and bug report submissions
 * POST /user/feedback
 */
exports.handler = async (event) => {
  const headers = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
  };

  try {
    // Optional: identify user if token provided
    let userEmail = "anonymous";
    const { userId, error: authError } = verifyToken(event);

    // We'll allow anonymous feedback but note the user if authenticated
    if (!authError && userId) {
      // In a real app we might fetch the email from DB, 
      // but for now we'll rely on the body or just note auth status.
    }

    const body = JSON.parse(event.body || "{}");
    const { message, email, type = "feedback" } = body;

    if (!message || !message.trim()) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: "Message is required" }),
      };
    }

    const senderEmail = email || userEmail;

    await sendFeedbackEmail({
      subject: `[Nurvo ${type.toUpperCase()}] New submission`,
      replyTo: email ? [email] : undefined,
      text: `
Type: ${type}
Sender: ${senderEmail}
Authenticated User ID: ${userId || "None"}

Message:
${message.trim()}
      `.trim()
    });

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ success: true }),
    };
  } catch (error) {
    console.error('Submit feedback error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        error: 'Failed to send feedback',
        message: error.message,
      }),
    };
  }
};
