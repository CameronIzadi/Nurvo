import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { View, StyleSheet, ScrollView, Image, TouchableOpacity, Modal, Dimensions, Animated as RNAnimated } from 'react-native';
import { Text, ActivityIndicator, Button } from 'react-native-paper';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useRoute, useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Animated, {
  useSharedValue,
  useAnimatedProps,
  withRepeat,
  withTiming,
  interpolateColor,
  Easing,
  SharedValue,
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

const UNLOCK_DELAY_MS = 700;

const PALETTES = [
  {
    name: 'analyze',
    colors: ['#4B19F2', '#2B0D9D', '#240A86'] as string[],
    pulse: ['#6A34FF', '#3A1BB8', '#180A70'] as string[],
  },
  {
    name: 'mealModal',
    colors: ['#2A0C4E', '#5A23B2', '#6D28D9'] as string[],
    pulse: ['#3A1264', '#7A36D1', '#8B4CFF'] as string[],
  },
  {
    name: 'pic4',
    colors: ['#0f2027', '#203a43', '#2c5364'] as string[],
    pulse: ['#1a2f37', '#2b4e5a', '#3b6e84'] as string[],
  },
  {
    name: 'pic5',
    colors: ['#1f4037', '#99f2c8'] as string[],
    pulse: ['#2a5b4c', '#b9f9db'] as string[],
  },
  {
    name: 'darkOcean',
    colors: ['#373b44', '#4286f4'] as string[],
    pulse: ['#2f343d', '#5a97ff'] as string[],
  },
  {
    name: 'eveningSunshine',
    colors: ['#b92b27', '#1565c0'] as string[],
    pulse: ['#c63a36', '#2a74d6'] as string[],
  },
  {
    name: 'neuromancer',
    colors: ['#f953c6', '#b91d73'] as string[],
    pulse: ['#ff6cd1', '#cf2b88'] as string[],
  },
  {
    name: 'azurLane',
    colors: ['#7F7FD5', '#86A8E7', '#91EAE4'] as string[],
    pulse: ['#6d6fd1', '#7e9fe3', '#7fe6df'] as string[],
  },
  {
    name: 'witchingHour',
    colors: ['#c31432', '#240b36'] as string[],
    pulse: ['#d4253f', '#341248'] as string[],
  },
  {
    name: 'ultraViolet',
    colors: ['#654ea3', '#eaafc8'] as string[],
    pulse: ['#745bb2', '#f0bdd2'] as string[],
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

const RecapGradientAnimated = ({
  colors,
  pulseColors,
  progress,
}: {
  colors: string[];
  pulseColors: string[];
  progress: SharedValue<number>;
}) => {
  const normalized = normalizeGradient(colors, pulseColors);
  const animatedProps = useAnimatedProps(() => ({
    colors: normalized.base.map((color, index) =>
      interpolateColor(progress.value, [0, 1], [color, normalized.pulse[index]], 'HSV')
    ),
  }));

  return (
    <AnimatedLinearGradient
      animatedProps={animatedProps}
      start={{ x: 0.1, y: 0.1 }}
      end={{ x: 0.9, y: 0.9 }}
      style={styles.gradientFill}
    />
  );
};

const RecapGradientStatic = ({ colors }: { colors: string[] }) => (
  <LinearGradient
    colors={colors}
    start={{ x: 0.1, y: 0.1 }}
    end={{ x: 0.9, y: 0.9 }}
    style={styles.gradientFill}
  />
);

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

type RecapStepType = 'intro' | 'best' | 'tough' | 'rating';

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

  const [isModalReady, setIsModalReady] = useState(false);

  useLayoutEffect(() => {
    const parent = navigation.getParent();
    parent?.setOptions({ tabBarStyle: { display: 'none' } });
    setIsModalReady(true);
    return () => parent?.setOptions({ tabBarStyle: undefined });
  }, [navigation]);

  const paletteOrder = useMemo(() => shuffleArray(PALETTES), []);

  const stepTypes = useMemo<RecapStepType[]>(() => {
    const types: RecapStepType[] = ['intro'];
    if (recap?.best_meal?.name) types.push('best');
    if (recap?.worst_meal?.name) types.push('tough');
    types.push('rating');
    return types;
  }, [recap]);

  const stepSignature = useMemo(() => stepTypes.join('|'), [stepTypes]);

  const steps = useMemo(() => {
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
  const scrollRef = useRef<ScrollView>(null);

  const modalEnter = useRef(new RNAnimated.Value(0)).current;
  const gradientShift = useRef(new RNAnimated.Value(0)).current;
  const gradientProgress = useSharedValue(0);
  const textOpacities = useRef(
    Array.from({ length: 4 }, () => [new RNAnimated.Value(0), new RNAnimated.Value(0), new RNAnimated.Value(0)])
  ).current;
  const textScales = useRef(Array.from({ length: 4 }, () => new RNAnimated.Value(0.88))).current;

  useEffect(() => {
    if (!isModalReady) return;
    modalEnter.setValue(0);
    const frame = requestAnimationFrame(() => {
      RNAnimated.timing(modalEnter, {
        toValue: 1,
        duration: 520,
        useNativeDriver: true,
      }).start();
    });
    return () => cancelAnimationFrame(frame);
  }, [isModalReady, modalEnter]);

  useEffect(() => {
    RNAnimated.loop(
      RNAnimated.sequence([
        RNAnimated.timing(gradientShift, {
          toValue: 1,
          duration: 12000,
          useNativeDriver: true,
        }),
        RNAnimated.timing(gradientShift, {
          toValue: 0,
          duration: 12000,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, [gradientShift]);

  useEffect(() => {
    gradientProgress.value = withRepeat(
      withTiming(1, { duration: 9000, easing: Easing.inOut(Easing.quad) }),
      -1,
      true
    );
  }, [gradientProgress]);

  useEffect(() => {
    if (!stepSignature) return;
    setActiveIndex(0);
    setStepUnlocked(Array(stepTypes.length).fill(false));
    scrollRef.current?.scrollTo({ x: 0, animated: false });
    textOpacities.forEach((group) => group.forEach((value) => value.setValue(0)));
    textScales.forEach((value) => value.setValue(0.88));
  }, [stepSignature, stepTypes.length, textOpacities, textScales]);

  const runStepAnimation = useCallback(
    (index: number) => {
      const group = textOpacities[index];
      if (!group) return;
      const isIntro = stepTypes[index] === 'intro';
      group.forEach((value) => value.setValue(0));
      const initialDelay = isIntro ? 1400 : 900;
      const midDelay = isIntro ? 220 : 120;
      const detailDelay = isIntro ? 520 : 200;

      RNAnimated.sequence([
        RNAnimated.delay(initialDelay),
        RNAnimated.timing(group[0], {
          toValue: 1,
          duration: 700,
          useNativeDriver: true,
        }),
        RNAnimated.delay(midDelay),
        RNAnimated.timing(group[1], {
          toValue: 1,
          duration: 650,
          useNativeDriver: true,
        }),
        RNAnimated.delay(detailDelay),
        RNAnimated.parallel([
          RNAnimated.timing(group[2], {
            toValue: 1,
            duration: 650,
            useNativeDriver: true,
          }),
          isIntro
            ? RNAnimated.spring(textScales[index], {
                toValue: 1,
                useNativeDriver: true,
                friction: 5,
                tension: 120,
              })
            : RNAnimated.timing(textScales[index], {
                toValue: 1,
                duration: 1,
                useNativeDriver: true,
              }),
        ]),
        RNAnimated.delay(UNLOCK_DELAY_MS),
      ]).start(({ finished }) => {
        if (!finished) return;
        setStepUnlocked((prev) => {
          if (!prev[index]) {
            const next = [...prev];
            next[index] = true;
            return next;
          }
          return prev;
        });
      });
    },
    [textOpacities]
  );

  useEffect(() => {
    if (!steps.length || !stepUnlocked.length) return;
    if (activeIndex >= steps.length) return;
    if (stepUnlocked[activeIndex]) {
      const group = textOpacities[activeIndex];
      if (group) {
        group.forEach((value) => value.setValue(1));
      }
      const scaleValue = textScales[activeIndex];
      if (scaleValue) {
        scaleValue.setValue(1);
      }
      return;
    }
    runStepAnimation(activeIndex);
  }, [activeIndex, runStepAnimation, stepUnlocked, steps.length, textOpacities, textScales]);

  const handleUpgrade = async () => {
    const didNavigate = openUpgrade();
    if (didNavigate) return;
    try {
      await showRevenueCatPaywall();
    } catch (error) {
      console.error('RevenueCat paywall error:', error);
    }
  };

  const handleScrollEnd = (event: any) => {
    const index = Math.round(event.nativeEvent.contentOffset.x / SCREEN_WIDTH);
    setActiveIndex(index);
  };

  const handleContinue = () => {
    if (!stepUnlocked[activeIndex]) return;
    const nextIndex = activeIndex + 1;
    if (nextIndex < steps.length) {
      scrollRef.current?.scrollTo({ x: nextIndex * SCREEN_WIDTH, animated: true });
      setActiveIndex(nextIndex);
    } else {
      navigation.goBack();
    }
  };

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

  const recapWeekRange = formatDateRange(recap?.week_start || weekStart, recap?.week_end);
  const bestMeal = recap?.best_meal;
  const toughestMeal = recap?.worst_meal;
  const canContinue = stepUnlocked[activeIndex] === true;

  const modalStyle = {
    opacity: modalEnter,
    transform: [
      {
        translateY: modalEnter.interpolate({
          inputRange: [0, 1],
          outputRange: [SCREEN_HEIGHT, 0],
        }),
      },
    ],
  };

  const driftX = gradientShift.interpolate({ inputRange: [0, 1], outputRange: [-24, 24] });
  const driftY = gradientShift.interpolate({ inputRange: [0, 1], outputRange: [18, -18] });

  return (
    <SafeAreaView style={styles.container} edges={[]}>
      <RNAnimated.View style={[styles.modalStage, modalStyle]}>
        <ScrollView
          ref={scrollRef}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          scrollEnabled={canContinue}
          onMomentumScrollEnd={handleScrollEnd}
        >
          {steps.map((step, index) => {
            const [titleOpacity, subtitleOpacity, detailOpacity] = textOpacities[index] || [];
            const detailScale = textScales[index] || new RNAnimated.Value(1);
            const isActive = index === activeIndex;
            return (
              <View key={step.key} style={styles.stepContainer}>
                <RNAnimated.View
                  style={[
                    styles.gradientMotion,
                    isActive ? { transform: [{ translateX: driftX }, { translateY: driftY }] } : null,
                  ]}
                >
                  {isActive ? (
                    <RecapGradientAnimated
                      colors={step.palette}
                      pulseColors={step.pulsePalette}
                      progress={gradientProgress}
                    />
                  ) : (
                    <RecapGradientStatic colors={step.palette} />
                  )}
                </RNAnimated.View>
                <View style={styles.gradientShade} />

                <View style={[styles.stepHeader, { paddingTop: 12 + insets.top }]}>
                  <TouchableOpacity
                    style={styles.closeButton}
                    onPress={() => navigation.goBack()}
                    accessibilityRole="button"
                    accessibilityLabel="Close weekly recap"
                  >
                    <MaterialCommunityIcons name="close" size={20} color="#F8F7FF" />
                  </TouchableOpacity>
                </View>

                <View style={styles.stepBody}>
                  {step.type === 'intro' && (
                    <View style={[styles.centerStack, styles.introStack]}>
                      <RNAnimated.Text style={[styles.heroTitle, { opacity: titleOpacity }]}>Weekly Recap</RNAnimated.Text>
                      <RNAnimated.Text style={[styles.heroSubtitle, { opacity: subtitleOpacity }]}
                      >{recapWeekRange ? `Week of ${recapWeekRange}` : 'Last week'}</RNAnimated.Text>
                      <RNAnimated.Text
                        style={[
                          styles.heroTagline,
                          { opacity: detailOpacity, transform: [{ scale: detailScale }] },
                        ]}
                      >Let's see how you did this week!</RNAnimated.Text>
                    </View>
                  )}

                  {step.type === 'best' && bestMeal && (
                    <View style={styles.cardStack}>
                      <RNAnimated.Text style={[styles.sectionLabel, { opacity: titleOpacity }]}>BEST MEAL</RNAnimated.Text>
                      <RNAnimated.Text style={[styles.sectionTitle, { opacity: subtitleOpacity }]}
                      >{bestMeal.name}</RNAnimated.Text>
                      <RNAnimated.Text style={[styles.sectionBody, { opacity: detailOpacity }]}
                      >{bestMeal.reason}</RNAnimated.Text>
                      {bestMeal.image_url ? (
                        <RNAnimated.View style={[styles.mealImageWrap, { opacity: detailOpacity }]}
                        >
                          <TouchableOpacity
                            activeOpacity={0.85}
                            onPress={() => setSelectedMeal(bestMeal)}
                            accessibilityRole="button"
                            accessibilityLabel={`View photo for ${bestMeal.name}`}
                          >
                            <Image source={{ uri: bestMeal.image_url }} style={styles.mealImage} />
                          </TouchableOpacity>
                        </RNAnimated.View>
                      ) : null}
                    </View>
                  )}

                  {step.type === 'tough' && toughestMeal && (
                    <View style={styles.cardStack}>
                      <RNAnimated.Text style={[styles.sectionLabel, { opacity: titleOpacity }]}>TOUGHEST MEAL</RNAnimated.Text>
                      <RNAnimated.Text style={[styles.sectionTitle, { opacity: subtitleOpacity }]}
                      >{toughestMeal.name}</RNAnimated.Text>
                      <RNAnimated.Text style={[styles.sectionBody, { opacity: detailOpacity }]}
                      >{toughestMeal.reason}</RNAnimated.Text>
                      {toughestMeal.image_url ? (
                        <RNAnimated.View style={[styles.mealImageWrap, { opacity: detailOpacity }]}
                        >
                          <TouchableOpacity
                            activeOpacity={0.85}
                            onPress={() => setSelectedMeal(toughestMeal)}
                            accessibilityRole="button"
                            accessibilityLabel={`View photo for ${toughestMeal.name}`}
                          >
                            <Image source={{ uri: toughestMeal.image_url }} style={styles.mealImage} />
                          </TouchableOpacity>
                        </RNAnimated.View>
                      ) : null}
                    </View>
                  )}

                  {step.type === 'rating' && (
                    <View style={styles.cardStack}>
                      <RNAnimated.Text style={[styles.sectionLabel, { opacity: titleOpacity }]}>WEEKLY RATING</RNAnimated.Text>
                      <RNAnimated.Text style={[styles.ratingValue, { opacity: subtitleOpacity }]}
                      >{recap?.rating ?? '--'}<Text style={styles.ratingUnit}>/10</Text></RNAnimated.Text>
                      <RNAnimated.View style={{ opacity: detailOpacity }}>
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
                      </RNAnimated.View>
                    </View>
                  )}
                </View>
              </View>
            );
          })}
        </ScrollView>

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
      </RNAnimated.View>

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
});
