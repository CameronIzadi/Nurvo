import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { View, StyleSheet, FlatList, Image, TouchableOpacity, Modal, Dimensions, ViewToken, Alert, Platform } from 'react-native';
import { Text, ActivityIndicator, Button } from 'react-native-paper';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useRoute, useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as MediaLibrary from 'expo-media-library';
import ViewShot from 'react-native-view-shot';
import { RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Animated, {
  useSharedValue,
  useAnimatedProps,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withDelay,
  withSequence,
  interpolateColor,
  interpolate,
  Easing,
  SharedValue,
  runOnJS,
} from 'react-native-reanimated';
import { useTheme } from '../../context/ThemeContext';
import { useUser } from '../../context/UserContext';
import { api } from '../../services/api';
import { showRevenueCatPaywall } from '../../services/revenuecat';
import { TrendsStackParamList } from '../../navigation/TrendsNavigator';
import { useUpgradeNavigation } from '../../navigation/useUpgradeNavigation';
import { Card } from '../../components';

const SCREEN = Dimensions.get('window');
const SCREEN_WIDTH = SCREEN.width;
const SCREEN_HEIGHT = SCREEN.height;
const AnimatedLinearGradient = Animated.createAnimatedComponent(LinearGradient);

const UNLOCK_DELAY_MS = 600;

const PALETTES = [
  {
    name: 'analyze',
    colors: ['#4B19F2', '#2B0D9D', '#240A86'] as const,
    pulse: ['#6A34FF', '#3A1BB8', '#180A70'] as const,
  },
  {
    name: 'mealModal',
    colors: ['#2A0C4E', '#5A23B2', '#6D28D9'] as const,
    pulse: ['#3A1264', '#7A36D1', '#8B4CFF'] as const,
  },
  {
    name: 'pic4',
    colors: ['#0f2027', '#203a43', '#2c5364'] as const,
    pulse: ['#1a2f37', '#2b4e5a', '#3b6e84'] as const,
  },
  {
    name: 'pic5',
    colors: ['#1f4037', '#99f2c8'] as const,
    pulse: ['#2a5b4c', '#b9f9db'] as const,
  },
  {
    name: 'darkOcean',
    colors: ['#373b44', '#4286f4'] as const,
    pulse: ['#2f343d', '#5a97ff'] as const,
  },
  {
    name: 'eveningSunshine',
    colors: ['#b92b27', '#1565c0'] as const,
    pulse: ['#c63a36', '#2a74d6'] as const,
  },
  {
    name: 'neuromancer',
    colors: ['#f953c6', '#b91d73'] as const,
    pulse: ['#ff6cd1', '#cf2b88'] as const,
  },
  {
    name: 'azurLane',
    colors: ['#7F7FD5', '#86A8E7', '#91EAE4'] as const,
    pulse: ['#6d6fd1', '#7e9fe3', '#7fe6df'] as const,
  },
  {
    name: 'witchingHour',
    colors: ['#c31432', '#240b36'] as const,
    pulse: ['#d4253f', '#341248'] as const,
  },
  {
    name: 'ultraViolet',
    colors: ['#654ea3', '#eaafc8'] as const,
    pulse: ['#745bb2', '#f0bdd2'] as const,
  },
];

const formatDateRange = (startKey?: string, endKey?: string) => {
  if (!startKey || !endKey) return '';
  const startDate = new Date(`${startKey}T00:00:00`);
  const endDate = new Date(`${endKey}T00:00:00`);
  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) return '';
  const formatDate = (d: Date) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  return `${formatDate(startDate)}-${formatDate(endDate).split(' ')[1]}`;
};

const shuffleArray = <T,>(input: T[]): T[] => {
  const arr = [...input];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
};

const normalizeGradient = (colors: string[], pulseColors: string[]) => {
  const base = colors.length ? colors : ['#000000'];
  const pulse = pulseColors.length ? pulseColors : base;
  const length = Math.max(base.length, pulse.length);
  return {
    base: Array.from({ length }, (_, index) => base[index] ?? base[base.length - 1]),
    pulse: Array.from({ length }, (_, index) => pulse[index] ?? pulse[pulse.length - 1]),
  };
};

