import React, { useCallback, useState, useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Dimensions,
  Pressable,
  Animated as RNAnimated,
  Alert,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  TouchableWithoutFeedback,
  Keyboard,
} from 'react-native';
import { Text, ActivityIndicator, Button } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { BarChart } from 'react-native-gifted-charts';
import { useTheme } from '../../context/ThemeContext';
import { useUser } from '../../context/UserContext';
import { api } from '../../services/api';
import { getContactPhoneHashes, hashPhoneNumber } from '../../utils/contacts';
import FriendsRankingCard from '../../components/FriendsRankingCard';
import type {
  LeaderboardMode,
  LeaderboardPeriod,
  LeaderboardData,
  ChartDataPoint,
} from '../../types/leaderboard';

const SCREEN_WIDTH = Dimensions.get('window').width;
const AnimatedPressable = RNAnimated.createAnimatedComponent(Pressable);

const WEIGHT_PERIODS: { key: LeaderboardPeriod; label: string }[] = [
  { key: 'M', label: 'M' },
  { key: '6M', label: '6M' },
  { key: 'Y', label: 'Y' },
  { key: 'All', label: 'All' },
];

const STREAK_PERIODS: { key: LeaderboardPeriod; label: string }[] = [
  { key: 'W', label: 'W' },
  { key: 'M', label: 'M' },
  { key: '6M', label: '6M' },
  { key: 'Y', label: 'Y' },
];

type PressableScaleProps = {
  onPress: () => void;
  children: React.ReactNode;
  style?: any;
  disabled?: boolean;
};

