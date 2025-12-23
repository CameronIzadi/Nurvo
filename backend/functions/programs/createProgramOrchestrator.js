const { LambdaClient, InvokeCommand } = require('@aws-sdk/client-lambda');
const { generateProgram } = require('../../shared/ai/geminiClient');
const { verifyToken, unauthorizedResponse } = require('../../shared/auth/verifyToken');

const lambda = new LambdaClient({ region: process.env.AWS_REGION || 'us-east-1' });
const STAGE = process.env.STAGE || 'staging';

/**
 * Orchestrator: Create personalized program using Gemini AI
 * Runs OUTSIDE VPC to access Gemini, invokes DB helper for persistence
 * POST /programs/create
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
    const profileData = body;

    // Validate required fields
    const requiredFields = ['height_cm', 'weight_kg', 'age', 'gender', 'goal', 'intensity'];
    for (const field of requiredFields) {
      if (!profileData[field]) {
        return {
          statusCode: 400,
          headers,
          body: JSON.stringify({ error: `Missing required field: ${field}` }),
        };
      }
    }

    // Get user context (tier) from DB helper
    const contextResult = await lambda.send(new InvokeCommand({
      FunctionName: `ophem-api-${STAGE}-getUserContext`,
      InvocationType: 'RequestResponse',
      Payload: JSON.stringify({ userId }),
    }));

    const contextResponse = JSON.parse(Buffer.from(contextResult.Payload).toString());
    const tier = contextResponse.user?.tier || 'free';

    // Add target weight change based on intensity
    const intensityMap = {
      low: 0.5,
      medium: 1.0,
      high: 1.75,
    };
    profileData.target_weight_change_per_week = intensityMap[profileData.intensity] || 1.0;

    // Generate program using Gemini AI (this needs internet access)
    const program = await generateProgram(profileData, tier);

    // Save to database via VPC helper Lambda
    const saveResult = await lambda.send(new InvokeCommand({
      FunctionName: `ophem-api-${STAGE}-saveProgram`,
      InvocationType: 'RequestResponse',
      Payload: JSON.stringify({
        userId,
        profileData,
        program,
        isUploaded: false,
      }),
    }));

    const saveResponse = JSON.parse(Buffer.from(saveResult.Payload).toString());

    if (!saveResponse.success) {
      throw new Error(saveResponse.error || 'Failed to save program');
    }

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        data: {
          id: saveResponse.programId,
          ...program,
        },
      }),
    };
  } catch (error) {
    console.error('Program creation error:', error);

    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        error: 'Failed to create program',
        message: error.message,
      }),
    };
  }
};
