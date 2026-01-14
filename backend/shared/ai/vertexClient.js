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

const retrieveMenuText = async ({ restaurantName, formattedAddress }) => {
  const model = getVertexModel('gemini-2.5-flash-lite', {
    generationConfig: {
      temperature: 0.2,
      maxOutputTokens: 2048,
    },
  });

  const address = formattedAddress ? ` at ${formattedAddress}` : '';
  const prompt = `Search for information about "${restaurantName}"${address}.

I need TWO things:

1. MENU: List all menu items including breakfast, lunch, dinner, and all-day items with their names and prices if available. Include appetizers, main dishes, entrees, and popular items. If this is a chain restaurant, use their standard menu.

2. HOURS: Find today's operating hours for this location. What time do they open and close today?

Format your response EXACTLY like this:
---MENU---
[List all menu items here]

---HOURS---
[Operating hours, e.g., "Open 6:00 AM - 11:30 PM" or "Open 24 hours" or "Hours not found"]`;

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
    const fallbackPrompt = `You are a restaurant expert. For the restaurant "${restaurantName}"${address ? ` located ${address}` : ''}, provide the following:

1. MENU: If this is a well-known chain restaurant (like Chick-fil-A, McDonald's, Denny's, etc.), list their actual menu items from your knowledge. If it's a local restaurant, make reasonable guesses based on the restaurant name and cuisine type. List 10-20 specific menu items with estimated prices.

2. HOURS: Provide typical operating hours for this type of restaurant.

Format your response EXACTLY like this:
---MENU---
[Menu items]

---HOURS---
[Operating hours, e.g., "Open 6:00 AM - 10:00 PM" or "Hours not found"]`;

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

/**
 * Parse menu text response to extract menu and hours separately
 */
const parseMenuResponse = (rawText) => {
  if (!rawText) return { menuText: null, openingHours: null };

  // Try to parse structured response
  const menuMatch = rawText.match(/---MENU---\s*([\s\S]*?)(?=---HOURS---|$)/i);
  const hoursMatch = rawText.match(/---HOURS---\s*([\s\S]*?)$/i);

  const menuText = menuMatch ? menuMatch[1].trim() : rawText;
  let openingHours = null;

  if (hoursMatch) {
    const hoursText = hoursMatch[1].trim();
    // Parse hours text to extract structured data
    const isOpen = !hoursText.toLowerCase().includes('closed') &&
                   !hoursText.toLowerCase().includes('not found');

    // Extract closing time if present (e.g., "Open until 11:30 PM" or "6 AM - 11:30 PM")
    const timeMatch = hoursText.match(/(?:until|-)?\s*(\d{1,2}(?::\d{2})?\s*(?:AM|PM|am|pm))\s*$/i);
    let hoursToday = null;

    if (hoursText.toLowerCase().includes('24 hours')) {
      hoursToday = 'Open 24 hours';
    } else if (timeMatch) {
      hoursToday = `Open until ${timeMatch[1].toUpperCase()}`;
    } else if (isOpen) {
      // Try to get full hours string
      const fullHoursMatch = hoursText.match(/(\d{1,2}(?::\d{2})?\s*(?:AM|PM|am|pm)\s*[-–]\s*\d{1,2}(?::\d{2})?\s*(?:AM|PM|am|pm))/i);
      if (fullHoursMatch) {
        hoursToday = fullHoursMatch[1].toUpperCase();
      }
    }

    if (isOpen || hoursToday) {
      openingHours = {
        is_open: isOpen,
        hours_today: hoursToday,
      };
    }
  }

  return { menuText, openingHours };
};

const analyzeMenuText = async ({ menuText, constraints, restrictions, placeId, restaurantName, serviceStyle, mealType }) => {
  const model = getVertexModel('gemini-2.5-flash-lite', {
    generationConfig: {
      temperature: 0.3,
      maxOutputTokens: 512,
    },
  });

  // Build service style context for the AI
  let servicePreference = '';
  let serviceInstruction = '';
  if (serviceStyle === 'quick_bite') {
    servicePreference = 'QUICK BITE - User wants fast, counter-service, grab-and-go food.';
    serviceInstruction = `CRITICAL SERVICE STYLE RULE: The user selected "Quick Bite" - they want FAST food they can grab and go.
   - If "${restaurantName}" is a full-service sit-down restaurant (like Cheesecake Factory, Olive Garden, steakhouses, ramen shops, fine dining), you MUST set match_score to 50-65 MAX regardless of nutrition match.
   - Quick bite restaurants (delis, Chipotle, Wawa, Panera, sandwich shops, fast food) can score 70-100 based on nutrition match.
   - Ask yourself: "Can I order at a counter and leave in under 10 minutes?" If NO, cap the score at 65.`;
  } else if (serviceStyle === 'sit_down') {
    servicePreference = 'SIT-DOWN - User wants table service, relaxed dining.';
    serviceInstruction = `SERVICE STYLE RULE: The user selected "Sit-Down" - they want a proper dining experience.
   - If "${restaurantName}" is purely fast-food with no real seating, reduce match_score by 15-20 points.`;
  }

  // Build meal type context
  let mealTypeLabel = 'any meal';
  let mealTypeInstruction = '';
  if (mealType === 'breakfast') {
    mealTypeLabel = 'BREAKFAST';
    mealTypeInstruction = 'PRIORITIZE breakfast items: eggs, pancakes, waffles, breakfast burritos, oatmeal, yogurt, bagels, etc. Avoid lunch/dinner-only items unless no breakfast options exist.';
  } else if (mealType === 'lunch') {
    mealTypeLabel = 'LUNCH';
    mealTypeInstruction = 'PRIORITIZE lunch items: sandwiches, salads, wraps, bowls, lighter entrees. Avoid breakfast-only items.';
  } else if (mealType === 'dinner') {
    mealTypeLabel = 'DINNER';
    mealTypeInstruction = 'PRIORITIZE dinner items: entrees, main dishes, proteins with sides. Avoid breakfast-only items.';
  }

  const prompt = `Role: You are an expert Nutrition Assistant.
Task: Find the single best ESTIMATED meal for the user given the menu text.

INPUT DATA:
1. Hard Limit: ${constraints?.daily_remaining_calories ?? 0} (Absolute Max)
2. Soft Target: ${constraints?.ideal_meal_calories ?? 0} (Aim for this)
3. Restrictions: ${(restrictions || []).join(', ') || 'None'}
4. Restaurant: ${restaurantName || 'Unknown'}
5. Place ID: ${placeId || 'unknown'}
6. Service Preference: ${servicePreference || 'None specified'}
7. Meal Type: ${mealTypeLabel}
8. Menu Text: """${menuText || ''}"""

INSTRUCTIONS:
1. ANALYSIS: Scan the menu text. If 'menu_text' is null/empty, use general knowledge of the restaurant or cuisine but mark 'reliability' as LOW.
2. MEAL TYPE CHECK: ${mealTypeInstruction || 'No specific meal time - recommend any appropriate item.'}
3. SERVICE STYLE CHECK (IMPORTANT): ${serviceInstruction || 'No service style specified - score based on nutrition only.'}
4. SELECTION: Find the item that maximizes protein without exceeding the Hard Limit.
5. MODIFICATION STRATEGY (Crucial):
   - Goal: Reduce calories to near Soft Target without ruining the meal's integrity.
   - Good Modifications: "Dressing on the side", "Swap fries for salad", "Skip the cheese", "Order half portion".
   - Bad Modifications (AVOID): "Remove bun" (unless it's a burger bowl option), "Remove wrap" (unless it becomes a salad), "Eat only half the patty".
   - If the item is slightly over Soft Target but under Hard Limit, and no good modification exists, set modification to null.
6. ESTIMATION:
   - Estimate macros based on standard ingredients.
   - Round calories to the nearest 10.
   - Assign 'reliability_label': "HIGH" (Specific menu found), "MEDIUM" (Likely matches), "LOW" (Generic guess).
7. OUTPUT: You MUST return exactly one object inside a single-element array, even if menu text is missing.

OUTPUT JSON:
[{
    "place_id": "${placeId || 'unknown'}",
    "match_score": 0-100,
    "recommended_item": "String name",
    "modification_instruction": "String advice or null",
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
  parseMenuResponse,
};
