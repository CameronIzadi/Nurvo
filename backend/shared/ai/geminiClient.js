const { GoogleGenerativeAI } = require('@google/generative-ai');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Model selection based on user tier
const getModel = (tier) => {
  if (tier === 'pro') {
    return genAI.getGenerativeModel({ model: 'gemini-3-flash-preview' });
  }
  return genAI.getGenerativeModel({ model: 'gemini-2.5-flash-lite' });
};

/**
 * Analyze food image and return nutritional information
 */
async function analyzeFood(imageBase64, tier = 'free') {
  const model = getModel(tier);

  const prompt = `Analyze this food image carefully. Provide accurate nutritional information.

IMPORTANT: Be as accurate as possible with portion sizes and calorie estimates.

Return your response in this exact JSON format:
{
  "food_name": "Name of the dish/food",
  "portion_size": "Estimated portion size (e.g., '1 cup', '6 oz')",
  "calories": <number>,
  "protein_g": <number>,
  "carbs_g": <number>,
  "fat_g": <number>,
  "saturated_fat_g": <number>,
  "fiber_g": <number>,
  "sodium_mg": <number>,
  "confidence": <number between 0 and 1>,
  "notes": "Any relevant notes about the food or portion"
}

Only return valid JSON, no other text.`;

  const image = {
    inlineData: {
      data: imageBase64,
      mimeType: 'image/jpeg',
    },
  };

  try {
    const result = await model.generateContent([prompt, image]);
    const responseText = result.response.text();

    // Extract JSON from response
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    throw new Error('Invalid response format');
  } catch (error) {
    console.error('Food analysis error:', error);
    throw error;
  }
}

/**
 * Chat with AI about nutrition and fitness
 */
async function chat(message, conversationHistory, userProfile, tier = 'free') {
  const model = getModel(tier);

  const systemContext = `You are Ophem, an AI fitness assistant. You help users with nutrition, meal logging, and habits.

USER PROFILE:
- Goal: ${userProfile?.goal}
- Target weekly change: ${userProfile?.target_weight_change_per_week} lbs
- Daily calorie target: ${userProfile?.daily_calories ?? 'unknown'}

GUIDELINES:
- Be encouraging and supportive
- Give specific, actionable advice
- Reference their targets when relevant
- Keep responses concise: 2-4 short sentences or up to 3 bullets (<= 80 words)`;

  const messages = [
    { role: 'user', parts: [{ text: systemContext }] },
    { role: 'model', parts: [{ text: 'Understood. I will act as Ophem, the AI fitness assistant.' }] },
    ...conversationHistory.map((msg) => ({
      role: msg.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: msg.content }],
    })),
    { role: 'user', parts: [{ text: message }] },
  ];

  try {
    const chat = model.startChat({ history: messages.slice(0, -1) });
    const result = await chat.sendMessage(message);
    return result.response.text();
  } catch (error) {
    console.error('Chat error:', error);
    throw error;
  }
}

/**
 * Generate a weekly recap summary for trends
 */
async function generateWeeklyRecap(summary, tier = 'free') {
  const model = getModel(tier);

  const prompt = `You are an expert nutrition coach. Generate a concise weekly recap.

WEEK SUMMARY (JSON):
${JSON.stringify(summary, null, 2)}

OUTPUT JSON FORMAT:
{
  "rating": <number 1-10>,
  "best_meal": {
    "id": "string (meal id from the meals array)",
    "name": "string",
    "reason": "string"
  },
  "worst_meal": {
    "id": "string (meal id from the meals array)",
    "name": "string",
    "reason": "string"
  },
  "summary": "string (max 60 words)",
  "notes": ["Short note 1", "Short note 2", "Short note 3"]
}

RULES:
- Keep it concise and practical.
- Ground recommendations in the provided trend data and meals.
- If meals are limited, say so briefly.
- IMPORTANT: Use actual meal IDs from the input meals array for best_meal.id and worst_meal.id
- Return ONLY valid JSON, no extra text.`;

  try {
    const result = await model.generateContent(prompt);
    const responseText = result.response.text();
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    throw new Error('Invalid response format');
  } catch (error) {
    console.error('Weekly recap error:', error);
    throw error;
  }
}

/**
 * Score nearby restaurants for Foody Finds
 */
async function scoreRestaurants(restaurants, userContext, tier = 'free', options = {}) {
  const model = getModel(tier);

  const profile = userContext.profile || {};
  const remaining = userContext.remainingMacros || {};
  const serviceStyle = options.serviceStyle;

  const restaurantLines = restaurants.map((restaurant) => {
    const price = restaurant.price_level ? '$'.repeat(restaurant.price_level) : 'N/A';
    const rating = restaurant.rating != null ? restaurant.rating : 'N/A';
    return `- ${restaurant.place_id} | ${restaurant.name} | ${restaurant.cuisine || 'Restaurant'} | Rating ${rating} | Price ${price} | ${restaurant.distance_miles.toFixed(1)} mi`;
  });

  const prompt = `You are a nutrition assistant. Score each restaurant for how well it fits the user's remaining macros and restrictions.

USER REMAINING MACROS (CURRENT MEAL WINDOW):
- Calories: ${remaining.calories ?? 0}
- Protein: ${remaining.protein_g ?? 0}g
- Carbs: ${remaining.carbs_g ?? 0}g
- Fat: ${remaining.fat_g ?? 0}g

USER PREFERENCES:
- Service style: ${serviceStyle === 'quick_bite' ? 'Quick bite' : serviceStyle === 'sit_down' ? 'Sit-down' : 'No preference'}

USER RESTRICTIONS:
- Allergies: ${profile.allergies?.length ? profile.allergies.join(', ') : 'None'}
- Medical conditions: ${profile.medical_conditions?.length ? profile.medical_conditions.join(', ') : 'None'}
- Dietary preference: ${profile.dietary_preference || 'None'}

RESTAURANTS TO SCORE:
${restaurantLines.join('\n')}

Return JSON only in this exact format:
{
  "restaurants": [
    {
      "place_id": "string",
      "match_score": 0-100,
      "tags": ["Short tag 1", "Short tag 2"],
      "summary": "One concise sentence"
    }
  ]
}

Rules:
- Score only the provided restaurants.
- Avoid any allergens explicitly.
- Keep tags short (2-3 words).
- Do not include any extra text outside JSON.`;

  try {
    const result = await model.generateContent(prompt);
    const responseText = result.response.text();
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      return Array.isArray(parsed.restaurants) ? parsed.restaurants : [];
    }
    throw new Error('Invalid response format');
  } catch (error) {
    console.error('Restaurant scoring error:', error);
    throw error;
  }
}

