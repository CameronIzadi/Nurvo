const toNumber = (value) => {
  const numberValue = Number(value);
  return Number.isFinite(numberValue) ? numberValue : null;
};

const MEAL_WINDOWS = ['breakfast', 'lunch', 'dinner'];

/**
 * Time-adjusted calories per pound of weight change.
 *
 * Research basis: Hall KD, et al. Lancet 2011 and Int J Obes 2013
 *
 * Early weight loss includes significant water and glycogen depletion,
 * which requires fewer calories per pound. As weight loss continues,
 * a higher proportion is fat tissue (approaching 3,500 cal/lb).
 *
 * @param {number} weeksIntoProgram - Weeks since user started their goal
 * @returns {number} - Effective calories per pound for projections
 */
const getCaloriesPerPound = (weeksIntoProgram = 12) => {
  if (weeksIntoProgram <= 2) return 2200;   // High water/glycogen loss
  if (weeksIntoProgram <= 4) return 2500;   // Transitioning
  if (weeksIntoProgram <= 8) return 2900;   // Mostly fat loss
  if (weeksIntoProgram <= 12) return 3200;  // Approaching steady state
  return 3500;                               // Primarily fat tissue
};

/**
 * Estimate adaptive thermogenesis (metabolic adaptation) during weight loss.
 *
 * Research basis: Müller & Bosy-Westphal, Obesity 2013
 *
 * AT typically ranges from 50-180 kcal/day during active caloric restriction.
 * We model it conservatively as a percentage of BMR based on weight lost.
 *
 * @param {number} weightLostKg - Total weight lost since starting
 * @param {number} bmr - Current basal metabolic rate
 * @param {string} goal - User's goal (only applies to weight loss)
 * @returns {number} - Estimated daily AT reduction in calories
 */
const estimateAdaptiveThermogenesis = (weightLostKg, bmr, goal) => {
  // Only applies to weight loss
  if (goal !== 'lose_weight' || weightLostKg <= 0) return 0;

  // Conservative estimate: ~5% of BMR per 10kg lost, capped at 12%
  // This yields ~85 kcal AT for a 1700 BMR person who lost 10kg
  const atPercent = Math.min(0.12, 0.005 * weightLostKg);
  return Math.round(bmr * atPercent);
};

/**
 * Calculate TDEE with adaptive thermogenesis adjustment.
 *
 * @param {number} bmr - Basal metabolic rate
 * @param {string} activityLevel - User's activity level
 * @param {number} weightLostKg - Weight lost since starting (for AT adjustment)
 * @param {string} goal - User's goal
 * @returns {number} - Adjusted TDEE accounting for metabolic adaptation
 */
const calculateAdjustedTDEE = (bmr, activityLevel, weightLostKg = 0, goal = 'maintain') => {
  const baseTDEE = calculateTDEE(bmr, activityLevel);
  const atReduction = estimateAdaptiveThermogenesis(weightLostKg, bmr, goal);
  return baseTDEE - atReduction;
};

const MEAL_RATIOS_BY_GOAL = {
  lose_weight: { breakfast: 0.35, lunch: 0.35, dinner: 0.3 },
  maintain: { breakfast: 0.3, lunch: 0.35, dinner: 0.35 },
  gain_weight: { breakfast: 0.25, lunch: 0.35, dinner: 0.4 },
};

const DEFAULT_MEAL_RATIOS = MEAL_RATIOS_BY_GOAL.maintain;

const getMealWindowForHour = (hour) => {
  if (hour >= 5 && hour < 11) return 'breakfast';
  if (hour >= 11 && hour < 16) return 'lunch';
  if (hour >= 16 && hour < 22) return 'dinner';
  if (hour < 5) return 'breakfast';
  return 'dinner';
};

const getMealRatios = (goal) => MEAL_RATIOS_BY_GOAL[goal] || DEFAULT_MEAL_RATIOS;

const calculateBMR = (weightKg, heightCm, age, gender) => {
  if (gender === 'male') {
    return (10 * weightKg) + (6.25 * heightCm) - (5 * age) + 5;
  }
  return (10 * weightKg) + (6.25 * heightCm) - (5 * age) - 161;
};