const RecapGradientAnimated = React.memo(({
  colors,
  pulseColors,
  progress,
  rotation,
  style,
}: {
  colors: readonly string[];
  pulseColors: readonly string[];
  progress: SharedValue<number>;
  rotation: SharedValue<number>;
  style?: any;
}) => {
  const normalized = useMemo(() => normalizeGradient(colors, pulseColors), [colors, pulseColors]);
  
  const animatedProps = useAnimatedProps(() => {
    // Calculate rotating start/end points
    const angle = rotation.value * 2 * Math.PI;
    const cx = 0.5;
    const cy = 0.5;
    const r = 0.7; // Radius of rotation

    return {
      colors: normalized.base.map((color, index) =>
        interpolateColor(progress.value, [0, 1], [color, normalized.pulse[index]], 'HSV')
      ),
      start: {
        x: cx + r * Math.cos(angle),
        y: cy + r * Math.sin(angle),
      },
      end: {
        x: cx + r * Math.cos(angle + Math.PI),
        y: cy + r * Math.sin(angle + Math.PI),
      },
    };
  });

  return (
    <AnimatedLinearGradient
      animatedProps={animatedProps}
      style={[styles.gradientFill, style]}
    />
  );
});

const RecapGradientStatic = React.memo(({ colors }: { colors: readonly string[] }) => (
  <LinearGradient
    colors={colors as unknown as [string, string, ...string[]]}
    start={{ x: 0.1, y: 0.1 }}
    end={{ x: 0.9, y: 0.9 }}
    style={styles.gradientFill}
  />
));

type MealDetail = {
  id?: string;
  name: string;
  reason: string;
  image_url?: string | null;
  calories?: number;
  protein_g?: number;
  carbs_g?: number;
  fat_g?: number;
};

type Recap = {
  rating: number;
  best_meal?: MealDetail;
  worst_meal?: MealDetail;
  summary?: string;
  notes?: string[];
  week_start?: string;
  week_end?: string;
};

type WeeklyRecapRouteProp = RouteProp<TrendsStackParamList, 'WeeklyRecap'>;

type RecapStepType = 'intro' | 'best' | 'tough' | 'rating' | 'share';

type StepData = {
  key: string;
  type: RecapStepType;
  palette: string[];
  pulsePalette: string[];
};

