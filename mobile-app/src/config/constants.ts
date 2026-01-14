// API Configuration
const DEV_API_FALLBACK = 'https://6mq9m6raoe.execute-api.us-east-1.amazonaws.com/staging';
const API_URL_ENV = process.env.EXPO_PUBLIC_API_URL;

if (!API_URL_ENV) {
  if (__DEV__) {
    console.warn('EXPO_PUBLIC_API_URL is not set. Using dev fallback endpoint.');
  } else {
    throw new Error('EXPO_PUBLIC_API_URL is required in production.');
  }
}

export const API_URL = API_URL_ENV || (__DEV__ ? DEV_API_FALLBACK : '');

// Rate Limits
export const RATE_LIMITS = {
  free: {
    photos_per_day: 4,
    foody_finds_per_month: 0,
    trial_days: 7,
  },
  pro: {
    photos_per_day: 10,
    foody_finds_per_month: 28,
  },
};

// Activity Levels (Physical Activity Level multipliers)
export const ACTIVITY_LEVELS = {
  sedentary: {
    label: 'Sedentary',
    description: 'Little to no exercise',
    multiplier: 1.2,
  },
  light: {
    label: 'Lightly Active',
    description: 'Light exercise 1-3 days/week',
    multiplier: 1.375,
  },
  moderate: {
    label: 'Moderately Active',
    description: 'Moderate exercise 3-5 days/week',
    multiplier: 1.55,
  },
  very_active: {
    label: 'Very Active',
    description: 'Hard exercise 6-7 days/week',
    multiplier: 1.725,
  },
  extra_active: {
    label: 'Extra Active',
    description: 'Very hard exercise/physical job',
    multiplier: 1.9,
  },
};

// Intensity Levels (lbs per week)
export const INTENSITY_LEVELS = {
  low: {
    label: 'Low Intensity',
    description: 'Sustainable, gradual progress',
    weight_change_per_week: 0.5, // lbs
    weight_change_per_week_kg: 0.23,
  },
  medium: {
    label: 'Medium Intensity',
    description: 'Standard recommended rate',
    weight_change_per_week: 1.0,
    weight_change_per_week_kg: 0.45,
  },
  high: {
    label: 'High Intensity',
    description: 'Aggressive, requires discipline',
    weight_change_per_week: 1.75, // average of 1.5-2.0
    weight_change_per_week_kg: 0.79,
  },
};

// Medical Conditions that affect metabolism
export const MEDICAL_CONDITIONS = [
  { id: 'diabetes_type1', label: 'Type 1 Diabetes' },
  { id: 'diabetes_type2', label: 'Type 2 Diabetes' },
  { id: 'hypothyroidism', label: 'Hypothyroidism (Underactive Thyroid)' },
  { id: 'hyperthyroidism', label: 'Hyperthyroidism (Overactive Thyroid)' },
  { id: 'pcos', label: 'PCOS (Polycystic Ovary Syndrome)' },
  { id: 'insulin_resistance', label: 'Insulin Resistance' },
  { id: 'cushings', label: "Cushing's Syndrome" },
  { id: 'medications', label: 'Medications affecting weight (steroids, antidepressants, etc.)' },
  { id: 'none', label: 'None of the above' },
];

// Common Allergens
export const COMMON_ALLERGENS = [
  { id: 'dairy', label: 'Dairy' },
  { id: 'eggs', label: 'Eggs' },
  { id: 'fish', label: 'Fish' },
  { id: 'shellfish', label: 'Shellfish' },
  { id: 'tree_nuts', label: 'Tree Nuts' },
  { id: 'peanuts', label: 'Peanuts' },
  { id: 'wheat', label: 'Wheat/Gluten' },
  { id: 'soy', label: 'Soy' },
  { id: 'sesame', label: 'Sesame' },
];

// Dietary Preferences
export const DIETARY_PREFERENCES = [
  { id: 'none', label: 'No Restrictions', icon: 'food' },
  { id: 'vegetarian', label: 'Vegetarian', icon: 'leaf' },
  { id: 'vegan', label: 'Vegan', icon: 'sprout' },
];

// RevenueCat Configuration
export const REVENUECAT_API_KEY = process.env.EXPO_PUBLIC_REVENUECAT_API_KEY || '';
export const REVENUECAT_ENABLED = Boolean(REVENUECAT_API_KEY);

// App Store Product IDs
export const PRODUCT_IDS = {
  pro_monthly: 'nurvo_pro_monthly',
};
