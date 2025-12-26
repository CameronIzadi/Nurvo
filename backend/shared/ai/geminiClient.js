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
 * Calculate BMR using Mifflin-St Jeor equation
 */
function calculateBMR(weightKg, heightCm, age, gender) {
  if (gender === 'male') {
    return (10 * weightKg) + (6.25 * heightCm) - (5 * age) + 5;
  } else {
    return (10 * weightKg) + (6.25 * heightCm) - (5 * age) - 161;
  }
}

/**
 * Calculate TDEE based on activity level (assuming moderate activity)
 */
function calculateTDEE(bmr) {
  return Math.round(bmr * 1.55); // Moderate activity multiplier
}

/**
 * Calculate target calories based on goal
 */
function calculateTargetCalories(tdee, goal, weightChangePerWeek) {
  // 1 lb = 3500 calories
  const weeklyCalorieAdjustment = weightChangePerWeek * 3500;
  const dailyCalorieAdjustment = Math.round(weeklyCalorieAdjustment / 7);

  if (goal === 'lose_weight') {
    return Math.max(1200, tdee - dailyCalorieAdjustment); // Never go below 1200
  } else if (goal === 'gain_weight') {
    return tdee + dailyCalorieAdjustment;
  }
  return tdee;
}

/**
 * Generate personalized diet and exercise program
 */
async function generateProgram(userProfile, tier = 'free') {
  const model = getModel(tier);

  // Calculate proper calorie targets
  const bmr = calculateBMR(
    userProfile.weight_kg,
    userProfile.height_cm,
    userProfile.age,
    userProfile.gender
  );
  const tdee = calculateTDEE(bmr);
  const targetCalories = calculateTargetCalories(
    tdee,
    userProfile.goal,
    userProfile.target_weight_change_per_week
  );

  // Calculate macros based on goal
  let proteinMultiplier = 1.6; // g per kg body weight
  if (userProfile.goal === 'gain_weight') {
    proteinMultiplier = 2.0; // Higher protein for muscle gain
  }
  const targetProtein = Math.round(userProfile.weight_kg * proteinMultiplier);
  const targetFat = Math.round((targetCalories * 0.25) / 9); // 25% calories from fat
  const targetCarbs = Math.round((targetCalories - (targetProtein * 4) - (targetFat * 9)) / 4);

  const prompt = `Create a personalized diet and exercise program based on this user profile:

USER PROFILE:
- Goal: ${userProfile.goal === 'lose_weight' ? 'Lose weight' : userProfile.goal === 'gain_weight' ? 'Gain weight' : 'Maintain weight'}
- Intensity: ${userProfile.intensity} (${userProfile.target_weight_change_per_week} lbs/week)
- Height: ${userProfile.height_cm} cm
- Current Weight: ${userProfile.weight_kg} kg
- Age: ${userProfile.age}
- Gender: ${userProfile.gender}
- Medical Conditions: ${userProfile.medical_conditions?.join(', ') || 'None'}
- Allergies: ${userProfile.allergies?.join(', ') || 'None'}
- Food Dislikes: ${userProfile.food_dislikes?.join(', ') || 'None'}

CALCULATED NUTRITIONAL TARGETS (YOU MUST USE THESE EXACT VALUES):
- BMR: ${Math.round(bmr)} calories/day
- TDEE (maintenance): ${tdee} calories/day
- TARGET DAILY CALORIES: ${targetCalories} calories/day
- Target Protein: ${targetProtein}g/day
- Target Carbs: ${targetCarbs}g/day
- Target Fat: ${targetFat}g/day

CRITICAL: The daily_calories in your response MUST be ${targetCalories}. Do not deviate from this value.
${userProfile.goal === 'gain_weight' ? `This is a WEIGHT GAIN program. The user needs to eat MORE calories than their maintenance (${tdee}). Ensure meals are calorie-dense.` : ''}
${userProfile.goal === 'lose_weight' ? `This is a WEIGHT LOSS program. The user needs to eat FEWER calories than their maintenance (${tdee}).` : ''}

ALLERGEN AND FOOD RESTRICTIONS - ABSOLUTE REQUIREMENTS:
${userProfile.allergies?.length > 0 ? `
** CRITICAL ALLERGIES - DO NOT INCLUDE ANY OF THESE FOODS **
The user has the following allergies: ${userProfile.allergies.join(', ')}

YOU MUST NOT include ANY foods containing these allergens:
${userProfile.allergies.includes('fish') ? '- NO fish of any kind (salmon, tuna, cod, tilapia, etc.)' : ''}
${userProfile.allergies.includes('shellfish') ? '- NO shellfish (shrimp, crab, lobster, mussels, clams, etc.)' : ''}
${userProfile.allergies.includes('dairy') ? '- NO dairy products (milk, cheese, yogurt, butter, cream, whey, etc.)' : ''}
${userProfile.allergies.includes('eggs') ? '- NO eggs or egg-containing products' : ''}
${userProfile.allergies.includes('tree_nuts') ? '- NO tree nuts (almonds, walnuts, cashews, pecans, etc.)' : ''}
${userProfile.allergies.includes('peanuts') ? '- NO peanuts or peanut products' : ''}
${userProfile.allergies.includes('wheat') ? '- NO wheat/gluten (bread, pasta, flour, etc.)' : ''}
${userProfile.allergies.includes('soy') ? '- NO soy products (tofu, soy sauce, edamame, etc.)' : ''}
${userProfile.allergies.includes('sesame') ? '- NO sesame (seeds, oil, tahini, etc.)' : ''}

If you include ANY food containing these allergens, the user could have a serious allergic reaction. This is a SAFETY requirement.
` : 'No food allergies reported.'}

${userProfile.food_dislikes?.length > 0 ? `
FOOD DISLIKES (avoid these foods):
The user dislikes: ${userProfile.food_dislikes.join(', ')}
Try to avoid these foods in the meal plan when possible.
` : ''}

Create a detailed 7-day meal plan with specific foods, portions, and recipes. Also include an exercise plan.

Return your response in this exact JSON format:
{
  "daily_calories": <number>,
  "daily_protein_g": <number>,
  "daily_carbs_g": <number>,
  "daily_fat_g": <number>,
  "meal_plan": [
    {
      "day": 1,
      "meals": [
        {
          "name": "Breakfast",
          "time": "8:00 AM",
          "foods": ["Food item 1 with portion", "Food item 2 with portion"],
          "calories": <number>,
          "protein_g": <number>,
          "recipe": "Brief cooking instructions if applicable"
        }
      ]
    }
  ],
  "exercise_plan": {
    "weekly_schedule": [
      {
        "day": "Monday",
        "workout": "Description of workout",
        "duration_minutes": <number>,
        "calories_burned": <number>
      }
    ],
    "notes": "General exercise guidance"
  },
  "water_intake_ml": <number>,
  "tips": ["Tip 1", "Tip 2"]
}

Only return valid JSON, no other text.`;

  try {
    const result = await model.generateContent(prompt);
    const responseText = result.response.text();

    // Extract JSON from response
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    throw new Error('Invalid response format');
  } catch (error) {
    console.error('Program generation error:', error);
    throw error;
  }
}

