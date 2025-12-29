export const MACRO_META = {
  calories: {
    label: 'Calories',
    icon: 'fire',
    color: '#FF6B35',
    track: 'rgba(255, 107, 53, 0.2)',
    gradient: ['#FF6B35', '#FF9A54'],
  },
  protein: {
    label: 'Protein',
    icon: 'egg',
    color: '#13c8ec',
    track: 'rgba(19, 200, 236, 0.2)',
    gradient: ['#13c8ec', '#6FE3FF'],
  },
  carbs: {
    label: 'Carbs',
    icon: 'bread-slice',
    color: '#8BC34A',
    track: 'rgba(139, 195, 74, 0.2)',
    gradient: ['#8BC34A', '#C5E1A5'],
  },
  fat: {
    label: 'Fat',
    icon: 'cheese',
    color: '#FFC107',
    track: 'rgba(255, 193, 7, 0.2)',
    gradient: ['#FFC107', '#FFE082'],
  },
} as const;

export type MacroMeta = typeof MACRO_META[keyof typeof MACRO_META];
