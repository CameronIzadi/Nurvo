import React, { useState, useRef } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Alert,
  Pressable,
  Text as RNText,
  Image,
  ActivityIndicator,
  Dimensions,
  Modal,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { Text, Button } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';
import Animated, { useSharedValue, useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { useUser } from '../../context/UserContext';
import { RATE_LIMITS } from '../../config/constants';
import { useTheme, useAnimatedBackground, useAnimatedText, useAnimatedTextMuted } from '../../context/ThemeContext';
import { showRevenueCatPaywall } from '../../services/revenuecat';
import { ProfileStackParamList } from '../../navigation/ProfileNavigator';
import { useUpgradeNavigation } from '../../navigation/useUpgradeNavigation';
import { api } from '../../services/api';

type ProfileScreenNavigationProp = NativeStackNavigationProp<ProfileStackParamList, 'ProfileMain'>;

const AnimatedView = Animated.createAnimatedComponent(View);
const AnimatedText = Animated.createAnimatedComponent(RNText);

type PressableScaleProps = {
  onPress: () => void;
  children: React.ReactNode;
  style?: any;
  disabled?: boolean;
};

const PressableScale = ({ onPress, children, style, disabled }: PressableScaleProps) => {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    if (disabled) return;
    scale.value = withTiming(0.97, { duration: 100 });
  };

  const handlePressOut = () => {
    if (disabled) return;
    scale.value = withTiming(1, { duration: 100 });
  };

  return (
    <Pressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={disabled}
    >
      <AnimatedView style={[style, animatedStyle]}>
        {children}
      </AnimatedView>
    </Pressable>
  );
};

type SettingsRowProps = {
  icon: string;
  iconColor?: string;
  title: string;
  subtitle?: string;
  onPress: () => void;
  appColors: any;
};

const SettingsRow = ({ icon, iconColor, title, subtitle, onPress, appColors }: SettingsRowProps) => {
  const animatedText = useAnimatedText();
  const animatedTextMuted = useAnimatedTextMuted();

  return (
    <PressableScale onPress={onPress}>
      <View style={styles.settingsRow}>
        <View style={[styles.settingsIconContainer, { backgroundColor: `${iconColor || appColors.text}15` }]}>
          <MaterialCommunityIcons name={icon as any} size={20} color={iconColor || appColors.text} />
        </View>
        <View style={styles.settingsTextContainer}>
          <AnimatedText style={[styles.settingsTitle, animatedText]}>{title}</AnimatedText>
          {subtitle && <AnimatedText style={[styles.settingsSubtitle, animatedTextMuted]}>{subtitle}</AnimatedText>}
        </View>
        <MaterialCommunityIcons name="chevron-right" size={22} color={appColors.textMuted} />
      </View>
    </PressableScale>
  );
};

