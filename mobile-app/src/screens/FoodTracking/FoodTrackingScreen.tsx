import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  Image,
  Alert,
  TouchableOpacity,
  Pressable,
  Modal,
  useWindowDimensions,
  Animated as RNAnimated,
  Easing,
} from 'react-native';
import { Text, ActivityIndicator, IconButton } from 'react-native-paper';
import { CameraView, useCameraPermissions, CameraType } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { useIsFocused, useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { MainTabParamList } from '../../navigation/MainTabNavigator';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useUser } from '../../context/UserContext';
import { useTheme } from '../../context/ThemeContext';
import { RATE_LIMITS } from '../../config/constants';
import { api } from '../../services/api';
import { showRevenueCatPaywall } from '../../services/revenuecat';
import MealConfirmationScreen from './MealConfirmationScreen';
import { useUpgradeNavigation } from '../../navigation/useUpgradeNavigation';
import { haptics } from '../../utils/haptics';
import { LinearGradient } from 'expo-linear-gradient';
import * as FileSystem from 'expo-file-system/legacy';

const ANALYSIS_STEPS = [
  'Warming up the taste radar...',
  'Counting the good stuff...',
  'Sniffing out ingredients...',
  'Putting it all together...',
];

export default function FoodTrackingScreen() {
  const navigation = useNavigation();
  const route = useRoute<RouteProp<MainTabParamList, 'FoodTracking'>>();
  const initialMealType = route.params?.mealType;
  const { user, usage, refreshUsage } = useUser();
  const { theme, isDark } = useTheme();
  const [permission, requestPermission] = useCameraPermissions();
  const [facing, setFacing] = useState<CameraType>('back');
  const [flashEnabled, setFlashEnabled] = useState(false);
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<any>(null);
  const [isAnalyzeSheetVisible, setIsAnalyzeSheetVisible] = useState(false);
  const [analysisProgress, setAnalysisProgress] = useState(0);
  const [analysisPhase, setAnalysisPhase] = useState<'idle' | 'uploading' | 'analyzing' | 'finalizing'>('idle');
  const [analysisStepIndex, setAnalysisStepIndex] = useState(0);
  const cameraRef = useRef<CameraView>(null);
  const isFocused = useIsFocused();
  const insets = useSafeAreaInsets();
  const openUpgrade = useUpgradeNavigation();
  const { height: windowHeight } = useWindowDimensions();
  const analyzeSheetTranslateY = useRef(new RNAnimated.Value(windowHeight)).current;
  const analyzeStepOpacity = useRef(new RNAnimated.Value(1)).current;

  const isFree = user?.tier === 'free';
  const photosRemaining = isFree
    ? RATE_LIMITS.free.photos_per_week - usage.photos_this_week
    : RATE_LIMITS.pro.photos_per_day - usage.photos_today;
  const photoResetAt = usage.photos_reset_at;
  const resetLabel = photoResetAt
    ? new Date(photoResetAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
    : null;

  const buttonColor = isDark ? '#FFFFFF' : '#000000';
  const buttonTextColor = isDark ? '#000000' : '#FFFFFF';
  const previewBackground = isDark ? '#0B0A12' : '#F6F2FF';
  const previewFrameSurface = isDark ? 'rgba(255,255,255,0.05)' : '#FFFFFF';
  const previewFrameBorder = isDark ? 'rgba(255,255,255,0.12)' : 'rgba(17,24,39,0.08)';
  const previewTitleColor = isDark ? '#F8F7FF' : '#1F2937';
  const previewActionsBackground = previewBackground;
  const analyzeGradient = ['#4B19F2', '#2B0D9D', '#240A86'];
  const analyzeText = '#F8F7FF';

  const toggleFlash = () => {
    setFlashEnabled(!flashEnabled);
  };

  const toggleCameraFacing = () => {
    setFacing(current => (current === 'back' ? 'front' : 'back'));
  };

  const handleUpgrade = async () => {
    const didNavigate = openUpgrade();
    if (didNavigate) return;
    try {
      await showRevenueCatPaywall();
    } catch (error) {
      console.error('RevenueCat paywall error:', error);
    }
  };

  useEffect(() => {
    if (!isAnalyzeSheetVisible) {
      analyzeSheetTranslateY.setValue(windowHeight);
      analyzeStepOpacity.setValue(1);
    }
  }, [analyzeStepOpacity, analyzeSheetTranslateY, isAnalyzeSheetVisible, windowHeight]);

  const stepTransitionLocked = useRef(false);
  const getStepIndexForProgress = (progress: number) => {
    if (progress < 0.35) return 0;
    if (progress < 0.65) return 1;
    if (progress < 0.9) return 2;
    return 3;
  };

  useEffect(() => {
    if (!isAnalyzeSheetVisible) return;
    const nextIndex = getStepIndexForProgress(analysisProgress);
    if (nextIndex === analysisStepIndex || stepTransitionLocked.current) return;

    stepTransitionLocked.current = true;
    RNAnimated.timing(analyzeStepOpacity, {
      toValue: 0,
      duration: 220,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (!finished) {
        stepTransitionLocked.current = false;
        return;
      }
      setAnalysisStepIndex(nextIndex);
      RNAnimated.timing(analyzeStepOpacity, {
        toValue: 1,
        duration: 260,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }).start(() => {
        stepTransitionLocked.current = false;
      });
    });
  }, [analysisProgress, analysisStepIndex, analyzeStepOpacity, isAnalyzeSheetVisible]);

  useEffect(() => {
    if (!isAnalyzeSheetVisible || !isAnalyzing) return;
    const interval = setInterval(() => {
      setAnalysisProgress((prev) => {
        const cap = analysisPhase === 'finalizing' ? 1 : 0.99;
        if (prev >= cap) return prev;
        let increment = 0.0012;
        if (prev < 0.6) increment = 0.008;
        else if (prev < 0.8) increment = 0.005;
        else if (prev < 0.9) increment = 0.003;
        else if (prev < 0.97) increment = 0.0015;
        else increment = 0.0008;
        return Math.min(cap, prev + increment);
      });
    }, 180);
    return () => clearInterval(interval);
  }, [analysisPhase, isAnalyzeSheetVisible, isAnalyzing]);

  const openAnalyzeSheet = useCallback(() => {
    setIsAnalyzeSheetVisible(true);
    analyzeSheetTranslateY.setValue(windowHeight);
    RNAnimated.timing(analyzeSheetTranslateY, {
      toValue: 0,
      duration: 420,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [analyzeSheetTranslateY, windowHeight]);

  const closeAnalyzeSheet = useCallback(() => {
    RNAnimated.timing(analyzeSheetTranslateY, {
      toValue: windowHeight,
      duration: 320,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) {
        setIsAnalyzeSheetVisible(false);
        setAnalysisPhase('idle');
      }
    });
  }, [analyzeSheetTranslateY, windowHeight]);

  const takePhoto = async () => {
    if (photosRemaining <= 0) {
      Alert.alert('Limit Reached', 'You have reached your photo limit. Upgrade to Pro for more!');
      return;
    }

    if (!cameraRef.current) return;

    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.8,
      });
      if (photo?.uri) {
        setImageUri(photo.uri);
      }
    } catch (error) {
      console.error('Camera error:', error);
      Alert.alert('Error', 'Failed to take photo. Please try again.');
    }
  };

  const pickImage = async () => {
    if (photosRemaining <= 0) {
      Alert.alert('Limit Reached', 'You have reached your photo limit. Upgrade to Pro for more!');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
    });

    if (!result.canceled) {
      setImageUri(result.assets[0].uri);
    }
  };

  const analyzeImage = async (uri: string) => {
    setIsAnalyzing(true);
    setAnalysisProgress(0.08);
    setAnalysisPhase('uploading');
    setAnalysisStepIndex(0);
    openAnalyzeSheet();
    try {
      const uploadInfo = await FileSystem.getInfoAsync(uri);
      const uploadTotalBytes = typeof uploadInfo.size === 'number' ? uploadInfo.size : null;

      // Extract extension robustly, handling query params and HEIC
      const uriWithoutQuery = uri.split('?')[0];
      const lastDotIndex = uriWithoutQuery.lastIndexOf('.');
      const rawExtension = lastDotIndex > 0 ? uriWithoutQuery.slice(lastDotIndex + 1).toLowerCase() : 'jpg';
      const extension = rawExtension === 'png' ? 'png' : 'jpg';
      const contentType = extension === 'png' ? 'image/png' : 'image/jpeg';
      const formData = new FormData();
      formData.append('image', {
        uri,
        name: `meal.${extension}`,
        type: contentType,
      } as any);

      const response = await api.analyzeFood(formData, {
        onUploadProgress: (progressEvent) => {
          const total = Number(progressEvent?.total);
          const loaded = Number(progressEvent?.loaded);
          const totalBytes = Number.isFinite(total) && total > 0 ? total : uploadTotalBytes;
          if (!Number.isFinite(loaded) || !Number.isFinite(totalBytes) || totalBytes <= 0) {
            return;
          }
          const ratio = Math.min(loaded / totalBytes, 1);
          setAnalysisProgress((prev) => Math.max(prev, ratio * 0.6));
          if (ratio >= 1) {
            setAnalysisPhase((prev) => (prev === 'uploading' ? 'analyzing' : prev));
            setAnalysisStepIndex(1);
          }
        },
      });

      if (response.success && response.data) {
        setAnalysisResult(response.data);
        setAnalysisPhase('finalizing');
        setAnalysisProgress((prev) => Math.max(prev, 0.9));
        setTimeout(() => {
          setAnalysisProgress(1);
          closeAnalyzeSheet();
        }, 200);
      } else {
        throw new Error(response.error || 'Failed to analyze image');
      }
    } catch (error: any) {
      console.error('Food analysis error:', error);
      Alert.alert(
        'Analysis Failed',
        error.response?.data?.message || error.message || 'Could not analyze the food image. Please try again.',
        [{ text: 'OK', onPress: () => { setImageUri(null); } }]
      );
      closeAnalyzeSheet();
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleRetake = () => {
    setImageUri(null);
    setAnalysisResult(null);
  };

  const handleConfirmMeal = async (mealData: any) => {
    try {
      const response = await api.saveMeal(
        {
          ...mealData,
          logged_at: new Date().toISOString(),
          timezone_offset_minutes: new Date().getTimezoneOffset(),
        },
        { imageUri: imageUri || undefined }
      );
      if (!response?.queued) {
        await refreshUsage(true);
      }
      api.clearCache();
      const toastMessage = response?.queued
        ? 'Saved offline. We will sync once you are back online.'
        : 'Meal logged successfully!';
      navigation.navigate('Home' as never, { toast: toastMessage } as never);
      setImageUri(null);
      setAnalysisResult(null);
    } catch (error: any) {
      console.error('Save meal error:', error);
      const serverMessage = error?.response?.data?.message || error?.response?.data?.error;
      Alert.alert(
        'Error',
        serverMessage || 'Failed to save meal. Please try again.'
      );
    }
  };

  const analysisPercent = Math.min(100, Math.max(0, Math.round(analysisProgress * 100)));

  const analyzeSheet = (
    <Modal
      visible={isAnalyzeSheetVisible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={() => {}}
    >
      <RNAnimated.View
        style={[
          styles.analyzeSheetWrapper,
          { height: windowHeight, transform: [{ translateY: analyzeSheetTranslateY }] },
        ]}
      >
        <LinearGradient
          colors={analyzeGradient}
          start={{ x: 0.15, y: 0 }}
          end={{ x: 0.85, y: 1 }}
          style={styles.analyzeSheetBackground}
        >
          <View
            style={[
              styles.analyzeSheetContent,
              { paddingTop: insets.top + 36, paddingBottom: insets.bottom + 40 },
            ]}
          >
            <View style={styles.analyzeHeader}>
              <Text style={styles.analyzeTitle}>Analyzing</Text>
              <ActivityIndicator size="small" color={analyzeText} />
            </View>
            <Text style={styles.analyzeSubtitle}>
              Hang tight. Your meal is getting the VIP treatment.
            </Text>

            <View style={styles.analyzeProgressCard}>
              <View style={styles.analyzeProgressRow}>
                <Text style={styles.analyzeProgressLabel}>Progress</Text>
                <Text style={styles.analyzeProgressValue}>{analysisPercent}%</Text>
              </View>
              <View style={styles.analyzeProgressTrack}>
                <View style={[styles.analyzeProgressFill, { width: `${analysisPercent}%` }]} />
              </View>
            </View>

            <View style={styles.analyzeStepSingle}>
              <RNAnimated.Text style={[styles.analyzeStepTextSingle, { opacity: analyzeStepOpacity }]}>
                {ANALYSIS_STEPS[analysisStepIndex]}
              </RNAnimated.Text>
            </View>
          </View>
        </LinearGradient>
      </RNAnimated.View>
    </Modal>
  );

  // Show meal confirmation screen if we have analysis results
  if (imageUri && analysisResult && !isAnalyzing) {
    return (
      <>
        <MealConfirmationScreen
          imageUri={imageUri}
          analysisResult={analysisResult}
          onRetake={handleRetake}
          onConfirm={handleConfirmMeal}
          initialMealType={initialMealType}
        />
        {analyzeSheet}
      </>
    );
  }

  if (imageUri && !analysisResult) {
    return (
      <>
        <View style={[styles.previewContainer, { backgroundColor: previewBackground }]}>
          <View style={styles.previewStage}>
            <View style={[styles.previewFrame, { backgroundColor: previewFrameSurface, borderColor: previewFrameBorder }]}>
              <Image source={{ uri: imageUri }} style={styles.previewImage} />
            </View>
          </View>
          <View style={[styles.previewTopBar, { paddingTop: insets.top + 12 }]}>
            <IconButton
              icon="close"
              iconColor={previewTitleColor}
              size={26}
              onPress={() => {
                haptics.tap();
                handleRetake();
              }}
              style={styles.topBarButton}
            />
            <Text style={[styles.previewTitle, { color: previewTitleColor }]}>Review</Text>
            <View style={styles.previewTopBarSpacer} />
          </View>
          <View style={[styles.previewActions, { backgroundColor: previewActionsBackground }]}>
            <Pressable
              style={({ pressed }) => [
                styles.previewButton,
                styles.retakeButton,
                { borderColor: previewTitleColor },
                pressed && styles.previewButtonPressed,
              ]}
              onPress={() => {
                if (isAnalyzing) return;
                haptics.tap();
                handleRetake();
              }}
            >
              <Text style={[styles.previewButtonText, { color: previewTitleColor }]}>Retake</Text>
            </Pressable>
            <Pressable
              style={({ pressed }) => [
                styles.previewButton,
                styles.analyzeButton,
                { backgroundColor: buttonColor },
                pressed && styles.previewButtonPressed,
              ]}
              onPress={() => {
                if (isAnalyzing) return;
                haptics.tap();
                analyzeImage(imageUri);
              }}
            >
              <Text style={[styles.analyzeButtonText, { color: buttonTextColor }]}>
                {isAnalyzing ? 'Analyzing...' : 'Analyze Meal'}
              </Text>
            </Pressable>
          </View>
        </View>
        {analyzeSheet}
      </>
    );
  }

  // Request camera permission if not granted
  if (!permission) {
    return (
      <View style={[styles.container, { backgroundColor: '#000' }]}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={[styles.permissionContainer, { backgroundColor: theme.colors.background }]}>
        <Text variant="titleLarge" style={[styles.permissionText, { color: theme.colors.onBackground }]}>
          Camera Permission Required
        </Text>
        <Text variant="bodyMedium" style={[styles.permissionSubtext, { color: theme.colors.onSurfaceVariant }]}>
          We need camera access to scan your meals
        </Text>
        <TouchableOpacity
          style={[styles.permissionButton, { backgroundColor: theme.colors.primary }]}
          onPress={requestPermission}
        >
          <Text style={styles.permissionButtonText}>Grant Permission</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Camera View */}
      {isFocused && (
        <CameraView
          ref={cameraRef}
          style={styles.camera}
          facing={facing}
          flash={flashEnabled ? 'on' : 'off'}
        >
          {/* Top App Bar */}
          <View style={[styles.topBar, { paddingTop: insets.top + 12 }]}>
            <IconButton
              icon="close"
              iconColor="#FFFFFF"
              size={28}
              onPress={() => navigation.navigate('Home' as never)}
              style={styles.topBarButton}
            />
            <Text style={styles.title}>Log Meal</Text>
            <IconButton
              icon={flashEnabled ? 'flash' : 'flash-off'}
              iconColor="#FFFFFF"
              size={28}
              onPress={toggleFlash}
              style={styles.topBarButton}
            />
          </View>

          {/* Spacer to push controls to bottom */}
          <View style={styles.spacer} />

          {/* Bottom Controls */}
          <View style={[styles.bottomControls, { paddingBottom: Math.max(insets.bottom, 24) }]}>
            {/* Photos remaining indicator */}
            <View style={styles.photosRemainingContainer}>
              <Text style={styles.photosRemainingText}>
                {photosRemaining} {isFree ? 'this week' : 'today'}
              </Text>
              {resetLabel ? (
                <Text style={styles.photosResetText}>
                  Resets {resetLabel}
                </Text>
              ) : null}
              {isFree ? (
                <TouchableOpacity onPress={handleUpgrade} style={styles.upgradeCta}>
                  <Text style={styles.upgradeCtaText}>Upgrade for more</Text>
                </TouchableOpacity>
              ) : null}
            </View>

            {/* Camera Controls */}
            <View style={styles.controlsRow}>
              {/* Gallery Button */}
              <TouchableOpacity
                style={styles.galleryButton}
                onPress={pickImage}
                activeOpacity={0.7}
              >
                <IconButton
                  icon="image"
                  iconColor="#FFFFFF"
                  size={24}
                />
              </TouchableOpacity>

              {/* Shutter Button */}
              <TouchableOpacity
                style={styles.shutterButton}
                onPress={takePhoto}
                activeOpacity={0.8}
              >
                <View style={styles.shutterInner} />
              </TouchableOpacity>

              {/* Flip Camera Button */}
              <TouchableOpacity
                style={styles.flipButton}
                onPress={toggleCameraFacing}
                activeOpacity={0.7}
              >
                <IconButton
                  icon="camera-flip"
                  iconColor="#FFFFFF"
                  size={24}
                />
              </TouchableOpacity>
            </View>
          </View>

        </CameraView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  camera: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
  },
  topBarButton: {
    margin: 0,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  spacer: {
    flex: 1,
  },
  bottomControls: {
    paddingTop: 16,
  },
  photosRemainingContainer: {
    alignItems: 'center',
    marginBottom: 16,
  },
  photosRemainingText: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 12,
  },
  photosResetText: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 11,
    marginTop: 4,
  },
  upgradeCta: {
    marginTop: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.4)',
  },
  upgradeCtaText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 48,
  },
  galleryButton: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  shutterButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 4,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  shutterInner: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#FFFFFF',
  },
  flipButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  previewContainer: {
    flex: 1,
    position: 'relative',
  },
  previewStage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingTop: 110,
    paddingBottom: 140,
  },
  previewFrame: {
    width: '100%',
    maxWidth: 360,
    aspectRatio: 3 / 4,
    borderRadius: 22,
    borderWidth: 1,
    overflow: 'hidden',
  },
  previewImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  previewTopBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingTop: 50,
    paddingHorizontal: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  previewTitle: {
    flex: 1,
    textAlign: 'center',
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  previewTopBarSpacer: {
    width: 44,
  },
  previewActions: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 24,
    paddingVertical: 24,
  },
  previewButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  retakeButton: {
    borderWidth: 1,
    backgroundColor: 'transparent',
  },
  analyzeButton: {
    backgroundColor: '#13c8ec',
  },
  previewButtonText: {
    fontWeight: '600',
  },
  analyzeButtonText: {
    fontWeight: '700',
  },
  previewButtonPressed: {
    transform: [{ scale: 0.97 }],
  },
  analyzeSheetWrapper: {
    flex: 1,
    justifyContent: 'flex-end',
    width: '100%',
  },
  analyzeSheetBackground: {
    flex: 1,
  },
  analyzeSheetContent: {
    flex: 1,
    paddingHorizontal: 24,
    paddingBottom: 40,
    gap: 20,
  },
  analyzeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  analyzeTitle: {
    fontSize: 32,
    fontFamily: 'Outfit_700Bold',
    color: '#F8F7FF',
  },
  analyzeSubtitle: {
    fontSize: 15,
    fontFamily: 'Outfit_400Regular',
    color: 'rgba(248, 247, 255, 0.75)',
  },
  analyzeProgressCard: {
    padding: 16,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  analyzeProgressRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  analyzeProgressLabel: {
    fontSize: 12,
    fontFamily: 'Outfit_600SemiBold',
    color: 'rgba(248, 247, 255, 0.8)',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  analyzeProgressValue: {
    fontSize: 16,
    fontFamily: 'Outfit_700Bold',
    color: '#F8F7FF',
  },
  analyzeProgressTrack: {
    height: 10,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    overflow: 'hidden',
  },
  analyzeProgressFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: '#9AA3FF',
  },
  analyzeStepSingle: {
    minHeight: 28,
    justifyContent: 'center',
  },
  analyzeStepTextSingle: {
    fontSize: 16,
    fontFamily: 'Outfit_500Medium',
    color: 'rgba(248, 247, 255, 0.85)',
  },
  permissionContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  permissionText: {
    textAlign: 'center',
    marginBottom: 8,
  },
  permissionSubtext: {
    textAlign: 'center',
    marginBottom: 24,
  },
  permissionButton: {
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 12,
  },
  permissionButtonText: {
    color: '#000000',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
