import React, { useState, useRef } from 'react';
import { View, StyleSheet, Image, Alert, TouchableOpacity } from 'react-native';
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
  const cameraRef = useRef<CameraView>(null);
  const isFocused = useIsFocused();
  const insets = useSafeAreaInsets();
  const openUpgrade = useUpgradeNavigation();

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
    try {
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

      const response = await api.analyzeFood(formData);

      if (response.success && response.data) {
        setAnalysisResult(response.data);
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

  // Show meal confirmation screen if we have analysis results
  if (imageUri && analysisResult && !isAnalyzing) {
    return (
      <MealConfirmationScreen
        imageUri={imageUri}
        analysisResult={analysisResult}
        onRetake={handleRetake}
        onConfirm={handleConfirmMeal}
        initialMealType={initialMealType}
      />
    );
  }

  if (imageUri && !analysisResult) {
    return (
      <View style={styles.previewContainer}>
        <Image source={{ uri: imageUri }} style={styles.previewImage} />
        <View style={styles.previewTopBar}>
          <IconButton
            icon="close"
            iconColor="#FFFFFF"
            size={26}
            onPress={handleRetake}
            style={styles.topBarButton}
          />
          <Text style={styles.previewTitle}>Review</Text>
          <View style={styles.previewTopBarSpacer} />
        </View>
        <View style={styles.previewActions}>
          <TouchableOpacity
            style={[styles.previewButton, styles.retakeButton]}
            onPress={handleRetake}
            disabled={isAnalyzing}
          >
            <Text style={styles.previewButtonText}>Retake</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.previewButton, styles.analyzeButton, { backgroundColor: buttonColor }]}
            onPress={() => analyzeImage(imageUri)}
            disabled={isAnalyzing}
          >
            <Text style={[styles.analyzeButtonText, { color: buttonTextColor }]}>
              {isAnalyzing ? 'Analyzing...' : 'Analyze Meal'}
            </Text>
          </TouchableOpacity>
        </View>
        {isAnalyzing && (
          <View style={styles.analyzingOverlay}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
            <Text style={styles.analyzingText}>Analyzing your meal...</Text>
          </View>
        )}
      </View>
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
  analyzingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.8)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  analyzingText: {
    color: '#FFFFFF',
    fontSize: 18,
    marginTop: 16,
  },
  previewContainer: {
    flex: 1,
    backgroundColor: '#000000',
    position: 'relative',
  },
  previewImage: {
    ...StyleSheet.absoluteFillObject,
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
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  previewButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  retakeButton: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.5)',
    backgroundColor: 'transparent',
  },
  analyzeButton: {
    backgroundColor: '#13c8ec',
  },
  previewButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  analyzeButtonText: {
    color: '#000000',
    fontWeight: '700',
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
