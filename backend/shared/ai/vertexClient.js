const fs = require('fs');
const { VertexAI } = require('@google-cloud/vertexai');

const CREDENTIALS_PATH = '/tmp/gcp-creds.json';
let vertexClient;

const ensureVertexCredentials = () => {
  if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    return;
  }
  const rawCredentials = process.env.GOOGLE_APPLICATION_CREDENTIALS_JSON;
  if (!rawCredentials) {
    throw new Error('GOOGLE_APPLICATION_CREDENTIALS_JSON is not set');
  }
  if (!fs.existsSync(CREDENTIALS_PATH)) {
    fs.writeFileSync(CREDENTIALS_PATH, rawCredentials);
  }
  process.env.GOOGLE_APPLICATION_CREDENTIALS = CREDENTIALS_PATH;
};

const getVertexClient = () => {
  if (!vertexClient) {
    ensureVertexCredentials();
    const project = process.env.GOOGLE_CLOUD_PROJECT;
    const location = process.env.VERTEX_LOCATION || 'us-central1';
    if (!project) {
      throw new Error('GOOGLE_CLOUD_PROJECT is not set');
    }
    vertexClient = new VertexAI({ project, location });
  }
  return vertexClient;
};

const getVertexModel = (model, options = {}) => {
  const client = getVertexClient();
  return client.getGenerativeModel({
    model,
    ...options,
  });
};

const extractJsonFromText = (text) => {
  if (!text) return null;
  const match = text.match(/\[[\s\S]*\]/) || text.match(/\{[\s\S]*\}/);
  if (!match) return null;
  return match[0];
};

const getTextFromResponse = (response) => {
  const parts = response?.candidates?.[0]?.content?.parts || [];
  return parts.map((part) => part.text || '').join('').trim();
};

const retrieveMenuText = async ({ restaurantName, formattedAddress, mealType }) => {
  const model = getVertexModel('gemini-2.5-flash-lite', {
    generationConfig: {
      temperature: 0.2,
      maxOutputTokens: 1024,
    },
  });

  const mealLabel = mealType ? `${mealType} ` : '';
  const address = formattedAddress ? ` at ${formattedAddress}` : '';
  const prompt = `Search for the official ${mealLabel}menu for "${restaurantName}"${address}.

List the actual menu items with their names and prices if available. Focus on main dishes, entrees, and popular items. If this is a chain restaurant, use their standard menu.

Return a concise text summary of menu items found.`;

  // Try with grounding first (Gemini 2.x uses googleSearch tool)
  try {
    const result = await model.generateContent({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      tools: [{ googleSearch: {} }],
    });

    const response = result?.response || result;
    const text = getTextFromResponse(response);

    const groundingMetadata = response?.candidates?.[0]?.groundingMetadata;
    if (groundingMetadata) {
      console.log('Grounding SUCCESS for', restaurantName);
    }

    if (text) return text;
  } catch (groundingError) {
    console.warn('Grounding failed for', restaurantName, '- trying without grounding:', groundingError.message);
  }

  // Fallback: try without grounding using model's knowledge
  try {
    const fallbackPrompt = `You are a menu expert. For the restaurant "${restaurantName}"${address ? ` located ${address}` : ''}, list their typical ${mealLabel}menu items.

If this is a well-known chain restaurant (like Chick-fil-A, McDonald's, Denny's, etc.), list their actual menu items from your knowledge.
If it's a local restaurant, make reasonable guesses based on the restaurant name and cuisine type.

List 5-10 specific menu items with estimated prices. Be specific with item names.`;

    const fallbackResult = await model.generateContent({
      contents: [{ role: 'user', parts: [{ text: fallbackPrompt }] }],
    });

    const fallbackText = getTextFromResponse(fallbackResult?.response || fallbackResult);
    if (fallbackText) {
      console.log('Fallback menu retrieval for', restaurantName, '- using model knowledge');
      return fallbackText;
    }
  } catch (fallbackError) {
    console.error('Menu retrieval completely failed for', restaurantName, ':', fallbackError.message);
  }

  return null;
};

const analyzeMenuText = async ({ menuText, constraints, restrictions, placeId, restaurantName }) => {
  const model = getVertexModel('gemini-2.5-flash-lite', {
    generationConfig: {
      temperature: 0.3,
      maxOutputTokens: 512,
    },
  });

  const prompt = `Role: You are an expert Nutrition Assistant.
Task: Find the single best ESTIMATED meal for the user given the menu text.

INPUT DATA:
1. Hard Limit: ${constraints?.daily_remaining_calories ?? 0} (Absolute Max)
2. Soft Target: ${constraints?.ideal_meal_calories ?? 0} (Aim for this)
3. Restrictions: ${(restrictions || []).join(', ') || 'None'}
4. Restaurant: ${restaurantName || 'Unknown'}
5. Place ID: ${placeId || 'unknown'}
6. Menu Text: """${menuText || ''}"""

INSTRUCTIONS:
1. ANALYSIS: Scan the menu text. If 'menu_text' is null/empty, use general knowledge of the restaurant or cuisine but mark 'reliability' as LOW.
2. SELECTION: Find the item that maximizes protein without exceeding the Hard Limit.
3. MODIFICATION STRATEGY (Crucial):
   - If the best item > Soft Target, you MUST provide a "modification_instruction".
   - Examples: "Remove top bun", "Dressing on the side", "Skip the rice".
   - If the item fits perfectly, set modification to null.
4. ESTIMATION:
   - Estimate macros based on standard ingredients.
   - Round calories to the nearest 10.
   - Assign 'reliability_label': "HIGH" (Specific menu found), "MEDIUM" (Likely matches), "LOW" (Generic guess).
5. OUTPUT: You MUST return exactly one object inside a single-element array, even if menu text is missing.

OUTPUT JSON:
[{
    "place_id": "${placeId || 'unknown'}",
    "match_score": 0-100,
    "recommended_item": "String name",
    "modification_instruction": "String advice",
    "estimated_macros": { "calories": 500, "protein": 30, "fat": 20, "carbs": 40 },
    "reliability_label": "HIGH" | "MEDIUM" | "LOW"
}]`;

  const result = await model.generateContent({
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
  });

  const text = getTextFromResponse(result?.response || result);
  const jsonText = extractJsonFromText(text);
  if (!jsonText) {
    throw new Error('Invalid recommendation response');
  }
  return JSON.parse(jsonText);
};

module.exports = {
  retrieveMenuText,
  analyzeMenuText,
};
