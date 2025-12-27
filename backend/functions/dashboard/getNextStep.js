const { LambdaClient, InvokeCommand } = require('@aws-sdk/client-lambda');
const { verifyToken, unauthorizedResponse } = require('../../shared/auth/verifyToken');
const { generateNextStep } = require('../../shared/ai/geminiClient');
const { getNextStep, setNextStep } = require('../../shared/middleware/nextStepCache');

const lambda = new LambdaClient({ region: process.env.AWS_REGION || 'us-east-1' });
const STAGE = process.env.STAGE || 'staging';

const getTimezoneOffsetMinutes = (event) => {
  const raw = event.queryStringParameters?.timezone_offset_minutes;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : 0;
};

const getLocalDateKey = (date, offsetMinutes) => {
  const offsetMs = Number.isFinite(offsetMinutes) ? offsetMinutes * 60 * 1000 : 0;
  const local = new Date(date.getTime() - offsetMs);
  const year = local.getUTCFullYear();
  const month = String(local.getUTCMonth() + 1).padStart(2, '0');
  const day = String(local.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/**
 * Orchestrator: Get AI-generated next step for Pro users (once per day, cached)
 * GET /dashboard/next-step
 */
exports.handler = async (event) => {
  const headers = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
  };

  try {
    const { userId, tier, error: authError } = verifyToken(event);
    if (authError || !userId) {
      return unauthorizedResponse(authError);
    }

    if (tier !== 'pro') {
      return {
        statusCode: 403,
        headers,
        body: JSON.stringify({ error: 'AI Next Step is a Pro feature' }),
      };
    }

    const timezoneOffsetMinutes = getTimezoneOffsetMinutes(event);
    const dateKey = getLocalDateKey(new Date(), timezoneOffsetMinutes);

    // Check cache first
    const cached = await getNextStep(userId, dateKey);
    if (cached) {
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          success: true,
          date: dateKey,
          next_step: cached,
          source: 'cache',
        }),
      };
    }

    // Get data from VPC helper
    const dataResult = await lambda.send(new InvokeCommand({
      FunctionName: `ophem-api-${STAGE}-getNextStepData`,
      InvocationType: 'RequestResponse',
      Payload: JSON.stringify({ userId, timezoneOffsetMinutes }),
    }));

    const dataResponse = JSON.parse(Buffer.from(dataResult.Payload).toString());
    if (!dataResponse.success) {
      throw new Error(dataResponse.error || 'Failed to load next step data');
    }

    const data = dataResponse.data;

    // Generate AI next step
    const context = {
      goal: data.goal,
      targetWeeklyChange: data.targetWeeklyChange,
      targetDailyCalories: data.targetDailyCalories,
      todayTotals: data.todayTotals,
      mealWindow: data.mealWindow,
      mealsLogged: data.mealsLogged,
    };

    const nextStep = await generateNextStep(context, tier);

    // Cache the result
    await setNextStep(userId, data.dateKey, nextStep);

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        date: data.dateKey,
        next_step: nextStep,
        source: 'generated',
      }),
    };
  } catch (error) {
    console.error('Next step error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        error: 'Failed to generate next step',
        message: error.message,
      }),
    };
  }
};
