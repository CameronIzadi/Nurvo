/**
 * Nurvo Design System
 * Personality: Data-Driven Analyst + Encouraging Coach
 * "A smart friend who tracks everything precisely but celebrates your wins."
 */

// =============================================================================
// COLOR SYSTEM
// =============================================================================

export const colors = {
  // BASE (Analytical Foundation) - Softer dark for better usability
  base: {
    background: '#121214',      // Softer black, less harsh
    surface: '#1C1C1E',         // Elevated cards with clear distinction
    surfaceAlt: '#2A2A2C',      // Secondary surfaces
    border: '#3F3F46',          // Subtle separation
  },

  // LIGHT MODE BASE
  baseLight: {
    background: '#EAEBEF',       // Cooler, darker background for contrast
    surface: '#FFFFFF',          // Pure white cards
    surfaceAlt: '#F5F6F8',       // Slightly off-white for nested elements
    border: '#D8DAE0',           // More visible border
    cardBorder: '#E2E4EA',       // Subtle card edge definition
  },

  // ACCENT (Data & Action)
  accent: {
    primary: '#13c8ec',         // Brand cyan - distinctive
    primaryMuted: '#0e9ab8',    // Hover/pressed states
    primarySoft: 'rgba(19, 200, 236, 0.15)', // Background tint
  },

  // ENCOURAGEMENT (Coach Warmth)
  feedback: {
    success: '#22C55E',         // Goal achieved, on track
    successSoft: '#166534',     // Background for success states
    successBg: 'rgba(34, 197, 94, 0.15)',
    warning: '#F59E0B',         // Attention needed, not alarm
    warningSoft: '#854D0E',     // Background for warnings
    warningBg: 'rgba(245, 158, 11, 0.15)',
    error: '#EF4444',           // Errors
    errorSoft: '#991B1B',
    errorBg: 'rgba(239, 68, 68, 0.15)',
    celebrate: '#F472B6',       // Milestone moments (pink warmth)
    celebrateBg: 'rgba(244, 114, 182, 0.15)',
  },

  // MACROS (Distinct but Cohesive)
  macros: {
    protein: '#EF4444',         // Red - energy, strength
    carbs: '#8B5CF6',           // Violet - fuel, sustenance
    fat: '#F59E0B',             // Amber - warmth, essential
    calories: '#13c8ec',        // Cyan - ties to brand
  },

  // TEXT (Hierarchy)
  text: {
    primary: '#FAFAFA',         // Primary content
    muted: '#A1A1AA',           // Secondary, labels
    soft: '#71717A',            // Tertiary, hints
    faint: '#52525B',           // Disabled, very subtle
  },

  textLight: {
    primary: '#18181B',
    muted: '#52525B',
    soft: '#71717A',
    faint: '#A1A1AA',
  },
};

// =============================================================================
// GRADIENT SYSTEM (Distinctive gradients with real color shifts)
// =============================================================================

export const gradients = {
  // Hero card - neutral dark charcoal (clean, no blue tint)
  hero: ['#2A2A2C', '#1E1E20'] as [string, string],

  // Standard cards - subtle warm undertone
  card: ['#242426', '#1A1A1C'] as [string, string],

  // Elevated/interactive - slightly lighter for hierarchy
  elevated: ['#282A2E', '#1E2022'] as [string, string],

  // Success states (coach warmth) - forest depth
  success: ['#1a3d2e', '#0c1a14'] as [string, string],

  // AI/special features - ocean depth
  ai: ['#1a3854', '#0c1620'] as [string, string],

  // Celebration moments - deep rose
  celebrate: ['#3d1a32', '#180c14'] as [string, string],

  // Light mode variants - pure white cards that pop against cooler background
  heroLight: ['#FFFFFF', '#FAFBFD'] as [string, string],
  cardLight: ['#FFFFFF', '#FCFCFD'] as [string, string],
  elevatedLight: ['#FFFFFF', '#F8F9FB'] as [string, string],

  // Accent gradients for special elements
  accentCyan: ['#0a3d4d', '#061e26'] as [string, string],
  accentWarm: ['#3d2a1a', '#1a1410'] as [string, string],
};