const PressableScale = ({ onPress, children, style, disabled }: PressableScaleProps) => {
  const scale = useRef(new RNAnimated.Value(1)).current;

  const handlePressIn = () => {
    if (disabled) return;
    RNAnimated.spring(scale, {
      toValue: 0.96,
      speed: 40,
      bounciness: 0,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    if (disabled) return;
    RNAnimated.spring(scale, {
      toValue: 1,
      speed: 30,
      bounciness: 6,
      useNativeDriver: true,
    }).start();
  };

  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={disabled}
      style={[style, { transform: [{ scale }] }]}
    >
      {children}
    </AnimatedPressable>
  );
};

export default function LeaderboardScreen() {
  const { appColors, isDark } = useTheme();
  const { user } = useUser();
  const navigation = useNavigation();

  const [mode, setMode] = useState<LeaderboardMode>('weight');
  const [period, setPeriod] = useState<LeaderboardPeriod>('M');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<LeaderboardData | null>(null);
  const [contactsSynced, setContactsSynced] = useState<boolean | null>(null);
  const [syncingContacts, setSyncingContacts] = useState(false);
  const [showPhoneModal, setShowPhoneModal] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [pendingContactHashes, setPendingContactHashes] = useState<string[] | null>(null);

  // Warm tan/brown accent from pic6
  const accentColor = '#C4A484';
  const accentColorDark = '#A08060';

  const periods = mode === 'weight' ? WEIGHT_PERIODS : STREAK_PERIODS;

  // Get valid period for current mode (used to prevent invalid API calls)
  const getValidPeriod = (currentMode: LeaderboardMode, currentPeriod: LeaderboardPeriod): LeaderboardPeriod => {
    if (currentMode === 'weight' && !['M', '6M', 'Y', 'All'].includes(currentPeriod)) {
      return 'M';
    } else if (currentMode === 'streak' && !['W', 'M', '6M', 'Y'].includes(currentPeriod)) {
      return 'M';
    }
    return currentPeriod;
  };

  const fetchLeaderboard = useCallback(async () => {
    // Ensure we're using a valid period for the current mode
    const validPeriod = getValidPeriod(mode, period);
    if (validPeriod !== period) {
      setPeriod(validPeriod);
      return; // Will re-fetch with corrected period
    }
    try {
      setLoading(true);
      setError(null);
      const response = await api.getLeaderboard(mode, period);
      if (response.success) {
        setData(response as LeaderboardData);
      } else {
        setError(response.error || 'Failed to load leaderboard');
      }
    } catch (err: any) {
      console.error('Leaderboard fetch error:', err);
      setError(err?.message || 'Unable to load leaderboard');
    } finally {
      setLoading(false);
    }
  }, [mode, period]);

  const checkContactsStatus = useCallback(async () => {
    try {
      const friendsResponse = await api.getFriends();
      setContactsSynced(friendsResponse.contacts_synced);
    } catch (err) {
      console.error('Error checking contacts status:', err);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchLeaderboard();
      checkContactsStatus();
    }, [fetchLeaderboard, checkContactsStatus])
  );

  const handleSyncContacts = async () => {
    try {
      setSyncingContacts(true);
      const result = await getContactPhoneHashes();

      if (!result.granted) {
        Alert.alert(
          'Permission Required',
          'Please allow access to contacts to find friends on the app.',
          [{ text: 'OK' }]
        );
        setSyncingContacts(false);
        return;
      }

      if (result.hashes.length === 0) {
        Alert.alert('No Contacts', 'No phone numbers found in your contacts.');
        setSyncingContacts(false);
        return;
      }

      // Store hashes and show phone modal to get user's phone number
      setPendingContactHashes(result.hashes);
      setSyncingContacts(false);
      setShowPhoneModal(true);
    } catch (err: any) {
      console.error('Sync contacts error:', err);
      Alert.alert('Error', err?.message || 'Failed to sync contacts');
      setSyncingContacts(false);
    }
  };

  const handlePhoneSubmit = async () => {
    if (!pendingContactHashes) return;

    try {
      setSyncingContacts(true);
      setShowPhoneModal(false);

      // Hash user's phone number if provided
      let userPhoneHash: string | undefined;
      const normalizedPhone = phoneNumber.replace(/\D/g, '');
      if (normalizedPhone.length >= 10) {
        userPhoneHash = await hashPhoneNumber(normalizedPhone);
      }

      const syncResponse = await api.syncContacts(pendingContactHashes, userPhoneHash);
      if (syncResponse.success) {
        setContactsSynced(true);
        const message = syncResponse.friends_found > 0
          ? `Found ${syncResponse.friends_found} friend${syncResponse.friends_found === 1 ? '' : 's'} on the app!`
          : 'Contacts synced. Invite friends to compete!';
        Alert.alert('Contacts Synced', message);
        fetchLeaderboard();
      }
    } catch (err: any) {
      console.error('Sync contacts error:', err);
      Alert.alert('Error', err?.message || 'Failed to sync contacts');
    } finally {
      setSyncingContacts(false);
      setPendingContactHashes(null);
      setPhoneNumber('');
    }
  };

  const handlePhoneModalClose = () => {
    setShowPhoneModal(false);
    setPendingContactHashes(null);
    setPhoneNumber('');
  };

  const handleModeChange = (newMode: LeaderboardMode) => {
    if (newMode !== mode) {
      Haptics.selectionAsync().catch(() => {});
      // Proactively fix period if it's invalid for the new mode
      const validPeriods = newMode === 'weight' ? ['M', '6M', 'Y', 'All'] : ['W', 'M', '6M', 'Y'];
      if (!validPeriods.includes(period)) {
        setPeriod('M');
      }
      setMode(newMode);
    }
  };

  const handlePeriodChange = (newPeriod: LeaderboardPeriod) => {
    if (newPeriod !== period) {
      Haptics.selectionAsync().catch(() => {});
      setPeriod(newPeriod);
    }
  };

  // Chart configuration
  const chartWidth = SCREEN_WIDTH - 80;
  const chartHeight = 140;
  const chartData = data?.chart_data || [];
  const barCount = chartData.length || 1;
  const barWidth = Math.max(10, Math.min(24, (chartWidth - 60) / barCount - 8));
  const barSpacing = Math.max(4, Math.min(16, (chartWidth - 60 - barCount * barWidth) / barCount));

  // Convert kg to lbs for weight mode
  const KG_TO_LBS = 2.20462;
  const chartValues = chartData.map(d =>
    mode === 'weight' ? d.value * KG_TO_LBS : d.value
  );
  const maxValue = Math.max(...chartValues, 1);
  const minValue = Math.min(...chartValues, 0);
  const chartRange = Math.max(maxValue - minValue, 1);
  const chartMaxValue = maxValue + chartRange * 0.1;

  const barChartData = chartData.map((d, index) => ({
    value: mode === 'weight' ? d.value * KG_TO_LBS : d.value,
    label: d.label,
    frontColor: accentColor,
  }));

  const getChartTitle = () => {
    if (mode === 'weight') {
      return 'Weight Change';
    }
    return 'Active Days';
  };

  const getChartSubtitle = () => {
    if (!data?.user_data) return '';
    if (mode === 'weight') {
      const change = data.user_data.weight_change_kg || 0;
      const changeLbs = change * 2.20462;
      const sign = changeLbs >= 0 ? '+' : '';
      return `${sign}${changeLbs.toFixed(1)} lbs`;
    }
    return `${data.user_data.current_streak || 0} day streak`;
  };

  const renderBarTooltip = (item: any) => (
    <View style={[styles.tooltip, { backgroundColor: appColors.surface }]}>
      <Text style={[styles.tooltipText, { color: appColors.text }]}>
        {mode === 'weight'
          ? `${item.value >= 0 ? '+' : ''}${item.value.toFixed(1)} lbs`
          : `${item.value} days`
        }
      </Text>
    </View>
  );

  const cardGradient = appColors.cardGradient;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: appColors.background }]} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backButton}>
          <MaterialCommunityIcons name="chevron-left" size={28} color={appColors.text} />
        </Pressable>
        <Text variant="headlineSmall" style={[styles.headerTitle, { color: appColors.text }]}>
          Leaderboard
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Mode Toggle */}
        <View style={[styles.modeToggle, { backgroundColor: appColors.cardItem }]}>
          <PressableScale
            onPress={() => handleModeChange('weight')}
            style={[
              styles.modeButton,
              mode === 'weight' && styles.modeButtonActive,
              { backgroundColor: mode === 'weight' ? appColors.surface : 'transparent' },
            ]}
          >
            <Text
              style={[
                styles.modeButtonText,
                { color: mode === 'weight' ? appColors.text : appColors.textMuted },
              ]}
            >
              Weight
            </Text>
          </PressableScale>
          <PressableScale
            onPress={() => handleModeChange('streak')}
            style={[
              styles.modeButton,
              mode === 'streak' && styles.modeButtonActive,
              { backgroundColor: mode === 'streak' ? appColors.surface : 'transparent' },
            ]}
          >
            <Text
              style={[
                styles.modeButtonText,
                { color: mode === 'streak' ? appColors.text : appColors.textMuted },
              ]}
            >
              Streak
            </Text>
          </PressableScale>
        </View>

        {/* Period Toggle */}
        <View style={[styles.periodToggle, { backgroundColor: appColors.cardItem }]}>
          {periods.map((p) => {
            const isActive = period === p.key;
            return (
              <PressableScale
                key={p.key}
                onPress={() => handlePeriodChange(p.key)}
                style={[
                  styles.periodButton,
                  isActive && styles.periodButtonActive,
                  {
                    backgroundColor: isActive ? appColors.surface : 'transparent',
                    borderColor: isActive ? appColors.textMuted : 'transparent',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.periodButtonText,
                    { color: isActive ? appColors.text : appColors.textMuted },
                  ]}
                >
                  {p.label}
                </Text>
              </PressableScale>
            );
          })}
        </View>

        {/* Chart Card */}
        <LinearGradient
          colors={cardGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[
            styles.chartCard,
            !isDark && { borderWidth: 1, borderColor: appColors.cardBorder },
          ]}
        >
          <View style={styles.chartHeader}>
            <Text variant="labelSmall" style={[styles.chartLabel, { color: appColors.textMuted }]}>
              {getChartTitle().toUpperCase()}
            </Text>
            <Text variant="headlineMedium" style={[styles.chartValue, { color: appColors.cardText }]}>
              {loading ? '--' : getChartSubtitle()}
            </Text>
          </View>

          {loading ? (
            <View style={styles.chartLoading}>
              <ActivityIndicator size="small" color={appColors.textMuted} />
            </View>
          ) : chartData.length > 0 ? (
            <View style={styles.chartContainer}>
              <BarChart
                data={barChartData}
                width={chartWidth}
                height={chartHeight}
                barWidth={barWidth}
                spacing={barSpacing}
                initialSpacing={20}
                endSpacing={20}
                maxValue={chartMaxValue}
                noOfSections={4}
                yAxisLabelWidth={0}
                xAxisColor="transparent"
                yAxisColor="transparent"
                xAxisThickness={0}
                yAxisThickness={0}
                hideRules
                hideYAxisText
                disableScroll
                roundedTop
                roundedBottom
                barBorderRadius={4}
                frontColor={accentColor}
                minHeight={4}
                isAnimated
                animationDuration={700}
                renderTooltip={renderBarTooltip}
                autoCenterTooltip
              />
            </View>
          ) : (
            <View style={styles.chartEmpty}>
              <Text style={{ color: appColors.textMuted }}>No data for this period</Text>
            </View>
          )}
        </LinearGradient>

        {/* Sync Contacts Prompt */}
        {contactsSynced === false && (
          <LinearGradient
            colors={cardGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[
              styles.syncCard,
              !isDark && { borderWidth: 1, borderColor: appColors.cardBorder },
            ]}
          >
            <MaterialCommunityIcons
              name="account-group"
              size={32}
              color={accentColor}
              style={styles.syncIcon}
            />
            <Text variant="titleSmall" style={[styles.syncTitle, { color: appColors.cardText }]}>
              Find Friends
            </Text>
            <Text variant="bodySmall" style={[styles.syncText, { color: appColors.textMuted }]}>
              Sync your contacts to compete with friends using the app.
            </Text>
            <Button
              mode="contained"
              onPress={handleSyncContacts}
              loading={syncingContacts}
              disabled={syncingContacts}
              style={styles.syncButton}
              buttonColor={accentColor}
              textColor="#FFFFFF"
            >
              Sync Contacts
            </Button>
          </LinearGradient>
        )}

        {/* Friends Ranking */}
        <FriendsRankingCard
          friends={data?.friends || []}
          userData={data?.user_data || { user_id: '', name: '', rank: 1 }}
          mode={mode}
          loading={loading}
        />

        {/* Error State */}
        {error && (
          <View style={styles.errorCard}>
            <MaterialCommunityIcons name="alert-circle" size={24} color={appColors.error} />
            <Text style={[styles.errorText, { color: appColors.error }]}>{error}</Text>
            <Button onPress={fetchLeaderboard} mode="text">
              Retry
            </Button>
          </View>
        )}
      </ScrollView>

      {/* Phone Number Modal */}
      <Modal
        visible={showPhoneModal}
        transparent
        animationType="fade"
        onRequestClose={handlePhoneModalClose}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <View style={styles.modalOverlay}>
            <KeyboardAvoidingView
              behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
              style={styles.modalContainer}
            >
              <View style={[styles.modalContent, { backgroundColor: appColors.surface }]}>
                <View style={styles.modalHeader}>
                  <MaterialCommunityIcons
                    name="phone"
                    size={32}
                    color={accentColor}
                  />
                  <Text variant="titleLarge" style={[styles.modalTitle, { color: appColors.text }]}>
                    Your Phone Number
                  </Text>
                  <Text style={[styles.modalSubtitle, { color: appColors.textMuted }]}>
                    So friends can find you on the leaderboard. Only mutual contacts will be connected.
                  </Text>
                </View>

                <TextInput
                  placeholder="(555) 555-5555"
                  placeholderTextColor={appColors.textMuted}
                  value={phoneNumber}
                  onChangeText={setPhoneNumber}
                  keyboardType="phone-pad"
                  style={[
                    styles.phoneInput,
                    {
                      backgroundColor: appColors.background,
                      color: appColors.text,
                      borderColor: appColors.border,
                    },
                  ]}
                  autoFocus
                />

                <View style={styles.modalButtons}>
                  <Pressable
                    style={[styles.modalButton, styles.modalButtonSecondary]}
                    onPress={handlePhoneModalClose}
                  >
                    <Text style={[styles.modalButtonText, { color: appColors.textMuted }]}>
                      Skip
                    </Text>
                  </Pressable>
                  <Pressable
                    style={[styles.modalButton, { backgroundColor: accentColor }]}
                    onPress={handlePhoneSubmit}
                  >
                    {syncingContacts ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <Text style={[styles.modalButtonText, { color: '#FFFFFF' }]}>
                        Find Friends
                      </Text>
                    )}
                  </Pressable>
                </View>

                <View style={styles.privacyNote}>
                  <MaterialCommunityIcons name="lock" size={14} color={appColors.textMuted} />
                  <Text style={[styles.privacyText, { color: appColors.textMuted }]}>
                    Your number is hashed for privacy
                  </Text>
                </View>
              </View>
            </KeyboardAvoidingView>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontWeight: '700',
  },
  headerSpacer: {
    width: 40,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
    gap: 16,
  },
  modeToggle: {
    flexDirection: 'row',
    borderRadius: 12,
    padding: 4,
  },
  modeButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  modeButtonActive: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  modeButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  periodToggle: {
    flexDirection: 'row',
    borderRadius: 999,
    padding: 4,
    gap: 4,
  },
  periodButton: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 999,
    alignItems: 'center',
    borderWidth: 1,
  },
  periodButtonActive: {},
  periodButtonText: {
    fontSize: 13,
    fontWeight: '600',
  },
  chartCard: {
    borderRadius: 18,
    padding: 20,
    overflow: 'hidden',
  },
  chartHeader: {
    marginBottom: 16,
  },
  chartLabel: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 1,
    marginBottom: 4,
  },
  chartValue: {
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  chartLoading: {
    height: 160,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chartContainer: {
    alignItems: 'center',
  },
  chartEmpty: {
    height: 160,
    alignItems: 'center',
    justifyContent: 'center',
  },
  barLabels: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    paddingHorizontal: 20,
    marginTop: 8,
  },
  barLabel: {
    fontSize: 11,
    fontWeight: '500',
  },
  tooltip: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 4,
  },
  tooltipText: {
    fontSize: 12,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  syncCard: {
    borderRadius: 18,
    padding: 24,
    alignItems: 'center',
  },
  syncIcon: {
    marginBottom: 12,
  },
  syncTitle: {
    fontWeight: '700',
    marginBottom: 4,
  },
  syncText: {
    textAlign: 'center',
    marginBottom: 16,
  },
  syncButton: {
    borderRadius: 999,
  },
  errorCard: {
    alignItems: 'center',
    padding: 20,
    gap: 8,
  },
  errorText: {
    textAlign: 'center',
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    width: '100%',
    paddingHorizontal: 24,
  },
  modalContent: {
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
  },
  modalHeader: {
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontWeight: '700',
    marginTop: 12,
    marginBottom: 8,
  },
  modalSubtitle: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  phoneInput: {
    width: '100%',
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 18,
    textAlign: 'center',
    marginBottom: 20,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  modalButton: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalButtonSecondary: {
    backgroundColor: 'transparent',
  },
  modalButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  privacyNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 16,
  },
  privacyText: {
    fontSize: 12,
  },
});