// Share step component with ViewShot capture
const ShareStep = React.memo(({
  palette,
  recap,
  recapWeekRange,
  insetsTop,
  insetsBottom,
  onClose,
  onSaveComplete,
}: {
  palette: string[];
  recap: Recap | null;
  recapWeekRange: string;
  insetsTop: number;
  insetsBottom: number;
  onClose: () => void;
  onSaveComplete: () => void;
}) => {
  const viewShotRef = useRef<ViewShot>(null);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (saving) return;

    try {
      setSaving(true);

      // Request permissions
      const { status } = await MediaLibrary.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Permission Required',
          'Please allow access to your photo library to save your recap.',
          [{ text: 'OK' }]
        );
        setSaving(false);
        return;
      }

      // Capture the view
      if (viewShotRef.current?.capture) {
        const uri = await viewShotRef.current.capture();

        // Save to camera roll
        await MediaLibrary.saveToLibraryAsync(uri);

        Alert.alert(
          'Saved!',
          'Your weekly recap has been saved to your photos.',
          [{ text: 'OK', onPress: onSaveComplete }]
        );
      }
    } catch (error) {
      console.error('Save error:', error);
      Alert.alert('Error', 'Failed to save your recap. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.stepContainer}>
      {/* Background gradient - must be absolutely positioned */}
      <LinearGradient
        colors={palette as unknown as [string, string, ...string[]]}
        start={{ x: 0.1, y: 0.1 }}
        end={{ x: 0.9, y: 0.9 }}
        style={[StyleSheet.absoluteFillObject]}
      />
      <View style={styles.gradientShade} />

      {/* Share Header */}
      <View style={[styles.shareHeader, { paddingTop: 12 + insetsTop }]}>
        <View style={styles.shareHeaderSpacer} />
        <Text style={styles.shareHeaderTitle}>Share</Text>
        <TouchableOpacity
          style={styles.closeButton}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Close"
        >
          <MaterialCommunityIcons name="close" size={20} color="#F8F7FF" />
        </TouchableOpacity>
      </View>

      {/* Zoomed Out Card Preview */}
      <View style={styles.shareCardContainer}>
        <View style={styles.shareCardWrapper}>
          <ViewShot
            ref={viewShotRef}
            options={{ format: 'png', quality: 1 }}
            style={styles.viewShotContainer}
          >
            <LinearGradient
              colors={palette as unknown as [string, string, ...string[]]}
              start={{ x: 0.2, y: 0 }}
              end={{ x: 0.8, y: 1 }}
              style={styles.shareCardGradient}
            >
              {/* Week Header */}
              <Text style={styles.shareCardWeekTitle}>
                {recapWeekRange ? `Week of ${recapWeekRange}` : 'Weekly Recap'}
              </Text>

              {/* Best Meal Section */}
              {recap?.best_meal?.name && (
                <View style={styles.shareCardSection}>
                  <View style={styles.shareCardSectionHeader}>
                    <Text style={styles.shareCardEmoji}>🏆</Text>
                    <Text style={styles.shareCardSectionLabel}>Best Meal</Text>
                  </View>
                  {recap.best_meal.image_url && (
                    <Image
                      source={{ uri: recap.best_meal.image_url }}
                      style={styles.shareCardImage}
                    />
                  )}
                  <Text style={styles.shareCardMealName}>{recap.best_meal.name}</Text>
                </View>
              )}

              {/* Toughest Meal Section */}
              {recap?.worst_meal?.name && (
                <View style={styles.shareCardSection}>
                  <View style={styles.shareCardSectionHeader}>
                    <Text style={styles.shareCardEmoji}>💪</Text>
                    <Text style={styles.shareCardSectionLabel}>Toughest Meal</Text>
                  </View>
                  {recap.worst_meal.image_url && (
                    <Image
                      source={{ uri: recap.worst_meal.image_url }}
                      style={styles.shareCardImage}
                    />
                  )}
                  <Text style={styles.shareCardMealName}>{recap.worst_meal.name}</Text>
                </View>
              )}

              {/* Rating Section */}
              <View style={styles.shareCardRatingSection}>
                <Text style={styles.shareCardRatingLabel}>Weekly Rating</Text>
                <Text style={styles.shareCardRatingValue}>
                  {recap?.rating ?? '--'}
                  <Text style={styles.shareCardRatingUnit}>/10</Text>
                </Text>
              </View>

              {/* App Branding */}
              <Text style={styles.shareCardBranding}>Nurvo</Text>
            </LinearGradient>
          </ViewShot>
        </View>
      </View>

      {/* Save Button */}
      <View style={[styles.shareBottomBar, { paddingBottom: insetsBottom + 16 }]}>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={handleSave}
          disabled={saving}
          style={[styles.saveButton, saving && styles.saveButtonDisabled]}
          accessibilityRole="button"
          accessibilityLabel="Save to photos"
        >
          <MaterialCommunityIcons
            name="download"
            size={20}
            color={saving ? 'rgba(248,247,255,0.5)' : '#14141C'}
            style={styles.saveButtonIcon}
          />
          <Text style={[styles.saveButtonText, saving && styles.saveButtonTextDisabled]}>
            {saving ? 'Saving...' : 'Save to Photos'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
});

// Separated component for performance optimization
const StepItem = React.memo(({
  item,
  index,
  activeIndex,
  recap,
  recapWeekRange,
  onUnlock,
  onImagePress,
  insetsTop,
  onClose,
  gradientProgress,
  rotationProgress,
  driftStyle
}: {
  item: StepData;
  index: number;
  activeIndex: number;
  recap: Recap | null;
  recapWeekRange: string;
  onUnlock: (index: number) => void;
  onImagePress: (meal: MealDetail) => void;
  insetsTop: number;
  onClose: () => void;
  gradientProgress: SharedValue<number>;
  rotationProgress: SharedValue<number>;
  driftStyle: any;
}) => {
  const isActive = index === activeIndex;

  // Animation values for this specific step's content
  const titleOpacity = useSharedValue(0);
  const subtitleOpacity = useSharedValue(0);
  const detailOpacity = useSharedValue(0);
  const detailScale = useSharedValue(0.88);

  useEffect(() => {
    if (isActive) {
      const isIntro = item.type === 'intro';
      const initialDelay = isIntro ? 1200 : 600;

      titleOpacity.value = withDelay(initialDelay, withTiming(1, { duration: 800 }));
      subtitleOpacity.value = withDelay(initialDelay + 1500, withTiming(1, { duration: 800 }));

      detailOpacity.value = withDelay(initialDelay + 3200, withTiming(1, { duration: 800 }));

      if (isIntro) {
        detailScale.value = withDelay(initialDelay + 3200, withTiming(1, { duration: 1000, easing: Easing.out(Easing.back(1.2)) }));
      } else {
        detailScale.value = withDelay(initialDelay + 3200, withTiming(1, { duration: 800 }));
      }

      // Signal unlock after animations
      const unlockTimer = setTimeout(() => {
        onUnlock(index);
      }, initialDelay + 5000);

      return () => clearTimeout(unlockTimer);
    }
  }, [isActive, item.type, onUnlock, index]);

  const animatedTitleStyle = useAnimatedStyle(() => ({ opacity: titleOpacity.value }));
  const animatedSubtitleStyle = useAnimatedStyle(() => ({ opacity: subtitleOpacity.value }));
  const animatedDetailStyle = useAnimatedStyle(() => ({
    opacity: detailOpacity.value,
    transform: [{ scale: detailScale.value }]
  }));
  const animatedDetailFadeStyle = useAnimatedStyle(() => ({ opacity: detailOpacity.value }));

  return (
    <View style={styles.stepContainer}>
      <Animated.View style={[styles.gradientMotion, isActive && driftStyle]}>
        {isActive ? (
          <RecapGradientAnimated
            colors={item.palette}
            pulseColors={item.pulsePalette}
            progress={gradientProgress}
            rotation={rotationProgress}
          />
        ) : (
          <RecapGradientStatic colors={item.palette} />
        )}
      </Animated.View>
      <View style={styles.gradientShade} />

      <View style={[styles.stepHeader, { paddingTop: 12 + insetsTop }]}>
        <TouchableOpacity
          style={styles.closeButton}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Close weekly recap"
        >
          <MaterialCommunityIcons name="close" size={20} color="#F8F7FF" />
        </TouchableOpacity>
      </View>

      <View style={styles.stepBody}>
        {item.type === 'intro' && (
          <View style={[styles.centerStack, styles.introStack]}>
            <Animated.Text style={[styles.heroTitle, animatedTitleStyle]}>Weekly Recap</Animated.Text>
            <Animated.Text style={[styles.heroSubtitle, animatedSubtitleStyle]}
            >{recapWeekRange ? `Week of ${recapWeekRange}` : 'Last week'}</Animated.Text>
            <Animated.Text style={[styles.heroTagline, animatedDetailStyle]}>Let's see how you did this week!</Animated.Text>
          </View>
        )}

        {item.type === 'best' && recap?.best_meal && (
          <View style={styles.cardStack}>
            <Animated.Text style={[styles.sectionLabel, animatedTitleStyle]}>BEST MEAL</Animated.Text>
            <Animated.Text style={[styles.sectionTitle, animatedSubtitleStyle]}
            >{recap.best_meal.name}</Animated.Text>
            <Animated.Text style={[styles.sectionBody, animatedDetailFadeStyle]}
            >{recap.best_meal.reason}</Animated.Text>
            {recap.best_meal.image_url ? (
              <Animated.View style={[styles.mealImageWrap, animatedDetailFadeStyle]}
              >
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => onImagePress(recap.best_meal!)}
                  accessibilityRole="button"
                  accessibilityLabel={`View photo for ${recap.best_meal.name}`}
                >
                  <Image source={{ uri: recap.best_meal.image_url }} style={styles.mealImage} />
                </TouchableOpacity>
              </Animated.View>
            ) : null}
          </View>
        )}

        {item.type === 'tough' && recap?.worst_meal && (
          <View style={styles.cardStack}>
            <Animated.Text style={[styles.sectionLabel, animatedTitleStyle]}>TOUGHEST MEAL</Animated.Text>
            <Animated.Text style={[styles.sectionTitle, animatedSubtitleStyle]}
            >{recap.worst_meal.name}</Animated.Text>
            <Animated.Text style={[styles.sectionBody, animatedDetailFadeStyle]}
            >{recap.worst_meal.reason}</Animated.Text>
            {recap.worst_meal.image_url ? (
              <Animated.View style={[styles.mealImageWrap, animatedDetailFadeStyle]}
              >
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => onImagePress(recap.worst_meal!)}
                  accessibilityRole="button"
                  accessibilityLabel={`View photo for ${recap.worst_meal.name}`}
                >
                  <Image source={{ uri: recap.worst_meal.image_url }} style={styles.mealImage} />
                </TouchableOpacity>
              </Animated.View>
            ) : null}
          </View>
        )}

        {item.type === 'rating' && (
          <View style={styles.cardStack}>
            <Animated.Text style={[styles.sectionLabel, animatedTitleStyle]}>WEEKLY RATING</Animated.Text>
            <Animated.Text style={[styles.ratingValue, animatedSubtitleStyle]}
            >{recap?.rating ?? '--'}<Text style={styles.ratingUnit}>/10</Text></Animated.Text>
            <Animated.View style={animatedDetailFadeStyle}>
              {recap?.summary ? (
                <Text style={styles.sectionBody}>{recap.summary}</Text>
              ) : null}
              {recap?.notes?.length ? (
                <View style={styles.notesList}>
                  {recap.notes.map((note, noteIndex) => (
                    <View key={`note-${noteIndex}`} style={styles.noteRow}>
                      <View style={styles.noteDot} />
                      <Text style={styles.noteText}>{note}</Text>
                    </View>
                  ))}
                </View>
              ) : (
                <Text style={styles.sectionBody}>No notes this week. Keep logging to see more insight.</Text>
              )}
            </Animated.View>
          </View>
        )}
      </View>
    </View>
  );
});