/**
 * Recommend menu items for a restaurant
 */
async function recommendRestaurantMenu(restaurantName, userContext, tier = 'free') {
  const model = getModel(tier);

  const profile = userContext.profile || {};
  const remaining = userContext.remainingMacros || {};
  const mealWindow = userContext.mealWindow;

  const mealGuidanceMap = {
    breakfast:
      'Recommend breakfast-appropriate items (eggs/omelets, oatmeal, yogurt parfaits, pancakes, French toast, avocado toast, breakfast bowls, breakfast burritos/sandwiches). Avoid lunch/dinner entrees (burgers, steaks, chicken/turkey plates) unless explicitly breakfast-style (e.g., chicken and waffles, turkey bacon/sausage). If the restaurant is not breakfast-focused, still return generic breakfast-friendly options.',
    lunch:
      'Recommend lunch-appropriate items (salads, bowls, wraps, sandwiches, lighter plates). Avoid breakfast-only items unless clearly offered all day.',
    dinner:
      'Recommend dinner-appropriate items (entrees, plates, hearty bowls). Avoid breakfast-only items.',
  };
  const mealGuidance = mealWindow ? mealGuidanceMap[mealWindow] : null;

  const prompt = `You are a nutrition assistant. Provide menu recommendations for "${restaurantName}" using general menu knowledge.

USER REMAINING MACROS (CURRENT MEAL WINDOW):
- Calories: ${remaining.calories ?? 0}
- Protein: ${remaining.protein_g ?? 0}g
- Carbs: ${remaining.carbs_g ?? 0}g
- Fat: ${remaining.fat_g ?? 0}g

MEAL WINDOW:
- ${mealWindow || 'Not specified'}

MEAL GUIDELINES:
- ${mealGuidance || 'Use items appropriate for the requested meal time.'}

USER RESTRICTIONS:
- Allergies: ${profile.allergies?.length ? profile.allergies.join(', ') : 'None'}
- Medical conditions: ${profile.medical_conditions?.length ? profile.medical_conditions.join(', ') : 'None'}
- Dietary preference: ${profile.dietary_preference || 'None'}

Return JSON only in this exact format:
{
  "menu_items": [
    {
      "id": "string",
      "name": "string",
      "description": "string",
      "calories": number,
      "protein_g": number,
      "carbs_g": number,
      "fat_g": number,
      "match_score": number,
      "tags": ["Short tag 1", "Short tag 2"]
    }
  ]
}

Rules:
- Provide exactly 3 items.
- Avoid any allergens explicitly.
- Include smart modifications when needed (e.g., "no cheese").
- Keep descriptions concise (<= 12 words).
- Do not include any extra text outside JSON.`;

  try {
    const result = await model.generateContent(prompt);
    const responseText = result.response.text();
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      return Array.isArray(parsed.menu_items) ? parsed.menu_items : [];
    }
    throw new Error('Invalid response format');
  } catch (error) {
    console.error('Menu recommendation error:', error);
    throw error;
  }
}

/**
 * Generate a daily "next step" message based on today's progress
 */
async function generateNextStep(context, tier = 'free') {
  const model = getModel(tier);

  const { goal, targetWeeklyChange, targetDailyCalories, todayTotals, mealWindow, mealsLogged } = context;

  const prompt = `You are Ophem, an expert nutrition coach. Generate a short, actionable "next step" for today.

USER CONTEXT:
- Goal: ${goal || 'maintain'}
- Target weekly change: ${targetWeeklyChange || 0} lbs/week
- Target daily calories: ${targetDailyCalories || 2000}
- Meals logged today: ${mealsLogged || 0}
- Today's totals: ${todayTotals?.calories || 0} cal, ${todayTotals?.protein_g || 0}g protein
- Current meal window: ${mealWindow || 'dinner'}

OUTPUT JSON FORMAT:
{
  "message": "string (max 25 words)",
  "emoji": "string (single emoji)"
}

RULES:
- Be specific and actionable.
- Reference the current meal window (${mealWindow}).
- If no meals logged, encourage logging.
- Keep it motivating but grounded in their data.
- Return ONLY valid JSON, no extra text.`;

  try {
    const result = await model.generateContent(prompt);
    const responseText = result.response.text();
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    throw new Error('Invalid response format');
  } catch (error) {
    console.error('Next step generation error:', error);
    throw error;
  }
}

module.exports = {
  analyzeFood,
  generateWeeklyRecap,
  generateNextStep,
  chat,
  scoreRestaurants,
  recommendRestaurantMenu,
};
