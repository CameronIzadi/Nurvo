import { colors } from '../config/designSystem';

export const MACRO_META = {
  calories: {
    label: 'Calories',
    icon: 'fire',
    color: colors.macros.calories,
    track: 'rgba(19, 200, 236, 0.2)',
    gradient: ['#13c8ec', '#6FE3FF'] as [string, string],
  },
  protein: {
    label: 'Protein',
    icon: 'food-drumstick',
    color: colors.macros.protein,
    track: 'rgba(239, 68, 68, 0.2)',
    gradient: ['#EF4444', '#FCA5A5'] as [string, string],
  },
  carbs: {
    label: 'Carbs',
    icon: 'bread-slice',
    color: colors.macros.carbs,
    track: 'rgba(139, 92, 246, 0.2)',
    gradient: ['#8B5CF6', '#C4B5FD'] as [string, string],
  },
  fat: {
    label: 'Fat',
    icon: 'water',
    color: colors.macros.fat,
    track: 'rgba(245, 158, 11, 0.2)',
    gradient: ['#F59E0B', '#FCD34D'] as [string, string],
  },
} as const;

export type MacroMeta = typeof MACRO_META[keyof typeof MACRO_META];