/**
 * Chat with AI about program and fitness
 */
async function chat(message, conversationHistory, userProfile, program, tier = 'free') {
  const model = getModel(tier);

  const systemContext = `You are Ophem, an AI fitness assistant. You help users with their diet and exercise programs.

USER PROFILE:
- Goal: ${userProfile?.goal}
- Current program calories: ${program?.daily_calories}
- Target weekly change: ${userProfile?.target_weight_change_per_week} lbs

GUIDELINES:
- Be encouraging and supportive
- Give specific, actionable advice
- Reference their program when relevant
- Keep responses concise: 2-4 short sentences or up to 3 bullets (<= 80 words)
- If asked to modify their program, explain the changes clearly`;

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
 * Parse uploaded program using OCR (if image) or text analysis
 */
async function parseProgram(content, type, tier = 'free') {
  const model = getModel(tier);

  let prompt;
  let input;

  if (type === 'image') {
    prompt = `Analyze this image of a diet/workout program. Extract all the information and structure it.`;
    input = [
      prompt,
      {
        inlineData: {
          data: content,
          mimeType: 'image/jpeg',
        },
      },
    ];
  } else {
    prompt = `Analyze this diet/workout program text and structure it:

${content}`;
    input = [prompt];
  }

  const structurePrompt = `

Return the extracted program in this JSON format:
{
  "daily_calories": <number or null if not specified>,
  "daily_protein_g": <number or null>,
  "meals": [
    {
      "name": "Meal name",
      "foods": ["Food items"],
      "time": "Time if specified"
    }
  ],
  "exercises": [
    {
      "name": "Exercise name",
      "sets": <number or null>,
      "reps": <number or null>,
      "duration": "Duration if specified"
    }
  ],
  "notes": "Any additional notes from the program",
  "confidence": <number 0-1 indicating how complete the extraction was>
}

Only return valid JSON.`;

  try {
    const fullInput = type === 'image'
      ? [prompt + structurePrompt, input[1]]
      : [prompt + structurePrompt];

    const result = await model.generateContent(fullInput);
    const responseText = result.response.text();

    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    throw new Error('Invalid response format');
  } catch (error) {
    console.error('Program parsing error:', error);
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
      'Focus on breakfast-appropriate items (eggs/omelets, oatmeal, yogurt parfaits, pancakes, French toast, avocado toast, breakfast bowls, breakfast burritos/sandwiches). Avoid lunch/dinner entrees (burgers, steaks, chicken/turkey plates) unless explicitly breakfast-style (e.g., chicken and waffles, turkey bacon/sausage).',
    lunch:
      'Focus on lunch-appropriate items (salads, bowls, wraps, sandwiches, lighter plates). Avoid breakfast-only items unless clearly offered all day.',
    dinner:
      'Focus on dinner-appropriate items (entrees, plates, hearty bowls). Avoid breakfast-only items.',
    snack:
      'Focus on smaller portions and light bites (snacks, smoothies, small plates). Avoid full entrees.',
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

module.exports = {
  analyzeFood,
  generateProgram,
  chat,
  parseProgram,
  scoreRestaurants,
  recommendRestaurantMenu,
};
