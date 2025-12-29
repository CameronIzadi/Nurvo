import { ServiceStyle } from '../types/foodyFinds';

export const formatServiceStyle = (serviceStyle?: ServiceStyle | null) => {
  if (serviceStyle === 'quick_bite') return 'Quick Bite';
  if (serviceStyle === 'sit_down') return 'Sit-Down';
  return null;
};
