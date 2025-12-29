import React, { useCallback, useState } from 'react';
import { View, StyleSheet, ScrollView, Image, TouchableOpacity, Modal, Dimensions } from 'react-native';
import { Text, ActivityIndicator, Button, IconButton } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRoute } from '@react-navigation/native';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useUser } from '../../context/UserContext';
import { api } from '../../services/api';
import { showRevenueCatPaywall } from '../../services/revenuecat';
import { TrendsStackParamList } from '../../navigation/TrendsNavigator';
import { RouteProp } from '@react-navigation/native';
import { useUpgradeNavigation } from '../../navigation/useUpgradeNavigation';

const SCREEN_WIDTH = Dimensions.get('window').width;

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

const formatDateRange = (startKey?: string, endKey?: string) => {
  if (!startKey || !endKey) return '';
  const startDate = new Date(`${startKey}T00:00:00`);
  const endDate = new Date(`${endKey}T00:00:00`);
  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) return '';
  const formatDate = (d: Date) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  return `${formatDate(startDate)}-${formatDate(endDate).split(' ')[1]}`;
};

type WeeklyRecapRouteProp = RouteProp<TrendsStackParamList, 'WeeklyRecap'>;

export default function WeeklyRecapScreen() {
  const { theme, appColors } = useTheme();
  const { user } = useUser();
  const openUpgrade = useUpgradeNavigation();
  const route = useRoute<WeeklyRecapRouteProp>();
  const tabBarHeight = useBottomTabBarHeight();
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

  const handleUpgrade = async () => {
    const didNavigate = openUpgrade();
    if (didNavigate) return;
    try {
      await showRevenueCatPaywall();
    } catch (error) {
      console.error('RevenueCat paywall error:', error);
    }
  };

  const cardGradient = appColors.cardGradient;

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
        <ScrollView contentContainerStyle={[styles.scrollContent, { paddingBottom: tabBarHeight }]}>
          <LinearGradient
            colors={cardGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.lockedCard}
          >
            <MaterialCommunityIcons name="lock" size={36} color={appColors.textMuted} />
            <Text variant="titleLarge" style={[styles.lockedTitle, { color: appColors.cardText }]}>
              Weekly Recap is Pro
            </Text>
            <Text variant="bodyMedium" style={[styles.lockedText, { color: appColors.textMuted }]}>
              Upgrade to unlock your AI weekly recap with best meals, trends, and a performance rating.
            </Text>
            <Button
              mode="contained"
              onPress={handleUpgrade}
              style={styles.lockedButton}
              buttonColor={appColors.surface}
              textColor={appColors.text}
            >
              Upgrade
            </Button>
          </LinearGradient>
        </ScrollView>
      </SafeAreaView>
    );
  }

  const recapWeekRange = formatDateRange(recap?.week_start || weekStart, recap?.week_end);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: appColors.background }]} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={[styles.scrollContent, { paddingBottom: tabBarHeight }]}>
        <LinearGradient
          colors={cardGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.headerCard}
        >
          <MaterialCommunityIcons name="star-outline" size={44} color="#13c8ec" />
          <Text variant="headlineSmall" style={[styles.headerTitle, { color: appColors.cardText }]}>
            Weekly Recap
          </Text>
          <Text variant="bodySmall" style={[styles.headerSubtitle, { color: appColors.textSoft }]}>
            {recapWeekRange ? `Week of ${recapWeekRange}` : 'Last week'}
          </Text>
        </LinearGradient>

        {error ? (
          <LinearGradient
            colors={cardGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.errorCard}
          >
            <MaterialCommunityIcons name="alert-circle" size={28} color="#FF6B6B" />
            <Text variant="bodyMedium" style={[styles.errorText, { color: appColors.textMuted }]}>
              {error}
            </Text>
          </LinearGradient>
        ) : !available ? (
          <LinearGradient
            colors={cardGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.emptyCard}
          >
            <MaterialCommunityIcons name="calendar-remove" size={40} color="#546E7A" />
            <Text variant="titleMedium" style={[styles.emptyTitle, { color: appColors.cardText }]}>
              No Recap Yet
            </Text>
            <Text variant="bodyMedium" style={[styles.emptyText, { color: appColors.textSoft }]}>
              Log meals this week to unlock your recap next week.
            </Text>
          </LinearGradient>
        ) : (
          <>
            <LinearGradient
              colors={cardGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.ratingCard}
            >
              <Text variant="labelSmall" style={[styles.ratingLabel, { color: appColors.textSoft }]}>
                WEEKLY RATING
              </Text>
              <Text variant="displaySmall" style={[styles.ratingValue, { color: appColors.cardText }]}>
                {recap?.rating ?? '--'}
                <Text variant="titleLarge" style={[styles.ratingUnit, { color: appColors.textMuted }]}>/10</Text>
              </Text>
              {recap?.summary ? (
                <Text variant="bodyMedium" style={[styles.ratingSummary, { color: appColors.textMuted }]}>
                  {recap.summary}
                </Text>
              ) : null}
            </LinearGradient>

            <TouchableOpacity
              activeOpacity={recap?.best_meal?.image_url ? 0.8 : 1}
              onPress={() => recap?.best_meal?.image_url && setSelectedMeal(recap.best_meal)}
            >
              <LinearGradient
                colors={cardGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.mealCard}
              >
                <View style={styles.mealHeader}>
                  <MaterialCommunityIcons name="star" size={18} color="#FFC107" />
                  <Text variant="titleMedium" style={[styles.mealTitle, { color: appColors.cardText }]}>
                    Best Meal
                  </Text>
                  {recap?.best_meal?.image_url && (
                    <MaterialCommunityIcons
                      name="image"
                      size={16}
                      color={appColors.textSoft}
                      style={{ marginLeft: 'auto' }}
                    />
                  )}
                </View>
                {recap?.best_meal?.image_url && (
                  <Image source={{ uri: recap.best_meal.image_url }} style={styles.mealThumbnail} />
                )}
                <Text variant="titleSmall" style={[styles.mealName, { color: appColors.cardText }]}>
                  {recap?.best_meal?.name || 'Not enough data'}
                </Text>
                {recap?.best_meal?.reason ? (
                  <Text variant="bodySmall" style={[styles.mealReason, { color: appColors.textSoft }]}>
                    {recap.best_meal.reason}
                  </Text>
                ) : null}
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={recap?.worst_meal?.image_url ? 0.8 : 1}
              onPress={() => recap?.worst_meal?.image_url && setSelectedMeal(recap.worst_meal)}
            >
              <LinearGradient
                colors={cardGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.mealCard}
              >
                <View style={styles.mealHeader}>
                  <MaterialCommunityIcons name="alert-circle" size={18} color="#FF6B6B" />
                  <Text variant="titleMedium" style={[styles.mealTitle, { color: appColors.cardText }]}>
                    Toughest Meal
                  </Text>
                  {recap?.worst_meal?.image_url && (
                    <MaterialCommunityIcons
                      name="image"
                      size={16}
                      color={appColors.textSoft}
                      style={{ marginLeft: 'auto' }}
                    />
                  )}
                </View>
                {recap?.worst_meal?.image_url && (
                  <Image source={{ uri: recap.worst_meal.image_url }} style={styles.mealThumbnail} />
                )}
                <Text variant="titleSmall" style={[styles.mealName, { color: appColors.cardText }]}>
                  {recap?.worst_meal?.name || 'Not enough data'}
                </Text>
                {recap?.worst_meal?.reason ? (
                  <Text variant="bodySmall" style={[styles.mealReason, { color: appColors.textSoft }]}>
                    {recap.worst_meal.reason}
                  </Text>
                ) : null}
              </LinearGradient>
            </TouchableOpacity>

            {recap?.notes?.length ? (
              <LinearGradient
                colors={['#1E3A5F', '#2A4A6F']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.notesCard}
              >
                <View style={styles.notesHeader}>
                  <MaterialCommunityIcons name="clipboard-text-outline" size={18} color="#64B5F6" />
                  <Text variant="labelMedium" style={[styles.notesBadge, { color: theme.colors.primary }]}>
                    NOTES
                  </Text>
                </View>
                {recap.notes.map((note, index) => (
                  <Text key={`${note}-${index}`} variant="bodySmall" style={[styles.noteText, { color: appColors.cardText }]}>
                    • {note}
                  </Text>
                ))}
              </LinearGradient>
            ) : null}
          </>
        )}
      </ScrollView>

      <Modal visible={!!selectedMeal} transparent animationType="fade" onRequestClose={() => setSelectedMeal(null)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text variant="titleLarge" style={styles.modalTitle} numberOfLines={1}>
                {selectedMeal?.name}
              </Text>
              <IconButton icon="close" iconColor="#fff" size={24} onPress={() => setSelectedMeal(null)} />
            </View>
            {selectedMeal?.image_url && (
              <Image source={{ uri: selectedMeal.image_url }} style={styles.modalImage} resizeMode="contain" />
            )}
            <View style={styles.modalMacros}>
              {selectedMeal?.calories ? (
                <View style={styles.macroItem}>
                  <MaterialCommunityIcons name="fire" size={18} color="#FF6B35" />
                  <Text style={styles.macroText}>{selectedMeal.calories} cal</Text>
                </View>
              ) : null}
              {selectedMeal?.protein_g ? (
                <View style={styles.macroItem}>
                  <MaterialCommunityIcons name="food-drumstick" size={18} color="#13c8ec" />
                  <Text style={styles.macroText}>{selectedMeal.protein_g}g protein</Text>
                </View>
              ) : null}
              {selectedMeal?.carbs_g ? (
                <View style={styles.macroItem}>
                  <MaterialCommunityIcons name="bread-slice" size={18} color="#FFC107" />
                  <Text style={styles.macroText}>{selectedMeal.carbs_g}g carbs</Text>
                </View>
              ) : null}
              {selectedMeal?.fat_g ? (
                <View style={styles.macroItem}>
                  <MaterialCommunityIcons name="water" size={18} color="#FF9800" />
                  <Text style={styles.macroText}>{selectedMeal.fat_g}g fat</Text>
                </View>
              ) : null}
            </View>
            {selectedMeal?.reason ? (
              <Text style={styles.modalReason}>{selectedMeal.reason}</Text>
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
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
  },
  scrollContent: {
    padding: 20,
    gap: 20,
  },
  headerCard: {
    padding: 28,
    borderRadius: 20,
    gap: 6,
  },
  headerTitle: {
    color: '#E8EEF2',
    fontWeight: '700',
  },
  headerSubtitle: {
    color: '#90A4AE',
  },
  errorCard: {
    borderRadius: 18,
    padding: 20,
    gap: 12,
    alignItems: 'center',
  },
  errorText: {
    color: '#B0BEC5',
    textAlign: 'center',
  },
  emptyCard: {
    borderRadius: 18,
    padding: 24,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: {
    color: '#E8EEF2',
    fontWeight: '700',
  },
  emptyText: {
    color: '#90A4AE',
    textAlign: 'center',
  },
  ratingCard: {
    borderRadius: 20,
    padding: 20,
    gap: 10,
  },
  ratingLabel: {
    color: '#90A4AE',
    letterSpacing: 1,
  },
  ratingValue: {
    color: '#E8EEF2',
    fontWeight: '700',
  },
  ratingUnit: {
    color: '#B0BEC5',
  },
  ratingSummary: {
    color: '#B0BEC5',
    lineHeight: 20,
  },
  mealCard: {
    borderRadius: 20,
    padding: 20,
    gap: 8,
  },
  mealHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  mealTitle: {
    color: '#E8EEF2',
    fontWeight: '700',
  },
  mealThumbnail: {
    width: '100%',
    height: 140,
    borderRadius: 12,
    marginVertical: 8,
  },
  mealName: {
    color: '#E8EEF2',
    fontWeight: '600',
  },
  mealReason: {
    color: '#90A4AE',
    lineHeight: 18,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '100%',
    maxWidth: 400,
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: 12,
  },
  modalTitle: {
    color: '#fff',
    fontWeight: '600',
    flex: 1,
  },
  modalImage: {
    width: SCREEN_WIDTH - 32,
    height: SCREEN_WIDTH - 32,
    borderRadius: 16,
  },
  modalMacros: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 24,
    marginTop: 16,
  },
  macroItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  macroText: {
    color: '#fff',
    fontSize: 14,
  },
  modalReason: {
    color: '#B0BEC5',
    textAlign: 'center',
    marginTop: 12,
    lineHeight: 20,
  },
  notesCard: {
    borderRadius: 20,
    padding: 20,
    gap: 8,
  },
  notesHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  notesBadge: {
    color: '#64B5F6',
    fontWeight: '700',
  },
  noteText: {
    color: '#E8EEF2',
  },
  lockedCard: {
    borderRadius: 20,
    padding: 24,
    gap: 12,
    alignItems: 'center',
  },
  lockedTitle: {
    color: '#E8EEF2',
    fontWeight: '700',
  },
  lockedText: {
    color: '#90A4AE',
    textAlign: 'center',
  },
  lockedButton: {
    borderRadius: 8,
  },
});
