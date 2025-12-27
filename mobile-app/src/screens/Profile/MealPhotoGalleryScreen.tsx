import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  Dimensions,
  Modal,
  LayoutAnimation,
  Platform,
  UIManager,
} from 'react-native';
import { Text, ActivityIndicator, IconButton } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { api } from '../../services/api';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

type Meal = {
  id: string;
  logged_at: string;
  image_url?: string;
  food_name: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
};

type DayGroup = {
  date: string;
  label: string;
  meals: Meal[];
};

const DAYS_TO_SHOW = 7;
const NUM_COLUMNS = 3;
const SCREEN_WIDTH = Dimensions.get('window').width;
const GRID_SPACING = 4;
const ENVELOPE_PADDING = 20;
const IMAGE_SIZE = (SCREEN_WIDTH - ENVELOPE_PADDING * 2 - 24 - GRID_SPACING * (NUM_COLUMNS - 1)) / NUM_COLUMNS;

const formatDateLabel = (dateString: string): string => {
  const date = new Date(dateString + 'T00:00:00');
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);

  if (date.getTime() === today.getTime()) return 'Today';
  if (date.getTime() === yesterday.getTime()) return 'Yesterday';

  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });
};

const getLocalDateKey = (dateString: string): string => {
  const date = new Date(dateString);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const customLayoutAnimation = {
  duration: 300,
  create: {
    type: LayoutAnimation.Types.easeInEaseOut,
    property: LayoutAnimation.Properties.opacity,
  },
  update: {
    type: LayoutAnimation.Types.easeInEaseOut,
  },
  delete: {
    type: LayoutAnimation.Types.easeInEaseOut,
    property: LayoutAnimation.Properties.opacity,
  },
};

export default function MealPhotoGalleryScreen() {
  const { theme, isDark } = useTheme();
  const cardGradient = isDark ? ['#263238', '#2C3942'] : ['#ffffff', '#f1f7f8'];
  const envelopeGradient = isDark ? ['#1E2A30', '#263238'] : ['#f8fafc', '#ffffff'];
  const envelopeFlapGradient = isDark ? ['#37474F', '#455A64'] : ['#e8eef2', '#f1f7f8'];
  const [meals, setMeals] = useState<Meal[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedMeal, setSelectedMeal] = useState<Meal | null>(null);
  const [openEnvelope, setOpenEnvelope] = useState<string | null>(null);

  useEffect(() => {
    const fetchMeals = async () => {
      try {
        const end = new Date();
        const start = new Date(end);
        start.setDate(end.getDate() - (DAYS_TO_SHOW - 1));

        const response = await api.getMeals(start.toISOString(), end.toISOString());
        if (response.success && Array.isArray(response.meals)) {
          const mealsWithPhotos = response.meals.filter((m: Meal) => m.image_url);
          setMeals(mealsWithPhotos);
        } else {
          setMeals([]);
        }
      } catch (err) {
        console.error('Failed to fetch meals:', err);
        setMeals([]);
      } finally {
        setLoading(false);
      }
    };
    fetchMeals();
  }, []);

  const groupedMeals = useMemo((): DayGroup[] => {
    const groups: Record<string, Meal[]> = {};

    meals.forEach((meal) => {
      const dateKey = getLocalDateKey(meal.logged_at);
      if (!groups[dateKey]) {
        groups[dateKey] = [];
      }
      groups[dateKey].push(meal);
    });

    return Object.entries(groups)
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([date, dayMeals]) => ({
        date,
        label: formatDateLabel(date),
        meals: dayMeals.sort(
          (a, b) => new Date(b.logged_at).getTime() - new Date(a.logged_at).getTime()
        ),
      }));
  }, [meals]);

  const totalPhotos = meals.length;

  const handleOpenEnvelope = (date: string) => {
    LayoutAnimation.configureNext(customLayoutAnimation);
    setOpenEnvelope(openEnvelope === date ? null : date);
  };

  const handleCloseEnvelope = () => {
    LayoutAnimation.configureNext(customLayoutAnimation);
    setOpenEnvelope(null);
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]} edges={['bottom']}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text variant="bodyLarge" style={[styles.loadingText, { color: theme.colors.onSurfaceVariant }]}>
            Loading your meal photos...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <LinearGradient
          colors={cardGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.headerCard}
        >
          <MaterialCommunityIcons name="image-multiple" size={48} color="#13c8ec" />
          <Text variant="headlineMedium" style={[styles.headerTitle, { color: theme.colors.onSurface }]}>
            Meal Gallery
          </Text>
          <Text variant="bodyMedium" style={[styles.headerSubtitle, { color: theme.colors.onSurfaceVariant }]}>
            {totalPhotos > 0 ? `${totalPhotos} photos from the last ${DAYS_TO_SHOW} days` : 'No photos yet'}
          </Text>
        </LinearGradient>

        {groupedMeals.length > 0 ? (
          groupedMeals.map((group) => {
            const isOpen = openEnvelope === group.date;
            const previewMeals = group.meals.slice(0, 3);

            return (
              <View key={group.date} style={styles.envelopeContainer}>
                {/* Envelope Flap (Top) */}
                {!isOpen && (
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={() => handleOpenEnvelope(group.date)}
                  >
                    <LinearGradient
                      colors={envelopeFlapGradient}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 0, y: 1 }}
                      style={styles.envelopeFlap}
                    >
                      <View style={styles.flapTriangle} />
                    </LinearGradient>

                    {/* Envelope Body (Collapsed) */}
                    <LinearGradient
                      colors={envelopeGradient}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 0, y: 1 }}
                      style={styles.envelopeClosed}
                    >
                      <View style={styles.envelopeClosedContent}>
                        <View style={styles.envelopeInfo}>
                          <MaterialCommunityIcons name="email" size={20} color="#13c8ec" />
                          <Text variant="titleSmall" style={[styles.envelopeLabel, { color: theme.colors.onSurface }]}>
                            {group.label}
                          </Text>
                        </View>
                        <View style={styles.envelopeMeta}>
                          <Text variant="bodySmall" style={[styles.envelopeCount, { color: theme.colors.onSurfaceVariant }]}>
                            {group.meals.length} {group.meals.length === 1 ? 'photo' : 'photos'}
                          </Text>
                          <MaterialCommunityIcons name="chevron-down" size={20} color={theme.colors.onSurfaceVariant} />
                        </View>
                      </View>

                      {/* Preview Thumbnails */}
                      <View style={styles.previewRow}>
                        {previewMeals.map((meal, idx) => (
                          <View key={meal.id} style={styles.previewThumb}>
                            <Image
                              source={{ uri: meal.image_url }}
                              style={styles.previewImage}
                            />
                            {idx === 2 && group.meals.length > 3 && (
                              <View style={styles.previewOverlay}>
                                <Text style={styles.previewMoreText}>+{group.meals.length - 3}</Text>
                              </View>
                            )}
                          </View>
                        ))}
                      </View>
                    </LinearGradient>
                  </TouchableOpacity>
                )}

                {/* Envelope Open State */}
                {isOpen && (
                  <LinearGradient
                    colors={envelopeGradient}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 0, y: 1 }}
                    style={styles.envelopeOpen}
                  >
                    <View style={styles.envelopeOpenHeader}>
                      <View style={styles.envelopeInfo}>
                        <MaterialCommunityIcons name="email-open" size={20} color="#13c8ec" />
                        <Text variant="titleSmall" style={[styles.envelopeLabel, { color: theme.colors.onSurface }]}>
                          {group.label}
                        </Text>
                      </View>
                      <TouchableOpacity
                        onPress={handleCloseEnvelope}
                        style={styles.closeButton}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                      >
                        <MaterialCommunityIcons name="close" size={22} color={theme.colors.onSurfaceVariant} />
                      </TouchableOpacity>
                    </View>

                    <View style={styles.photoGrid}>
                      {group.meals.map((meal) => (
                        <TouchableOpacity
                          key={meal.id}
                          style={styles.photoItem}
                          onPress={() => setSelectedMeal(meal)}
                          activeOpacity={0.8}
                        >
                          <Image source={{ uri: meal.image_url }} style={styles.photoThumbnail} />
                          <View style={styles.photoOverlay}>
                            <Text style={styles.photoCalories}>{meal.calories} cal</Text>
                          </View>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </LinearGradient>
                )}
              </View>
            );
          })
        ) : (
          <LinearGradient
            colors={cardGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.emptyCard}
          >
            <MaterialCommunityIcons name="camera-off" size={64} color="#546E7A" />
            <Text variant="titleMedium" style={[styles.emptyTitle, { color: theme.colors.onSurface }]}>
              No Photos Yet
            </Text>
            <Text variant="bodyMedium" style={[styles.emptyText, { color: theme.colors.onSurfaceVariant }]}>
              Take photos of your meals to see them here!
            </Text>
          </LinearGradient>
        )}
      </ScrollView>

      <Modal visible={!!selectedMeal} transparent animationType="fade" onRequestClose={() => setSelectedMeal(null)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text variant="titleLarge" style={styles.modalTitle} numberOfLines={1}>
                {selectedMeal?.food_name}
              </Text>
              <IconButton icon="close" iconColor="#fff" size={24} onPress={() => setSelectedMeal(null)} />
            </View>
            {selectedMeal?.image_url && (
              <Image source={{ uri: selectedMeal.image_url }} style={styles.modalImage} resizeMode="contain" />
            )}
            <View style={styles.modalMacros}>
              <View style={styles.macroItem}>
                <MaterialCommunityIcons name="fire" size={18} color="#FF6B35" />
                <Text style={styles.macroText}>{selectedMeal?.calories} cal</Text>
              </View>
              <View style={styles.macroItem}>
                <MaterialCommunityIcons name="food-drumstick" size={18} color="#13c8ec" />
                <Text style={styles.macroText}>{selectedMeal?.protein_g}g protein</Text>
              </View>
              <View style={styles.macroItem}>
                <MaterialCommunityIcons name="bread-slice" size={18} color="#FFC107" />
                <Text style={styles.macroText}>{selectedMeal?.carbs_g}g carbs</Text>
              </View>
              <View style={styles.macroItem}>
                <MaterialCommunityIcons name="water" size={18} color="#FF9800" />
                <Text style={styles.macroText}>{selectedMeal?.fat_g}g fat</Text>
              </View>
            </View>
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
    padding: ENVELOPE_PADDING,
    paddingBottom: 32,
    gap: 16,
  },
  headerCard: {
    padding: 28,
    borderRadius: 20,
    alignItems: 'center',
  },
  headerTitle: {
    fontWeight: 'bold',
    marginTop: 12,
    marginBottom: 4,
  },
  headerSubtitle: {},

  // Envelope Styles
  envelopeContainer: {
    marginBottom: 4,
  },
  envelopeFlap: {
    height: 24,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    overflow: 'hidden',
    position: 'relative',
  },
  flapTriangle: {
    position: 'absolute',
    bottom: 0,
    left: '50%',
    marginLeft: -12,
    width: 0,
    height: 0,
    borderLeftWidth: 12,
    borderRightWidth: 12,
    borderBottomWidth: 10,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: 'rgba(0,0,0,0.08)',
  },
  envelopeClosed: {
    padding: 16,
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
    gap: 12,
  },
  envelopeClosedContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  envelopeInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  envelopeLabel: {
    fontWeight: '600',
  },
  envelopeMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  envelopeCount: {},
  previewRow: {
    flexDirection: 'row',
    gap: 8,
  },
  previewThumb: {
    width: 56,
    height: 56,
    borderRadius: 10,
    overflow: 'hidden',
    position: 'relative',
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  previewOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  previewMoreText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },

  // Open Envelope
  envelopeOpen: {
    padding: 16,
    borderRadius: 16,
    gap: 16,
  },
  envelopeOpenHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  closeButton: {
    padding: 4,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.08)',
  },
  photoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: GRID_SPACING,
  },
  photoItem: {
    width: IMAGE_SIZE,
    height: IMAGE_SIZE,
    borderRadius: 12,
    overflow: 'hidden',
  },
  photoThumbnail: {
    width: '100%',
    height: '100%',
  },
  photoOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingVertical: 4,
    paddingHorizontal: 6,
  },
  photoCalories: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '600',
  },

  // Empty State
  emptyCard: {
    padding: 48,
    borderRadius: 20,
    alignItems: 'center',
  },
  emptyTitle: {
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyText: {
    textAlign: 'center',
  },

  // Modal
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
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    paddingHorizontal: 16,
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
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 16,
    marginTop: 20,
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
});
