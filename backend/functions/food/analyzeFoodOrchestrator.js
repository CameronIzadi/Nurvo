const { LambdaClient, InvokeCommand } = require('@aws-sdk/client-lambda');
const multipart = require('lambda-multipart-parser');
const { analyzeFood } = require('../../shared/ai/geminiClient');
const { verifyToken, unauthorizedResponse } = require('../../shared/auth/verifyToken');

const lambda = new LambdaClient({ region: process.env.AWS_REGION || 'us-east-1' });
const STAGE = process.env.STAGE || 'staging';

const getHeader = (headers, name) => {
  if (!headers) return undefined;
  return headers[name] || headers[name.toLowerCase()] || headers[name.toUpperCase()];
};

const isMultipartRequest = (event) => {
  const contentType = getHeader(event.headers, 'content-type');
  return typeof contentType === 'string' && contentType.includes('multipart/form-data');
};

const parseImagePayload = async (event) => {
  if (isMultipartRequest(event)) {
    const result = await multipart.parse(event);
    const file = result?.files?.[0];
    if (!file || !file.content) {
      throw new Error('Image file is required');
    }
    return {
      imageBase64: file.content.toString('base64'),
      mimeType: file.contentType || file.mimetype || 'image/jpeg',
    };
  }

  const rawBody = event.isBase64Encoded
    ? Buffer.from(event.body || '', 'base64').toString('utf8')
    : event.body;
  const body = rawBody ? JSON.parse(rawBody) : {};
  if (!body.image) {
    throw new Error('Image is required');
  }
  return {
    imageBase64: body.image,
    mimeType: body.mime_type || body.mimeType || 'image/jpeg',
  };
};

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

    let imageBase64;
    let mimeType;
    try {
      const parsed = await parseImagePayload(event);
      imageBase64 = parsed.imageBase64;
      mimeType = parsed.mimeType;
    } catch (parseError) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: parseError.message || 'Image is required' }),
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

    // Check and increment rate limit via DB helper
    const rateCheckResult = await lambda.send(new InvokeCommand({
      FunctionName: `ophem-api-${STAGE}-updateUsage`,
      InvocationType: 'RequestResponse',
      Payload: JSON.stringify({
        userId,
        feature: 'photos',
        tier,
        action: 'checkAndIncrement',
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
    const analysis = await analyzeFood(imageBase64, tier, mimeType);

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        data: analysis,
        usage: {
          remaining: rateCheck.remaining,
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