// =============================================================================
// TYPOGRAPHY SYSTEM
// =============================================================================

export const typography = {
  // Font families (maps to loaded Outfit fonts)
  fonts: {
    regular: 'Outfit_400Regular',
    medium: 'Outfit_500Medium',
    semiBold: 'Outfit_600SemiBold',
    bold: 'Outfit_700Bold',
  },

  // DISPLAY - Hero numbers, big wins
  displayLarge: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 44,
    lineHeight: 52,
  },
  displayMedium: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 36,
    lineHeight: 44,
  },

  // DATA - Macro values, stats (tabular numbers for alignment)
  dataLarge: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 28,
    lineHeight: 32,
  },
  dataMedium: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 20,
    lineHeight: 24,
  },
  dataSmall: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 16,
    lineHeight: 20,
  },

  // HEADLINES - Section titles
  headlineLarge: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 24,
    lineHeight: 32,
  },
  headlineMedium: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 20,
    lineHeight: 28,
  },
  headlineSmall: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 18,
    lineHeight: 24,
  },

  // BODY - Content, descriptions
  bodyLarge: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 16,
    lineHeight: 24,
  },
  bodyMedium: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 14,
    lineHeight: 20,
  },
  bodySmall: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 12,
    lineHeight: 16,
  },

  // LABELS - Small text, captions
  labelLarge: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: 0.5,
  },
  labelMedium: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.5,
  },
  labelSmall: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 11,
    lineHeight: 16,
    letterSpacing: 0.8,
  },
};

// =============================================================================
// SPACING & SIZING
// =============================================================================

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
};

export const radius = {
  sm: 8,
  md: 12,
  lg: 14,
  xl: 16,
  xxl: 20,
  pill: 999,
};

// =============================================================================
// COMPONENT HIERARCHY
// =============================================================================

export const cardStyles = {
  // HERO - 1 per screen max, most important
  hero: {
    padding: 24,
    borderRadius: radius.xl,
    gradient: gradients.hero,
    gradientLight: gradients.heroLight,
  },

  // PRIMARY - 2-3 per screen, important info
  primary: {
    padding: 20,
    borderRadius: radius.lg,
    gradient: gradients.elevated,
    gradientLight: gradients.elevatedLight,
  },

  // SECONDARY - Supporting info
  secondary: {
    padding: 16,
    borderRadius: radius.md,
    gradient: gradients.card,
    gradientLight: gradients.cardLight,
  },

  // UTILITY - Lists, settings
  utility: {
    padding: 12,
    borderRadius: radius.sm,
  },
};

// =============================================================================
// MOTION SYSTEM
// =============================================================================

export const motion = {
  // Spring physics for natural feel
  spring: {
    damping: 15,
    stiffness: 150,
    mass: 1,
  },

  // Stagger timing for lists
  stagger: {
    delayChildren: 100,
    staggerChildren: 50,
  },

  // Number counting animation
  countUp: {
    duration: 800,
  },

  // Progress bars
  progress: {
    duration: 600,
  },

  // Success celebration
  celebrate: {
    duration: 300,
  },

  // Quick transitions
  quick: {
    duration: 150,
  },

  // Standard transitions
  standard: {
    duration: 250,
  },
};

// =============================================================================
// THEME TOKENS (for ThemeContext consumption)
// =============================================================================

export type AppThemeTokens = {
  // Base colors
  background: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  divider: string;
  cardBorder: string;

  // Text colors
  text: string;
  textMuted: string;
  textSoft: string;
  textFaint: string;

  // Card colors
  cardText: string;
  cardTextMuted: string;
  cardItem: string;
  cardItemAlt: string;
  cardItemStrong: string;

  // Gradients
  heroGradient: [string, string];
  cardGradient: [string, string];
  elevatedGradient: [string, string];
  successGradient: [string, string];
  aiGradient: [string, string];
  celebrateGradient: [string, string];

  // Legacy support (keeping for backward compatibility during migration)
  cardGradientStrong: [string, string];

  // Accent
  primary: string;
  primaryMuted: string;
  primarySoft: string;

  // Feedback
  success: string;
  successSoft: string;
  successBg: string;
  warning: string;
  warningSoft: string;
  warningBg: string;
  error: string;
  errorSoft: string;
  errorBg: string;
  celebrate: string;
  celebrateBg: string;

  // Macros
  macroProtein: string;
  macroCarbs: string;
  macroFat: string;
  macroCalories: string;
};