export default function WeeklyRecapScreen() {
  const { theme, appColors } = useTheme();
  const { user } = useUser();
  const openUpgrade = useUpgradeNavigation();
  const route = useRoute<WeeklyRecapRouteProp>();
  const navigation = useNavigation<NativeStackNavigationProp<TrendsStackParamList>>();
  const insets = useSafeAreaInsets();
  const isPro = user?.tier === 'pro';
  const [recap, setRecap] = useState<Recap | null>(null);
  const [available, setAvailable] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedMeal, setSelectedMeal] = useState<MealDetail | null>(null);

  const weekStart = route.params?.weekStart;

  const fetchRecap = useCallback(async () => {
    if (!isPro) {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      setError(null);
      const response = await api.getWeeklyRecap(weekStart);
      if (response.success && response.recap) {
        setRecap(response.recap);
        setAvailable(true);
      } else if (response.available === false) {
        setAvailable(false);
        setRecap(null);
      } else {
        setRecap(null);
      }
    } catch (err: any) {
      console.error('Weekly recap fetch error:', err);
      setError(err?.message || 'Unable to load weekly recap.');
    } finally {
      setLoading(false);
    }
  }, [isPro, weekStart]);

  useFocusEffect(
    useCallback(() => {
      fetchRecap();
    }, [fetchRecap])
  );

  useLayoutEffect(() => {
    const parent = navigation.getParent();
    parent?.setOptions({ tabBarStyle: { display: 'none' } });
    return () => parent?.setOptions({ tabBarStyle: undefined });
  }, [navigation]);

  const paletteOrder = useMemo(() => shuffleArray(PALETTES), []);

  const stepTypes = useMemo<RecapStepType[]>(() => {
    const types: RecapStepType[] = ['intro'];
    if (recap?.best_meal?.name) types.push('best');
    if (recap?.worst_meal?.name) types.push('tough');
    types.push('rating');
    types.push('share');
    return types;
  }, [recap]);

  const steps = useMemo<StepData[]>(() => {
    const palettes = paletteOrder.slice(0, stepTypes.length);
    return stepTypes.map((type, index) => ({
      key: `${type}-${index}`,
      type,
      palette: palettes[index % palettes.length]?.colors || PALETTES[0].colors,
      pulsePalette: palettes[index % palettes.length]?.pulse || PALETTES[0].pulse,
    }));
  }, [paletteOrder, stepTypes]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [stepUnlocked, setStepUnlocked] = useState<boolean[]>([]);
  const flatListRef = useRef<FlatList>(null);

  // Reanimated Shared Values
  const modalEnter = useSharedValue(0);
  const gradientShift = useSharedValue(0);
  const gradientProgress = useSharedValue(0);
  const rotationProgress = useSharedValue(0);
  
  // Create shared values for each step's animations
  // We use a Map or array of shared values to avoid hooks in loops issues
  // Since steps length is dynamic but usually small, we can use a fixed hook setup or key-based
  // To keep it simple given the constraints, we'll use a single currentStepProgress
  // and trigger animations imperatively. 
  
  // Actually, better to have a component for each Step item that handles its own entry animation
  // when it becomes active.

  useEffect(() => {
    modalEnter.value = withTiming(1, { duration: 520 });
    
    // Background drift animation
    gradientShift.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 12000, easing: Easing.linear }),
        withTiming(0, { duration: 12000, easing: Easing.linear })
      ),
      -1,
      true
    );

    // Color pulse animation
    gradientProgress.value = withRepeat(
      withTiming(1, { duration: 9000, easing: Easing.inOut(Easing.quad) }),
      -1,
      true
    );

    // Rotation animation
    rotationProgress.value = withRepeat(
      withTiming(1, { duration: 15000, easing: Easing.linear }),
      -1,
      false
    );
  }, []);

  useEffect(() => {
    if (steps.length > 0) {
      // Initialize locked state, but do NOT auto-unlock. 
      // StepItem will call onUnlock when ready.
      setStepUnlocked(Array(steps.length).fill(false));
    }
  }, [steps.length]);

  const unlockStep = useCallback((index: number) => {
    setStepUnlocked(prev => {
      if (prev[index]) return prev;
      const next = [...prev];
      next[index] = true;
      return next;
    });
  }, []);

  const handleUpgrade = async () => {
    const didNavigate = openUpgrade();
    if (didNavigate) return;
    try {
      await showRevenueCatPaywall();
    } catch (error) {
      console.error('RevenueCat paywall error:', error);
    }
  };

  const onViewableItemsChanged = useCallback(({ viewableItems }: { viewableItems: ViewToken[] }) => {
    if (viewableItems.length > 0 && viewableItems[0].index !== null) {
      setActiveIndex(viewableItems[0].index);
    }
  }, []);

  const viewabilityConfig = useMemo(() => ({
    itemVisiblePercentThreshold: 50,
    minimumViewTime: 100,
  }), []);

  const handleContinue = useCallback(() => {
    // If current step isn't unlocked (animation finishing), ignore
    // But usually we disable the button visually.
    
    const nextIndex = activeIndex + 1;
    if (nextIndex < steps.length) {
      flatListRef.current?.scrollToIndex({ index: nextIndex, animated: true });
      // Unlock next step logic is handled by the StepItem component on mount/focus
    } else {
      navigation.goBack();
    }
  }, [activeIndex, steps.length, navigation]);

  const recapWeekRange = useMemo(() => 
    formatDateRange(recap?.week_start || weekStart, recap?.week_end), 
  [recap, weekStart]);

  const modalStyle = useAnimatedStyle(() => ({
    opacity: modalEnter.value,
    transform: [
      {
        translateY: interpolate(modalEnter.value, [0, 1], [SCREEN_HEIGHT, 0]),
      },
    ],
  }));

  const driftStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: interpolate(gradientShift.value, [0, 1], [-24, 24]) },
      { translateY: interpolate(gradientShift.value, [0, 1], [18, -18]) },
    ],
  }));

  const renderItem = useCallback(({ item, index }: { item: StepData; index: number }) => {
    // Use ShareStep for the share screen
    if (item.type === 'share') {
      return (
        <ShareStep
          palette={[...item.palette]}
          recap={recap}
          recapWeekRange={recapWeekRange}
          insetsTop={insets.top}
          insetsBottom={insets.bottom}
          onClose={() => navigation.goBack()}
          onSaveComplete={() => navigation.goBack()}
        />
      );
    }

    return (
      <StepItem
        item={item}
        index={index}
        activeIndex={activeIndex}
        recap={recap}
        recapWeekRange={recapWeekRange}
        onUnlock={unlockStep}
        onImagePress={setSelectedMeal}
        insetsTop={insets.top}
        onClose={() => navigation.goBack()}
        gradientProgress={gradientProgress}
        rotationProgress={rotationProgress}
        driftStyle={driftStyle}
      />
    );
  }, [activeIndex, recap, recapWeekRange, unlockStep, insets.top, insets.bottom, navigation, gradientProgress, rotationProgress, driftStyle]);

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: appColors.background }]} edges={['top', 'left', 'right']}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text variant="bodyLarge" style={[styles.loadingText, { color: theme.colors.onSurfaceVariant }]}>
            Loading weekly recap...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!isPro) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: appColors.background }]} edges={['top', 'left', 'right']}>
        <View style={styles.lockedWrap}>
          <Card variant="hero" style={styles.lockedCard}>
            <MaterialCommunityIcons name="lock" size={36} color={appColors.textMuted} />
            <Text variant="titleLarge" style={[styles.lockedTitle, { color: appColors.cardText }]}>Weekly Recap is Pro</Text>
            <Text variant="bodyMedium" style={[styles.lockedText, { color: appColors.textMuted }]}
            >Upgrade to unlock your AI weekly recap with best meals, trends, and a performance rating.</Text>
            <Button
              mode="contained"
              onPress={handleUpgrade}
              style={styles.lockedButton}
              buttonColor={appColors.surface}
              textColor={appColors.text}
            >
              Upgrade
            </Button>
          </Card>
        </View>
      </SafeAreaView>
    );
  }

  if (!available) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: appColors.background }]} edges={['top', 'left', 'right']}>
        <View style={styles.lockedWrap}>
          <Card variant="hero" style={styles.lockedCard}>
            <MaterialCommunityIcons name="calendar-remove" size={36} color={appColors.textMuted} />
            <Text variant="titleLarge" style={[styles.lockedTitle, { color: appColors.cardText }]}>No Recap Yet</Text>
            <Text variant="bodyMedium" style={[styles.lockedText, { color: appColors.textMuted }]}
            >Log meals this week to unlock your recap next week.</Text>
            <Button
              mode="contained"
              onPress={() => navigation.goBack()}
              style={styles.lockedButton}
              buttonColor={appColors.surface}
              textColor={appColors.text}
            >
              Back
            </Button>
          </Card>
        </View>
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: appColors.background }]} edges={['top', 'left', 'right']}>
        <View style={styles.lockedWrap}>
          <Card variant="primary" style={styles.lockedCard}>
            <MaterialCommunityIcons name="alert-circle" size={32} color={appColors.error} />
            <Text variant="bodyMedium" style={[styles.lockedText, { color: appColors.textMuted }]}>{error}</Text>
            <Button
              mode="contained"
              onPress={() => navigation.goBack()}
              style={styles.lockedButton}
              buttonColor={appColors.surface}
              textColor={appColors.text}
            >
              Back
            </Button>
          </Card>
        </View>
      </SafeAreaView>
    );
  }

  // Share step is always "unlocked" since it has its own UI controls
  const isShareStep = steps[activeIndex]?.type === 'share';
  const canContinue = isShareStep || stepUnlocked[activeIndex];

  return (
    <SafeAreaView style={styles.container} edges={[]}>
      <Animated.View style={[styles.modalStage, modalStyle]}>
        <FlatList
          ref={flatListRef}
          data={steps}
          renderItem={renderItem}
          keyExtractor={(item) => item.key}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          scrollEnabled={canContinue}
          onViewableItemsChanged={onViewableItemsChanged}
          viewabilityConfig={viewabilityConfig}
          initialNumToRender={1}
          maxToRenderPerBatch={2}
          windowSize={3}
        />

        {/* Hide bottom bar on share step - it has its own save button */}
        {steps[activeIndex]?.type !== 'share' && (
          <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 16 }]}>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={handleContinue}
              disabled={!canContinue}
              style={[styles.continueButton, !canContinue && styles.continueButtonDisabled]}
              accessibilityRole="button"
              accessibilityLabel="Continue"
            >
              <Text style={[styles.continueText, !canContinue && styles.continueTextDisabled]}>Continue</Text>
            </TouchableOpacity>
          </View>
        )}
      </Animated.View>

      <Modal visible={!!selectedMeal} transparent animationType="fade" onRequestClose={() => setSelectedMeal(null)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text variant="titleLarge" style={styles.modalTitle} numberOfLines={1}>
                {selectedMeal?.name}
              </Text>
              <TouchableOpacity
                style={styles.modalClose}
                onPress={() => setSelectedMeal(null)}
                accessibilityRole="button"
                accessibilityLabel="Close image"
              >
                <MaterialCommunityIcons name="close" size={20} color="#F8F7FF" />
              </TouchableOpacity>
            </View>
            {selectedMeal?.image_url ? (
              <Image source={{ uri: selectedMeal.image_url }} style={styles.modalImage} resizeMode="contain" />
            ) : null}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0B0A12',
  },
  modalStage: {
    flex: 1,
    backgroundColor: '#0B0A12',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
  },
  lockedWrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  lockedCard: {
    borderRadius: 20,
    padding: 24,
    gap: 12,
    alignItems: 'center',
  },
  lockedTitle: {
    fontWeight: '700',
    textAlign: 'center',
  },
  lockedText: {
    textAlign: 'center',
  },
  lockedButton: {
    borderRadius: 10,
  },
  stepContainer: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT,
    overflow: 'hidden',
    justifyContent: 'flex-start',
  },
  gradientMotion: {
    position: 'absolute',
    width: SCREEN_WIDTH * 1.6,
    height: SCREEN_HEIGHT * 1.6,
    left: -SCREEN_WIDTH * 0.3,
    top: -SCREEN_HEIGHT * 0.3,
  },
  gradientFill: {
    width: '100%',
    height: '100%',
  },
  gradientShade: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.38)',
  },
  stepHeader: {
    paddingHorizontal: 20,
    paddingTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  closeButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  stepBody: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 32,
    paddingBottom: 140,
  },
  centerStack: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  introStack: {
    paddingBottom: 180,
  },
  heroTitle: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 42,
    color: '#F8F7FF',
    textAlign: 'center',
  },
  heroSubtitle: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 19,
    color: 'rgba(248,247,255,0.9)',
    textAlign: 'center',
  },
  heroTagline: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 18,
    color: 'rgba(248,247,255,0.75)',
    textAlign: 'center',
    lineHeight: 24,
    maxWidth: 280,
  },
  cardStack: {
    flex: 1,
    gap: 14,
    paddingTop: 24,
  },
  sectionLabel: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 12,
    letterSpacing: 1.4,
    color: 'rgba(248,247,255,0.8)',
  },
  sectionTitle: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 28,
    color: '#F8F7FF',
  },
  sectionBody: {
    fontFamily: 'Outfit_400Regular',
    fontSize: 17,
    color: 'rgba(248,247,255,0.8)',
    lineHeight: 26,
  },
  mealImageWrap: {
    marginTop: 12,
    borderRadius: 18,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 18,
  },
  mealImage: {
    width: '100%',
    height: 220,
  },
  ratingValue: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 44,
    color: '#F8F7FF',
  },
  ratingUnit: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 18,
    color: 'rgba(248,247,255,0.7)',
  },
  notesList: {
    marginTop: 12,
    gap: 10,
  },
  noteRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  noteDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(248,247,255,0.7)',
    marginTop: 8,
  },
  noteText: {
    flex: 1,
    fontFamily: 'Outfit_400Regular',
    fontSize: 16,
    color: 'rgba(248,247,255,0.78)',
    lineHeight: 24,
  },
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 24,
    paddingTop: 16,
  },
  continueButton: {
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
  },
  continueButtonDisabled: {
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  continueText: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 16,
    color: '#14141C',
  },
  continueTextDisabled: {
    color: 'rgba(248,247,255,0.7)',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalContent: {
    width: '100%',
    maxWidth: 420,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  modalTitle: {
    flex: 1,
    color: '#F8F7FF',
  },
  modalClose: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.18)',
    marginLeft: 12,
  },
  modalImage: {
    width: '100%',
    height: SCREEN_WIDTH - 32,
    borderRadius: 16,
  },
  // Share Step Styles
  shareHeader: {
    paddingHorizontal: 20,
    paddingTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  shareHeaderSpacer: {
    width: 34,
  },
  shareHeaderTitle: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 17,
    color: '#F8F7FF',
  },
  shareCardContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  shareCardWrapper: {
    transform: [{ scale: 0.85 }],
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.4,
    shadowRadius: 24,
    elevation: 20,
  },
  viewShotContainer: {
    borderRadius: 24,
    overflow: 'hidden',
  },
  shareCardGradient: {
    width: SCREEN_WIDTH * 0.82,
    paddingVertical: 28,
    paddingHorizontal: 24,
    borderRadius: 24,
    alignItems: 'center',
  },
  shareCardWeekTitle: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 22,
    color: '#F8F7FF',
    textAlign: 'center',
    marginBottom: 20,
  },
  shareCardSection: {
    width: '100%',
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    alignItems: 'center',
  },
  shareCardSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  shareCardEmoji: {
    fontSize: 18,
  },
  shareCardSectionLabel: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 14,
    color: 'rgba(248,247,255,0.85)',
    letterSpacing: 0.5,
  },
  shareCardImage: {
    width: '100%',
    height: 120,
    borderRadius: 12,
    marginBottom: 10,
  },
  shareCardMealName: {
    fontFamily: 'Outfit_600SemiBold',
    fontSize: 16,
    color: '#F8F7FF',
    textAlign: 'center',
  },
  shareCardRatingSection: {
    width: '100%',
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: 16,
    paddingVertical: 18,
    paddingHorizontal: 20,
    alignItems: 'center',
    marginTop: 4,
  },
  shareCardRatingLabel: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 14,
    color: 'rgba(248,247,255,0.8)',
    marginBottom: 4,
  },
  shareCardRatingValue: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 36,
    color: '#F8F7FF',
  },
  shareCardRatingUnit: {
    fontFamily: 'Outfit_500Medium',
    fontSize: 16,
    color: 'rgba(248,247,255,0.7)',
  },
  shareCardBranding: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 16,
    color: 'rgba(248,247,255,0.6)',
    marginTop: 18,
    letterSpacing: 1,
  },
  shareBottomBar: {
    paddingHorizontal: 24,
    paddingTop: 16,
  },
  saveButton: {
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    gap: 8,
  },
  saveButtonDisabled: {
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  saveButtonIcon: {
    marginRight: 2,
  },
  saveButtonText: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 16,
    color: '#14141C',
  },
  saveButtonTextDisabled: {
    color: 'rgba(248,247,255,0.5)',
  },
});
