const { LambdaClient, InvokeCommand } = require('@aws-sdk/client-lambda');
const { parseProgram } = require('../../shared/ai/geminiClient');
const { verifyToken, unauthorizedResponse } = require('../../shared/auth/verifyToken');

const lambda = new LambdaClient({ region: process.env.AWS_REGION || 'us-east-1' });
const STAGE = process.env.STAGE || 'staging';

/**
 * Orchestrator: Upload and parse existing program using Gemini OCR
 * Runs OUTSIDE VPC to access Gemini, invokes DB helper for persistence
 * POST /programs/upload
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
    const { image, text } = body;

    if (!image && !text) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'Either image or text is required' }),
      };
    }

    // Get user context (tier) from DB helper
    const contextResult = await lambda.send(new InvokeCommand({
      FunctionName: `ophem-api-${STAGE}-getUserContext`,
      InvocationType: 'RequestResponse',
      Payload: JSON.stringify({ userId, includeProgram: true }),
    }));

    const contextResponse = JSON.parse(Buffer.from(contextResult.Payload).toString());
    const tier = contextResponse.user?.tier || 'free';
    const hasProgram = !!contextResponse.program;

    // Check program create/tweak limits
    const programFeature = hasProgram ? 'program_tweaks' : 'program_creates';
    const rateCheckResult = await lambda.send(new InvokeCommand({
      FunctionName: `ophem-api-${STAGE}-updateUsage`,
      InvocationType: 'RequestResponse',
      Payload: JSON.stringify({
        userId,
        feature: programFeature,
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
          message: hasProgram
            ? 'You have used all your program tweaks. Upgrade to Pro for more!'
            : 'You have already created your free program. Upgrade to Pro for more!',
          resetAt: rateCheck.resetAt,
        }),
      };
    }

    // Parse the program using Gemini AI (OCR for images)
    const type = image ? 'image' : 'text';
    const content = image || text;
    const parsedProgram = await parseProgram(content, type, tier);

    // Save to database via VPC helper Lambda
    const saveResult = await lambda.send(new InvokeCommand({
      FunctionName: `ophem-api-${STAGE}-saveProgram`,
      InvocationType: 'RequestResponse',
      Payload: JSON.stringify({
        userId,
        profileData: null, // Uploaded programs don't update profile
        program: parsedProgram,
        isUploaded: true,
      }),
    }));

    const saveResponse = JSON.parse(Buffer.from(saveResult.Payload).toString());

    if (!saveResponse.success) {
      throw new Error(saveResponse.error || 'Failed to save program');
    }

    // Increment program usage counter (fire and forget)
    await lambda.send(new InvokeCommand({
      FunctionName: `ophem-api-${STAGE}-updateUsage`,
      InvocationType: 'Event',
      Payload: JSON.stringify({
        userId,
        feature: programFeature,
        tier,
        action: 'increment',
      }),
    }));

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        data: {
          id: saveResponse.programId,
          ...parsedProgram,
        },
      }),
    };
  } catch (error) {
    console.error('Upload program error:', error);

    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        error: 'Failed to parse program',
        message: error.message,
      }),
    };
  }
};
