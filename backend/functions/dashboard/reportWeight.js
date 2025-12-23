const db = require('../../shared/db/client');
const { verifyToken, unauthorizedResponse } = require('../../shared/auth/verifyToken');

/**
 * Report actual weight for metabolic calibration
 * POST /weight/feedback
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
    const { reported_weight_kg } = body;

    if (!reported_weight_kg || reported_weight_kg <= 0) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'Valid weight is required' }),
      };
    }

    // Get user's profile and recent projection
    const profileResult = await db.query(
      `SELECT weight_kg, metabolic_adjustment_factor FROM user_profiles WHERE user_id = $1`,
      [userId]
    );

    if (profileResult.rows.length === 0) {
      return {
        statusCode: 404,
        headers,
        body: JSON.stringify({ error: 'Profile not found' }),
      };
    }

    const profile = profileResult.rows[0];
    const previousWeight = profile.weight_kg;
    const currentFactor = profile.metabolic_adjustment_factor || 1;

    // Get last weight report to calculate actual change
    const lastReportResult = await db.query(
      `SELECT reported_weight_kg, reported_at FROM weight_reports
       WHERE user_id = $1 ORDER BY reported_at DESC LIMIT 1`,
      [userId]
    );

    let newFactor = currentFactor;

    if (lastReportResult.rows.length > 0) {
      const lastReport = lastReportResult.rows[0];
      const lastWeight = lastReport.reported_weight_kg;
      const actualChange = reported_weight_kg - lastWeight;

      // Calculate expected change based on calories consumed
      const daysSinceLastReport = Math.ceil(
        (Date.now() - new Date(lastReport.reported_at).getTime()) / (1000 * 60 * 60 * 24)
      );

      if (daysSinceLastReport >= 7) {
        // Only adjust factor if enough time has passed
        // If actual change differs from expected, adjust metabolic factor
        const expectedChange = previousWeight - reported_weight_kg; // Simplified
        if (expectedChange !== 0 && actualChange !== 0) {
          const ratio = actualChange / expectedChange;
          // Gradually adjust factor (max 10% change per calibration)
          newFactor = Math.max(0.7, Math.min(1.3, currentFactor * (1 + (ratio - 1) * 0.1)));
        }
      }
    }

    // Save weight report
    await db.query(
      `INSERT INTO weight_reports (user_id, reported_weight_kg, reported_at)
       VALUES ($1, $2, NOW())`,
      [userId, reported_weight_kg]
    );

    // Update profile with new weight and metabolic factor
    await db.query(
      `UPDATE user_profiles SET
        weight_kg = $1,
        metabolic_adjustment_factor = $2,
        updated_at = NOW()
       WHERE user_id = $3`,
      [reported_weight_kg, newFactor, userId]
    );

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        message: 'Weight reported successfully',
        data: {
          previous_weight_kg: previousWeight,
          new_weight_kg: reported_weight_kg,
          weight_change_kg: reported_weight_kg - previousWeight,
          metabolic_factor_updated: newFactor !== currentFactor,
          new_metabolic_factor: Math.round(newFactor * 100) / 100,
        },
      }),
    };
  } catch (error) {
    console.error('Report weight error:', error);

    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        error: 'Failed to report weight',
        message: error.message,
      }),
    };
  }
};
