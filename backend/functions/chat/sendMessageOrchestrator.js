const { LambdaClient, InvokeCommand } = require('@aws-sdk/client-lambda');
const { chat } = require('../../shared/ai/geminiClient');
const { verifyToken, unauthorizedResponse } = require('../../shared/auth/verifyToken');

const lambda = new LambdaClient({ region: process.env.AWS_REGION || 'us-east-1' });
const STAGE = process.env.STAGE || 'staging';

/**
 * Orchestrator: Send chat message and get AI response using Gemini
 * Runs OUTSIDE VPC to access Gemini, invokes DB helpers for context and persistence
 * POST /chat/message
 */
exports.handler = async (event) => {
  const headers = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
  };

  try {
    // Verify JWT token
    const { userId, error: authError } = verifyToken(event);
    if (authError || !userId) {
      return unauthorizedResponse(authError);
    }

    const body = JSON.parse(event.body);
    const { message } = body;

    if (!message || !message.trim()) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'Message is required' }),
      };
    }

    // Get user context (tier, profile, program, chat history) from DB helper
    const contextResult = await lambda.send(new InvokeCommand({
      FunctionName: `ophem-api-${STAGE}-getUserContext`,
      InvocationType: 'RequestResponse',
      Payload: JSON.stringify({
        userId,
        includeProgram: true,
        includeChatHistory: true,
      }),
    }));

    const contextResponse = JSON.parse(Buffer.from(contextResult.Payload).toString());
    const tier = contextResponse.user?.tier || 'free';
    const profile = contextResponse.profile || {};
    const program = contextResponse.program || null;
    const conversationHistory = contextResponse.chatHistory || [];

    // Check rate limit via DB helper
    const rateCheckResult = await lambda.send(new InvokeCommand({
      FunctionName: `ophem-api-${STAGE}-updateUsage`,
      InvocationType: 'RequestResponse',
      Payload: JSON.stringify({
        userId,
        feature: 'chat',
        tier,
        action: 'check',
      }),
    }));

    const rateCheck = JSON.parse(Buffer.from(rateCheckResult.Payload).toString());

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

    // Build user profile for AI context
    const userProfile = {
      goal: profile.goal,
      target_weight_change_per_week: profile.target_weight_change_per_week,
    };

    // Get AI response using Gemini
    const aiResponse = await chat(message, conversationHistory, userProfile, program, tier);

    // Save messages to DB via helper (fire and forget for speed)
    await lambda.send(new InvokeCommand({
      FunctionName: `ophem-api-${STAGE}-saveChatMessages`,
      InvocationType: 'Event', // Async - don't wait
      Payload: JSON.stringify({
        userId,
        userMessage: message,
        aiResponse,
      }),
    }));

    // Increment usage counter via DB helper (fire and forget)
    await lambda.send(new InvokeCommand({
      FunctionName: `ophem-api-${STAGE}-updateUsage`,
      InvocationType: 'Event',
      Payload: JSON.stringify({
        userId,
        feature: 'chat',
        tier,
        action: 'increment',
      }),
    }));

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