// Physical Activity Level (PAL) multipliers
const ACTIVITY_MULTIPLIERS = {
  sedentary: 1.2,      // Little to no exercise
  light: 1.375,        // Light exercise 1-3 days/week
  moderate: 1.55,      // Moderate exercise 3-5 days/week
  very_active: 1.725,  // Hard exercise 6-7 days/week
  extra_active: 1.9,   // Very hard exercise/physical job
};

const calculateTDEE = (bmr, activityLevel) => {
  const pal = ACTIVITY_MULTIPLIERS[activityLevel] || ACTIVITY_MULTIPLIERS.moderate;
  return Math.round(bmr * pal);
};

const calculateTargetCalories = (tdee, goal, weightChangePerWeek) => {
  const weeklyCalorieAdjustment = weightChangePerWeek * 3500;
  const dailyCalorieAdjustment = Math.round(weeklyCalorieAdjustment / 7);

  if (goal === 'lose_weight') {
    return Math.max(1200, tdee - dailyCalorieAdjustment);
  }
  if (goal === 'gain_weight') {
    return tdee + dailyCalorieAdjustment;
  }
  return tdee;
};

const allocateByRatio = (total, ratios) => {
  const breakfast = Math.round(total * ratios.breakfast);
  const lunch = Math.round(total * ratios.lunch);
  const dinner = Math.max(0, Math.round(total - breakfast - lunch));
  return { breakfast, lunch, dinner };
};

const buildMealTargets = (daily, ratios) => {
  const calories = allocateByRatio(daily.daily_calories, ratios);
  const protein = allocateByRatio(daily.daily_protein_g, ratios);
  const carbs = allocateByRatio(daily.daily_carbs_g, ratios);
  const fat = allocateByRatio(daily.daily_fat_g, ratios);

  return {
    ratios,
    windows: {
      breakfast: {
        calories: calories.breakfast,
        protein_g: protein.breakfast,
        carbs_g: carbs.breakfast,
        fat_g: fat.breakfast,
      },
      lunch: {
        calories: calories.lunch,
        protein_g: protein.lunch,
        carbs_g: carbs.lunch,
        fat_g: fat.lunch,
      },
      dinner: {
        calories: calories.dinner,
        protein_g: protein.dinner,
        carbs_g: carbs.dinner,
        fat_g: fat.dinner,
      },
    },
  };
};

const computeMacroTargets = (profile) => {
  if (!profile) return null;

  const weightKg = toNumber(profile.weight_kg);
  const heightCm = toNumber(profile.height_cm);
  const age = toNumber(profile.age);
  const goal = profile.goal;
  const gender = profile.gender;
  const targetChange = toNumber(profile.target_weight_change_per_week);
  const activityLevel = profile.activity_level || 'moderate';

  if (!weightKg || !heightCm || !age || !goal || !gender || targetChange == null) {
    return null;
  }

  const bmr = calculateBMR(weightKg, heightCm, age, gender);
  const tdee = calculateTDEE(bmr, activityLevel);
  const dailyCalories = calculateTargetCalories(tdee, goal, targetChange);

  const proteinMultiplier = goal === 'gain_weight' ? 2.0 : 1.6;
  const dailyProtein = Math.round(weightKg * proteinMultiplier);
  const dailyFat = Math.round((dailyCalories * 0.25) / 9);
  const dailyCarbs = Math.round((dailyCalories - (dailyProtein * 4) - (dailyFat * 9)) / 4);

  const daily = {
    daily_calories: dailyCalories,
    daily_protein_g: Math.max(0, dailyProtein),
    daily_carbs_g: Math.max(0, dailyCarbs),
    daily_fat_g: Math.max(0, dailyFat),
  };

  const ratios = getMealRatios(goal);
  const meal_targets = buildMealTargets(daily, ratios);

  return {
    ...daily,
    meal_targets,
  };
};

module.exports = {
  MEAL_WINDOWS,
  ACTIVITY_MULTIPLIERS,
  calculateBMR,
  calculateTDEE,
  calculateAdjustedTDEE,
  calculateTargetCalories,
  computeMacroTargets,
  getMealRatios,
  getMealWindowForHour,
  getCaloriesPerPound,
  estimateAdaptiveThermogenesis,
};
