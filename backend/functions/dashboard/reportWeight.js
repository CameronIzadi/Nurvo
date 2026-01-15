const db = require('../../shared/db/client');
const { verifyToken, unauthorizedResponse } = require('../../shared/auth/verifyToken');
const { computeMacroTargets, getCaloriesPerPound } = require('../../shared/nutrition/targets');

const KG_TO_LBS = 2.20462;
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Report actual weight for metabolic calibration
 * POST /weight/feedback
 *
 * This endpoint:
 * 1. Records the weight report
 * 2. Calibrates the user's Metabolic Adjustment Factor (MAF) based on
 *    actual vs expected weight change
 * 3. Recalculates daily calorie/macro targets based on new weight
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

    // Get user's full profile for calibration and target recalculation
    const profileResult = await db.query(
      `SELECT weight_kg, height_cm, age, gender, goal, activity_level,
              target_weight_change_per_week, metabolic_adjustment_factor,
              daily_calories, goal_start_date
       FROM user_profiles WHERE user_id = $1`,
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
    const currentMAF = Number(profile.metabolic_adjustment_factor) || 1.0;
    const targetCalories = Number(profile.daily_calories) || 2000;
    const targetWeightChangePerWeek = Number(profile.target_weight_change_per_week) || 0;
    const goal = profile.goal || 'maintain';

    // Get last weight report
    const lastReportResult = await db.query(
      `SELECT reported_weight_kg, reported_at FROM weight_reports
       WHERE user_id = $1 ORDER BY reported_at DESC LIMIT 1`,
      [userId]
    );

    let newMAF = currentMAF;
    let calibrationDetails = null;

    if (lastReportResult.rows.length > 0) {
      const lastReport = lastReportResult.rows[0];
      const lastWeightKg = Number(lastReport.reported_weight_kg);
      const lastReportDate = new Date(lastReport.reported_at);
      const now = new Date();

      // Calculate days since last report
      const daysSinceLastReport = Math.ceil((now.getTime() - lastReportDate.getTime()) / DAY_MS);

      // Only calibrate if at least 7 days have passed
      if (daysSinceLastReport >= 7) {
        // Query actual calories consumed from daily_summaries
        const calorieResult = await db.query(
          `SELECT COALESCE(SUM(total_calories), 0) as total_consumed,
                  COUNT(*) as days_with_data
           FROM daily_summaries
           WHERE user_id = $1
             AND date > $2::date
             AND date <= $3::date`,
          [userId, lastReportDate.toISOString().split('T')[0], now.toISOString().split('T')[0]]
        );

        const totalCaloriesConsumed = Number(calorieResult.rows[0].total_consumed) || 0;
        const daysWithData = Number(calorieResult.rows[0].days_with_data) || 0;

        // Only calibrate if we have sufficient tracking data (at least 5 days logged)
        if (daysWithData >= 5) {
          // Calculate target weight change for this period (in lbs)
          const targetChangeForPeriod =
            goal === 'lose_weight'
              ? -targetWeightChangePerWeek * (daysSinceLastReport / 7)
              : goal === 'gain_weight'
                ? targetWeightChangePerWeek * (daysSinceLastReport / 7)
                : 0;

          // Calculate calorie deviation from target
          const expectedCalories = targetCalories * daysSinceLastReport;
          const calorieDeviation = totalCaloriesConsumed - expectedCalories;

          // Get time-adjusted calories per pound
          const goalStartDate = profile.goal_start_date ? new Date(profile.goal_start_date) : null;
          const weeksIntoProgram = goalStartDate
            ? Math.floor((now.getTime() - goalStartDate.getTime()) / (7 * DAY_MS))
            : 12;
          const calPerPound = getCaloriesPerPound(weeksIntoProgram);

          // Calculate actual weight change in lbs
          const lastWeightLbs = lastWeightKg * KG_TO_LBS;
          const newWeightLbs = reported_weight_kg * KG_TO_LBS;
          const actualChangeLbs = newWeightLbs - lastWeightLbs;

          // Calculate what we would have predicted with current MAF
          const predictedChange = targetChangeForPeriod + (calorieDeviation / calPerPound) * currentMAF;

          // Only adjust MAF if there's meaningful calorie deviation (> 1000 cal total)
          // This avoids adjusting based on noise when someone ate close to target
          if (Math.abs(calorieDeviation) > 1000) {
            // Calculate implied MAF that would have predicted the actual change
            // Formula: actual = target + (deviation / calPerPound) * impliedMAF
            // Solving: impliedMAF = (actual - target) * calPerPound / deviation
            const deviationEffect = actualChangeLbs - targetChangeForPeriod;
            const impliedMAF = (deviationEffect * calPerPound) / calorieDeviation;

            // Only adjust if implied MAF is in a reasonable range (0.3 to 2.0)
            // Values outside this are likely due to data issues or extreme circumstances
            if (Number.isFinite(impliedMAF) && impliedMAF > 0.3 && impliedMAF < 2.0) {
              // Gradually adjust toward implied MAF (10% per calibration)
              // This smooths out noise from single data points
              newMAF = currentMAF + (impliedMAF - currentMAF) * 0.1;

              // Clamp to allowed range [0.7, 1.3]
              newMAF = Math.max(0.7, Math.min(1.3, newMAF));
            }

            calibrationDetails = {
              days_since_last_report: daysSinceLastReport,
              days_with_data: daysWithData,
              total_calories_consumed: Math.round(totalCaloriesConsumed),
              expected_calories: Math.round(expectedCalories),
              calorie_deviation: Math.round(calorieDeviation),
              target_change_lbs: Math.round(targetChangeForPeriod * 100) / 100,
              predicted_change_lbs: Math.round(predictedChange * 100) / 100,
              actual_change_lbs: Math.round(actualChangeLbs * 100) / 100,
              implied_maf: Math.round(impliedMAF * 1000) / 1000,
              cal_per_pound_used: calPerPound,
            };
          }
        }
      }
    }

    // Save weight report
    await db.query(
      `INSERT INTO weight_reports (user_id, reported_weight_kg, reported_at)
       VALUES ($1, $2, NOW())`,
      [userId, reported_weight_kg]
    );

    // Recalculate daily targets based on new weight
    // This ensures targets stay accurate as users lose/gain weight
    const newTargets = computeMacroTargets({
      ...profile,
      weight_kg: reported_weight_kg,
    });

    // Update profile with new weight, metabolic factor, and recalculated targets
    await db.query(
      `UPDATE user_profiles SET
        weight_kg = $1,
        metabolic_adjustment_factor = $2,
        daily_calories = $3,
        daily_protein_g = $4,
        daily_carbs_g = $5,
        daily_fat_g = $6,
        meal_targets = $7,
        updated_at = NOW()
       WHERE user_id = $8`,
      [
        reported_weight_kg,
        newMAF,
        newTargets?.daily_calories || null,
        newTargets?.daily_protein_g || null,
        newTargets?.daily_carbs_g || null,
        newTargets?.daily_fat_g || null,
        newTargets?.meal_targets ? JSON.stringify(newTargets.meal_targets) : null,
        userId,
      ]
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
          weight_change_kg: Math.round((reported_weight_kg - previousWeight) * 100) / 100,
          metabolic_factor_updated: newMAF !== currentMAF,
          previous_metabolic_factor: Math.round(currentMAF * 100) / 100,
          new_metabolic_factor: Math.round(newMAF * 100) / 100,
          calibration: calibrationDetails,
          targets_updated: !!newTargets,
          new_targets: newTargets
            ? {
                daily_calories: newTargets.daily_calories,
                daily_protein_g: newTargets.daily_protein_g,
                daily_carbs_g: newTargets.daily_carbs_g,
                daily_fat_g: newTargets.daily_fat_g,
              }
            : null,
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
