const { LambdaClient, InvokeCommand } = require('@aws-sdk/client-lambda');
const { analyzeFood } = require('../../shared/ai/geminiClient');
const { verifyToken, unauthorizedResponse } = require('../../shared/auth/verifyToken');

const lambda = new LambdaClient({ region: process.env.AWS_REGION || 'us-east-1' });
const STAGE = process.env.STAGE || 'staging';

/**
 * Orchestrator: Analyze food image using Gemini AI
 * Runs OUTSIDE VPC to access Gemini, invokes DB helpers for user context and rate limiting
 * POST /food/analyze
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
    const { image } = body;

    if (!image) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'Image is required' }),
      };
    }

    // Get user context (tier) from DB helper
    const contextResult = await lambda.send(new InvokeCommand({
      FunctionName: `ophem-api-${STAGE}-getUserContext`,
      InvocationType: 'RequestResponse',
      Payload: JSON.stringify({ userId }),
    }));

    const contextResponse = JSON.parse(Buffer.from(contextResult.Payload).toString());

    if (!contextResponse.success) {
      // If user not found, use default tier
      console.warn('Could not get user context, using defaults');
    }

    const tier = contextResponse.user?.tier || 'free';

    // Check rate limit via DB helper
    const rateCheckResult = await lambda.send(new InvokeCommand({
      FunctionName: `ophem-api-${STAGE}-updateUsage`,
      InvocationType: 'RequestResponse',
      Payload: JSON.stringify({
        userId,
        feature: 'photos',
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
          message: `You have used all your photo uploads. ${tier === 'free' ? 'Upgrade to Pro for more!' : 'Try again tomorrow.'}`,
          resetAt: rateCheck.resetAt,
        }),
      };
    }

    // Analyze the food image using Gemini AI
    const analysis = await analyzeFood(image, tier);

    // Increment usage counter via DB helper
    await lambda.send(new InvokeCommand({
      FunctionName: `ophem-api-${STAGE}-updateUsage`,
      InvocationType: 'Event', // Fire and forget
      Payload: JSON.stringify({
        userId,
        feature: 'photos',
        tier,
        action: 'increment',
      }),
    }));

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        data: analysis,
        usage: {
          remaining: rateCheck.remaining - 1,
        },
      }),
    };
  } catch (error) {
    console.error('Food analysis error:', error);

    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        error: 'Failed to analyze food image',
        message: error.message,
      }),
    };
  }
};