export default function ProfileScreen() {
  const navigation = useNavigation<ProfileScreenNavigationProp>();
  const { user, usage, logout, refreshUsage, refreshUser } = useUser();
  const { appColors, isDark } = useTheme();
  const animatedBg = useAnimatedBackground();
  const animatedText = useAnimatedText();
  const animatedTextMuted = useAnimatedTextMuted();
  const tabBarHeight = useBottomTabBarHeight();
  const isPro = user?.tier === 'pro';
  const openUpgrade = useUpgradeNavigation();
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [selectedProfilePic, setSelectedProfilePic] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<'pickPhoto' | null>(null);

  const accentColor = '#C4A484';
  const cardGradient = appColors.cardGradient;

  useFocusEffect(
    React.useCallback(() => {
      refreshUsage(true);
    }, [refreshUsage])
  );

  // Handle actions after modal closes
  React.useEffect(() => {
    // For Android, we use a small timeout after state change
    if (Platform.OS === 'android' && !selectedProfilePic && pendingAction === 'pickPhoto') {
      const timer = setTimeout(() => {
        handleChangeProfilePicture();
        setPendingAction(null);
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [selectedProfilePic, pendingAction]);

  const usageItems = [
    {
      key: 'photos',
      label: 'Photos (per day)',
      used: usage.photos_today || 0,
      limit: isPro ? RATE_LIMITS.pro.photos_per_day : RATE_LIMITS.free.photos_per_day,
    },
    {
      key: 'foody',
      label: 'Foody Finds (per month)',
      used: usage.foody_finds_used || 0,
      limit: isPro ? RATE_LIMITS.pro.foody_finds_per_month : RATE_LIMITS.free.foody_finds_per_month,
    },
  ];

  const handleChangeProfilePicture = async () => {
    try {
      Haptics.selectionAsync().catch(() => {});

      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permissionResult.granted) {
        Alert.alert('Permission Required', 'We need access to your photos to update your profile picture.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.8,
        allowsEditing: true,
        aspect: [1, 1],
      });

      if (result.canceled || !result.assets?.[0]?.uri) {
        return;
      }

      setUploadingPhoto(true);
      const imageUri = result.assets[0].uri;

      await api.uploadProfilePicture(imageUri);
      await refreshUser();

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } catch (error: any) {
      console.error('Profile picture upload error:', error);
      Alert.alert('Upload Failed', error?.message || 'Unable to upload profile picture.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Logout', onPress: logout, style: 'destructive' },
      ]
    );
  };

  const handleUpgrade = async () => {
    const didNavigate = openUpgrade();
    if (didNavigate) return;
    try {
      await showRevenueCatPaywall();
    } catch (error: any) {
      console.error('RevenueCat paywall error:', error);
      Alert.alert('Upgrade', 'Unable to show paywall right now.');
    }
  };

  const getInitials = (name?: string | null, email?: string) => {
    if (name && name.trim()) {
      const parts = name.trim().split(' ');
      if (parts.length >= 2) {
        return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
      }
      return name.charAt(0).toUpperCase();
    }
    return email?.charAt(0).toUpperCase() || 'U';
  };

  const renderUsageBar = (item: { key: string; label: string; used: number; limit: number }) => {
    const isUnlimited = item.limit === Infinity;
    const isLocked = !isUnlimited && item.limit === 0;
    const progress = isUnlimited ? 1 : item.limit > 0 ? Math.min(item.used / item.limit, 1) : 0;
    const barColor = isLocked
      ? appColors.textMuted
      : !isUnlimited && item.limit > 0 && item.used >= item.limit
        ? appColors.error
        : accentColor;
    const limitLabel = isUnlimited ? 'Unlimited' : isLocked ? 'Locked' : `${item.used}/${item.limit}`;

    return (
      <View key={item.key} style={styles.usageRow}>
        <View style={styles.usageRowHeader}>
          <Text style={[styles.usageLabel, { color: appColors.cardText }]}>
            {item.label}
          </Text>
          <Text style={[styles.usageValue, { color: appColors.textMuted }]}>
            {limitLabel}
          </Text>
        </View>
        <View style={[styles.usageTrack, { backgroundColor: `${appColors.cardText}20` }]}>
          <View style={[styles.usageFill, { width: `${progress * 100}%`, backgroundColor: barColor }]} />
        </View>
      </View>
    );
  };

  return (
    <AnimatedView style={[styles.container, animatedBg]}>
      <SafeAreaView style={styles.container} edges={['top']}>
        <ScrollView
          contentContainerStyle={[styles.scrollContent, { paddingBottom: tabBarHeight + 20 }]}
          showsVerticalScrollIndicator={false}
        >
          {/* Profile Header */}
          <View style={styles.header}>
            <PressableScale onPress={() => user?.profile_picture_url ? setSelectedProfilePic(user.profile_picture_url) : handleChangeProfilePicture()} disabled={uploadingPhoto}>
              <View style={styles.avatarContainer}>
                {user?.profile_picture_url ? (
                  <Image
                    source={{ uri: user.profile_picture_url }}
                    style={styles.avatarImage}
                  />
                ) : (
                  <LinearGradient
                    colors={[accentColor, '#A08060']}
                    style={styles.avatarPlaceholder}
                  >
                    <Text style={styles.avatarInitials}>
                      {getInitials(user?.name, user?.email)}
                    </Text>
                  </LinearGradient>
                )}
                <View style={[styles.editBadge, { backgroundColor: appColors.surface }]}>
                  {uploadingPhoto ? (
                    <ActivityIndicator size={14} color={accentColor} />
                  ) : (
                    <MaterialCommunityIcons name="camera" size={14} color={accentColor} />
                  )}
                </View>
              </View>
            </PressableScale>

            <AnimatedText style={[styles.userName, animatedText]}>
              {user?.name || user?.email}
            </AnimatedText>

            <View style={[styles.tierBadge, { backgroundColor: isPro ? `${accentColor}20` : appColors.cardItem }]}>
              <Text style={[styles.tierText, { color: isPro ? accentColor : appColors.textMuted }]}>
                {isPro ? 'Pro Member' : 'Free Trial'}
              </Text>
            </View>
          </View>

          {/* Upgrade Card (Free users only) */}
          {!isPro && (
            <LinearGradient
              colors={[accentColor, '#A08060']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.upgradeCard}
            >
              <View style={styles.upgradeContent}>
                <Text style={styles.upgradeTitle}>Upgrade to Pro</Text>
                <Text style={styles.upgradeDescription}>
                  Unlimited photo uploads and unlock all features.
                </Text>
              </View>
              <Button
                mode="contained"
                onPress={handleUpgrade}
                style={styles.upgradeButton}
                buttonColor="#FFFFFF"
                textColor={accentColor}
                labelStyle={styles.upgradeButtonLabel}
              >
                $14.99/mo
              </Button>
            </LinearGradient>
          )}

          {/* Usage Card */}
          <LinearGradient
            colors={cardGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.card, !isDark && { borderWidth: 1, borderColor: appColors.cardBorder }]}
          >
            <View style={styles.cardHeader}>
              <Text variant="labelSmall" style={[styles.cardLabel, { color: appColors.textMuted }]}>
                USAGE & LIMITS
              </Text>
            </View>
            <View style={styles.usageList}>
              {usageItems.map(renderUsageBar)}
            </View>
          </LinearGradient>

          {/* Profile Settings */}
          <LinearGradient
            colors={cardGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.card, !isDark && { borderWidth: 1, borderColor: appColors.cardBorder }]}
          >
            <View style={styles.cardHeader}>
              <Text variant="labelSmall" style={[styles.cardLabel, { color: appColors.textMuted }]}>
                PROFILE SETTINGS
              </Text>
            </View>
            <View style={styles.settingsGroup}>
              <SettingsRow
                icon="account"
                iconColor={accentColor}
                title="Personal Info"
                subtitle="Height, weight, age, gender"
                onPress={() => navigation.navigate('PersonalInfo')}
                appColors={appColors}
              />
              <SettingsRow
                icon="food-off"
                iconColor="#FFC107"
                title="Allergies & Preferences"
                subtitle="View food restrictions"
                onPress={() => navigation.navigate('AllergiesPreferences')}
                appColors={appColors}
              />
              <SettingsRow
                icon="medical-bag"
                iconColor={appColors.error}
                title="Medical Conditions"
                subtitle="Conditions affecting metabolism"
                onPress={() => navigation.navigate('MedicalConditionsEdit')}
                appColors={appColors}
              />
            </View>
          </LinearGradient>

          {/* History */}
          <LinearGradient
            colors={cardGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.card, !isDark && { borderWidth: 1, borderColor: appColors.cardBorder }]}
          >
            <View style={styles.cardHeader}>
              <Text variant="labelSmall" style={[styles.cardLabel, { color: appColors.textMuted }]}>
                HISTORY
              </Text>
            </View>
            <View style={styles.settingsGroup}>
              <SettingsRow
                icon="history"
                iconColor={accentColor}
                title="Meal Log"
                subtitle="View past meals"
                onPress={() => navigation.navigate('MealLog')}
                appColors={appColors}
              />
              <SettingsRow
                icon="image-multiple"
                iconColor={accentColor}
                title="Meal Gallery"
                subtitle="7-day photo history"
                onPress={() => navigation.navigate('MealPhotoGallery')}
                appColors={appColors}
              />
            </View>
          </LinearGradient>

          {/* Appearance */}
          <LinearGradient
            colors={cardGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.card, !isDark && { borderWidth: 1, borderColor: appColors.cardBorder }]}
          >
            <View style={styles.cardHeader}>
              <Text variant="labelSmall" style={[styles.cardLabel, { color: appColors.textMuted }]}>
                APPEARANCE
              </Text>
            </View>
            <ThemePicker appColors={appColors} accentColor={accentColor} />
          </LinearGradient>

          {/* Legal & Support */}
          <LinearGradient
            colors={cardGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.card, !isDark && { borderWidth: 1, borderColor: appColors.cardBorder }]}
          >
            <View style={styles.cardHeader}>
              <Text variant="labelSmall" style={[styles.cardLabel, { color: appColors.textMuted }]}>
                SUBSCRIPTION & LEGAL
              </Text>
            </View>
            <View style={styles.settingsGroup}>
              <SettingsRow
                icon="credit-card"
                iconColor={accentColor}
                title="Subscription"
                subtitle={isPro ? 'Manage your subscription' : 'Upgrade to Pro'}
                onPress={handleUpgrade}
                appColors={appColors}
              />
              <SettingsRow
                icon="shield-account"
                title="Privacy Policy"
                onPress={() => navigation.navigate('PrivacyPolicy')}
                appColors={appColors}
              />
              <SettingsRow
                icon="file-document"
                title="Terms of Service"
                onPress={() => navigation.navigate('TermsOfService')}
                appColors={appColors}
              />
              <SettingsRow
                icon="help-circle"
                title="Help & Support"
                onPress={() => navigation.navigate('HelpSupport')}
                appColors={appColors}
              />
              <SettingsRow
                icon="message-alert-outline"
                title="Feedback & Bug Report"
                onPress={() => navigation.navigate('Feedback')}
                appColors={appColors}
              />
            </View>
          </LinearGradient>

          {/* Logout Button */}
          <PressableScale onPress={handleLogout}>
            <View style={[styles.logoutButton, { borderColor: appColors.error }]}>
              <MaterialCommunityIcons name="logout" size={20} color={appColors.error} />
              <AnimatedText style={[styles.logoutText, { color: appColors.error }]}>Logout</AnimatedText>
            </View>
          </PressableScale>

          <AnimatedText style={[styles.version, animatedTextMuted]}>
            Nurvo v1.0.0
          </AnimatedText>
        </ScrollView>

        <Modal
          visible={!!selectedProfilePic}
          transparent
          animationType="fade"
          onRequestClose={() => setSelectedProfilePic(null)}
          onDismiss={() => {
            if (pendingAction === 'pickPhoto') {
              handleChangeProfilePicture();
              setPendingAction(null);
            }
          }}
        >
          <Pressable style={styles.profilePicModalOverlay} onPress={() => setSelectedProfilePic(null)}>
            <Pressable activeOpacity={1} style={styles.profilePicModalContent}>
              {selectedProfilePic ? (
                <Image
                  source={{ uri: selectedProfilePic }}
                  style={styles.profilePicLarge}
                  resizeMode="cover"
                />
              ) : null}
            </Pressable>
            <TouchableOpacity
              style={[styles.changePhotoButton, { backgroundColor: accentColor }]}
              onPress={() => {
                setPendingAction('pickPhoto');
                setSelectedProfilePic(null);
              }}
            >
              <MaterialCommunityIcons name="camera" size={20} color="#FFFFFF" style={{ marginRight: 8 }} />
              <Text style={styles.changePhotoText}>Change Photo</Text>
            </TouchableOpacity>
          </Pressable>
        </Modal>
      </SafeAreaView>
    </AnimatedView>
  );
}

