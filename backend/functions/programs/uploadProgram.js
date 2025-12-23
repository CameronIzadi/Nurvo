const { parseProgram } = require('../../shared/ai/geminiClient');
const db = require('../../shared/db/client');

/**
 * Upload and parse an existing program (image or text)
 * POST /programs/upload
 */
exports.handler = async (event) => {
  const headers = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
  };

  try {
    const userId = event.requestContext?.authorizer?.userId || 'test-user';
    const body = JSON.parse(event.body);
    const { image, text } = body;

    if (!image && !text) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'Either image or text is required' }),
      };
    }

    // Get user tier
    const userResult = await db.query('SELECT tier FROM users WHERE id = $1', [userId]);
    const tier = userResult.rows[0]?.tier || 'free';

    // Parse the program using AI
    const type = image ? 'image' : 'text';
    const content = image || text;
    const parsedProgram = await parseProgram(content, type, tier);

    // Deactivate previous programs
    await db.query(
      `UPDATE programs SET is_active = false WHERE user_id = $1`,
      [userId]
    );

    // Save the parsed program
    const result = await db.query(
      `INSERT INTO programs (
        user_id, daily_calories, daily_protein_g, daily_carbs_g, daily_fat_g,
        meal_plan, exercise_plan, notes, is_active, is_uploaded, created_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, true, true, NOW())
      RETURNING id`,
      [
        userId,
        parsedProgram.daily_calories,
        parsedProgram.daily_protein_g,
        parsedProgram.daily_carbs_g || null,
        parsedProgram.daily_fat_g || null,
        JSON.stringify(parsedProgram.meals || []),
        JSON.stringify(parsedProgram.exercises || []),
        parsedProgram.notes || null,
      ]
    );

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        data: {
          id: result.rows[0].id,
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
