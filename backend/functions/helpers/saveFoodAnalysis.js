const db = require('../../shared/db/client');

/**
 * DB Helper: Save food analysis result (optional - for logging purposes)
 * Can be used if we want to pre-save analyzed meals
 * Invoked by orchestrator Lambda (not directly by API Gateway)
 */
exports.handler = async (event) => {
  try {
    const { userId, analysisResult, imageUrl } = event;

    if (!userId || !analysisResult) {
      return {
        success: false,
        error: 'Missing userId or analysisResult',
      };
    }

    // Optionally log the analysis for analytics/debugging
    // This is separate from the actual meal logging which happens in logMeal

    return {
      success: true,
      data: analysisResult,
    };
  } catch (error) {
    console.error('saveFoodAnalysis error:', error);
    return {
      success: false,
      error: error.message,
    };
  }
};