// Theme Picker Component
const ThemePicker = ({ appColors, accentColor }: { appColors: any; accentColor: string }) => {
  const { themeMode, setThemeMode } = useTheme();
  const animatedTextMuted = useAnimatedTextMuted();

  const options: { key: 'light' | 'dark' | 'system'; icon: string; label: string }[] = [
    { key: 'light', icon: 'white-balance-sunny', label: 'Light' },
    { key: 'dark', icon: 'moon-waning-crescent', label: 'Dark' },
    { key: 'system', icon: 'cellphone', label: 'Auto' },
  ];

  return (
    <View style={styles.themeSelector}>
      {options.map((option) => {
        const isActive = themeMode === option.key;
        return (
          <PressableScale
            key={option.key}
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              setThemeMode(option.key);
            }}
          >
            <View
              style={[
                styles.themeOption,
                { backgroundColor: isActive ? `${accentColor}20` : 'transparent' },
              ]}
            >
              <MaterialCommunityIcons
                name={option.icon as any}
                size={20}
                color={isActive ? accentColor : appColors.textMuted}
              />
              <AnimatedText
                style={[
                  styles.themeLabel,
                  isActive ? { color: accentColor } : animatedTextMuted,
                ]}
              >
                {option.label}
              </AnimatedText>
            </View>
          </PressableScale>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 12,
    gap: 16,
  },
  header: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: 12,
  },
  avatarImage: {
    width: 90,
    height: 90,
    borderRadius: 45,
  },
  avatarPlaceholder: {
    width: 90,
    height: 90,
    borderRadius: 45,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: {
    fontSize: 32,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  editBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 4,
  },
  userName: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 8,
  },
  tierBadge: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
  },
  tierText: {
    fontSize: 13,
    fontWeight: '600',
  },
  upgradeCard: {
    borderRadius: 18,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  upgradeContent: {
    flex: 1,
    marginRight: 16,
  },
  upgradeTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  upgradeDescription: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.85)',
  },
  upgradeButton: {
    borderRadius: 999,
  },
  upgradeButtonLabel: {
    fontWeight: '700',
  },
  card: {
    borderRadius: 18,
    padding: 16,
    overflow: 'hidden',
  },
  cardHeader: {
    marginBottom: 12,
  },
  cardLabel: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 1,
  },
  usageList: {
    gap: 14,
  },
  usageRow: {
    gap: 8,
  },
  usageRowHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  usageLabel: {
    fontSize: 14,
    fontWeight: '500',
  },
  usageValue: {
    fontSize: 13,
    fontWeight: '600',
  },
  usageTrack: {
    height: 6,
    borderRadius: 999,
    overflow: 'hidden',
  },
  usageFill: {
    height: '100%',
    borderRadius: 999,
  },
  settingsGroup: {
    gap: 2,
  },
  settingsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    gap: 12,
  },
  settingsIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingsTextContainer: {
    flex: 1,
  },
  settingsTitle: {
    fontSize: 15,
    fontWeight: '600',
  },
  settingsSubtitle: {
    fontSize: 13,
    marginTop: 2,
  },
  themeSelector: {
    flexDirection: 'row',
    gap: 8,
  },
  themeOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
  },
  themeLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  logoutText: {
    fontSize: 15,
    fontWeight: '600',
  },
  version: {
    textAlign: 'center',
    fontSize: 13,
    marginTop: 8,
  },
  profilePicModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  profilePicModalContent: {
    width: Dimensions.get('window').width - 40,
    aspectRatio: 1,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#000',
    marginBottom: 24,
  },
  profilePicLarge: {
    width: '100%',
    height: '100%',
  },
  changePhotoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 25,
  },
  changePhotoText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 16,
  },
});