export const getDarkThemeTokens = (): AppThemeTokens => ({
  // Base
  background: colors.base.background,
  surface: colors.base.surface,
  surfaceAlt: colors.base.surfaceAlt,
  border: colors.base.border,
  divider: 'rgba(255, 255, 255, 0.08)',
  cardBorder: 'transparent',  // No border needed in dark mode

  // Text
  text: colors.text.primary,
  textMuted: colors.text.muted,
  textSoft: colors.text.soft,
  textFaint: colors.text.faint,

  // Card
  cardText: colors.text.primary,
  cardTextMuted: colors.text.muted,
  cardItem: colors.base.surfaceAlt,
  cardItemAlt: colors.base.surface,
  cardItemStrong: colors.base.border,

  // Gradients
  heroGradient: gradients.hero,
  cardGradient: gradients.card,
  elevatedGradient: gradients.card,
  successGradient: gradients.success,
  aiGradient: gradients.ai,
  celebrateGradient: gradients.celebrate,
  cardGradientStrong: gradients.card,

  // Accent
  primary: colors.accent.primary,
  primaryMuted: colors.accent.primaryMuted,
  primarySoft: colors.accent.primarySoft,

  // Feedback
  success: colors.feedback.success,
  successSoft: colors.feedback.successSoft,
  successBg: colors.feedback.successBg,
  warning: colors.feedback.warning,
  warningSoft: colors.feedback.warningSoft,
  warningBg: colors.feedback.warningBg,
  error: colors.feedback.error,
  errorSoft: colors.feedback.errorSoft,
  errorBg: colors.feedback.errorBg,
  celebrate: colors.feedback.celebrate,
  celebrateBg: colors.feedback.celebrateBg,

  // Macros
  macroProtein: colors.macros.protein,
  macroCarbs: colors.macros.carbs,
  macroFat: colors.macros.fat,
  macroCalories: colors.macros.calories,
});

export const getLightThemeTokens = (): AppThemeTokens => ({
  // Base
  background: colors.baseLight.background,
  surface: colors.baseLight.surface,
  surfaceAlt: colors.baseLight.surfaceAlt,
  border: colors.baseLight.border,
  divider: colors.baseLight.border,
  cardBorder: colors.baseLight.cardBorder,  // Subtle border for card definition

  // Text
  text: colors.textLight.primary,
  textMuted: colors.textLight.muted,
  textSoft: colors.textLight.soft,
  textFaint: colors.textLight.faint,

  // Card
  cardText: colors.textLight.primary,
  cardTextMuted: colors.textLight.muted,
  cardItem: colors.baseLight.surfaceAlt,
  cardItemAlt: colors.baseLight.surface,
  cardItemStrong: colors.baseLight.border,

  // Gradients
  heroGradient: gradients.heroLight,
  cardGradient: gradients.cardLight,
  elevatedGradient: gradients.elevatedLight,
  successGradient: gradients.success, // Keep dark for contrast
  aiGradient: gradients.ai,
  celebrateGradient: gradients.celebrate,
  cardGradientStrong: gradients.elevatedLight,

  // Accent
  primary: colors.accent.primary,
  primaryMuted: colors.accent.primaryMuted,
  primarySoft: colors.accent.primarySoft,

  // Feedback
  success: colors.feedback.success,
  successSoft: colors.feedback.successSoft,
  successBg: colors.feedback.successBg,
  warning: colors.feedback.warning,
  warningSoft: colors.feedback.warningSoft,
  warningBg: colors.feedback.warningBg,
  error: colors.feedback.error,
  errorSoft: colors.feedback.errorSoft,
  errorBg: colors.feedback.errorBg,
  celebrate: colors.feedback.celebrate,
  celebrateBg: colors.feedback.celebrateBg,

  // Macros
  macroProtein: colors.macros.protein,
  macroCarbs: colors.macros.carbs,
  macroFat: colors.macros.fat,
  macroCalories: colors.macros.calories,
});
