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
const DEFAULT_PREVIEW_ASPECT = 3 / 4;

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
  const [previewAspectRatio, setPreviewAspectRatio] = useState(DEFAULT_PREVIEW_ASPECT);
  const cameraRef = useRef<CameraView>(null);
  const isFocused = useIsFocused();
  const insets = useSafeAreaInsets();
  const openUpgrade = useUpgradeNavigation();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const analyzeSheetTranslateY = useRef(new RNAnimated.Value(windowHeight)).current;
  const analyzeStepOpacity = useRef(new RNAnimated.Value(1)).current;
  const shutterScale = useRef(new RNAnimated.Value(1)).current;
  const [previewSource, setPreviewSource] = useState<'camera' | 'library' | null>(null);
  const [topBarHeight, setTopBarHeight] = useState(0);
  const [bottomControlsHeight, setBottomControlsHeight] = useState(0);
  const [isBarcodeMode, setIsBarcodeMode] = useState(false);
  const [isLookingUpBarcode, setIsLookingUpBarcode] = useState(false);
  const [lastScannedBarcode, setLastScannedBarcode] = useState<string | null>(null);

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
  const analyzeGradient: readonly [string, string, ...string[]] = ['#4B19F2', '#2B0D9D', '#240A86'];
  const analyzeText = '#F8F7FF';

  const toggleFlash = () => {
    setFlashEnabled(!flashEnabled);
  };

  const toggleCameraFacing = () => {
    setFacing(current => (current === 'back' ? 'front' : 'back'));
  };

  const viewfinderAspectRatio = React.useMemo(() => {
    const visibleHeight = windowHeight - topBarHeight - bottomControlsHeight;
    if (!windowWidth || visibleHeight <= 0) return DEFAULT_PREVIEW_ASPECT;
    return windowWidth / visibleHeight;
  }, [windowHeight, windowWidth, topBarHeight, bottomControlsHeight]);

  const updatePreviewAspectRatio = useCallback((uri?: string | null, width?: number, height?: number) => {
    if (width && height) {
      setPreviewAspectRatio(width / height);
      return;
    }
    if (!uri) return;
    Image.getSize(
      uri,
      (w, h) => {
        if (w && h) setPreviewAspectRatio(w / h);
      },
      () => {}
    );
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

  useEffect(() => {
    if (!isAnalyzeSheetVisible) {
      analyzeSheetTranslateY.setValue(windowHeight);
      analyzeStepOpacity.setValue(1);
    }
  }, [analyzeStepOpacity, analyzeSheetTranslateY, isAnalyzeSheetVisible, windowHeight]);

  useEffect(() => {
    if (!imageUri) {
      setPreviewAspectRatio(DEFAULT_PREVIEW_ASPECT);
      setPreviewSource(null);
    }
  }, [imageUri]);

  useEffect(() => {
    if (previewSource === 'camera') {
      setPreviewAspectRatio(viewfinderAspectRatio);
    }
  }, [previewSource, viewfinderAspectRatio]);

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
        setPreviewSource('camera');
        setImageUri(photo.uri);
        setPreviewAspectRatio(viewfinderAspectRatio);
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
      const asset = result.assets[0];
      setPreviewSource('library');
      setImageUri(asset.uri);
      updatePreviewAspectRatio(asset.uri, asset.width, asset.height);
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
      const uploadTotalBytes = uploadInfo.exists && typeof uploadInfo.size === 'number' ? uploadInfo.size : null;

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

  const handleBarcodeScanned = async (result: { type: string; data: string }) => {
    // Prevent duplicate scans
    if (isLookingUpBarcode || result.data === lastScannedBarcode) {
      return;
    }

    haptics.tap();
    setLastScannedBarcode(result.data);
    setIsLookingUpBarcode(true);

    try {
      const response = await api.lookupBarcode(result.data);

      if (response.success && response.found && response.data) {
        // Product found - go to confirmation screen
        setAnalysisResult({
          food_name: response.data.food_name,
          calories: response.data.calories,
          protein_g: response.data.protein_g,
          carbs_g: response.data.carbs_g,
          fat_g: response.data.fat_g,
          confidence: response.data.confidence,
          ingredients: [],
          source: 'barcode',
          barcode: result.data,
          brand: response.data.brand,
          serving_size: response.data.serving_size,
        });
        setImageUri(response.data.image_url || null);
        setIsBarcodeMode(false);
      } else {
        // Product not found - offer photo fallback
        Alert.alert(
          'Product Not Found',
          'This product is not in our database. Would you like to take a photo instead?',
          [
            {
              text: 'Cancel',
              style: 'cancel',
              onPress: () => {
                setLastScannedBarcode(null);
              },
            },
            {
              text: 'Take Photo',
              onPress: () => {
                setIsBarcodeMode(false);
                setLastScannedBarcode(null);
              },
            },
          ]
        );
      }
    } catch (error) {
      console.error('Barcode lookup error:', error);
      Alert.alert('Error', 'Failed to look up product. Please try again.');
      setLastScannedBarcode(null);
    } finally {
      setIsLookingUpBarcode(false);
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
              { paddingTop: insets.top + 60, paddingBottom: insets.bottom + 40 },
            ]}
          >
            <View style={styles.analyzeCenter}>
              <View style={styles.analyzeIconWrap}>
                <IconButton
                  icon="silverware-fork-knife"
                  size={40}
                  iconColor="rgba(255,255,255,0.9)"
                  style={{ margin: 0 }}
                />
              </View>

              <Text style={styles.analyzeTitle}>Analyzing Your Meal</Text>

              <View style={styles.analyzeProgressContainer}>
                <View style={styles.analyzeProgressTrack}>
                  <View style={[styles.analyzeProgressFill, { width: `${analysisPercent}%` }]} />
                </View>
                <Text style={styles.analyzeProgressValue}>{analysisPercent}%</Text>
              </View>

              <RNAnimated.Text style={[styles.analyzeStepText, { opacity: analyzeStepOpacity }]}>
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
            <View
              style={[
                styles.previewFrame,
                { backgroundColor: previewFrameSurface, borderColor: previewFrameBorder, aspectRatio: previewAspectRatio },
              ]}
            >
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
        <View style={[styles.permissionIconWrap, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)' }]}>
          <IconButton
            icon="camera"
            size={48}
            iconColor={isDark ? 'rgba(255,255,255,0.7)' : 'rgba(0,0,0,0.6)'}
            style={{ margin: 0 }}
          />
        </View>
        <Text variant="headlineSmall" style={[styles.permissionTitle, { color: theme.colors.onBackground }]}>
          Camera Access
        </Text>
        <Text variant="bodyMedium" style={[styles.permissionSubtext, { color: theme.colors.onSurfaceVariant }]}>
          Allow camera access to snap photos of your meals for instant nutrition tracking
        </Text>
        <TouchableOpacity
          style={[styles.permissionButton, { backgroundColor: isDark ? '#FFFFFF' : '#1A1A1A' }]}
          onPress={requestPermission}
          activeOpacity={0.8}
        >
          <Text style={[styles.permissionButtonText, { color: isDark ? '#1A1A1A' : '#FFFFFF' }]}>
            Enable Camera
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.permissionSkipButton}
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
        >
          <Text style={[styles.permissionSkipText, { color: theme.colors.onSurfaceVariant }]}>
            Maybe Later
          </Text>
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
          barcodeScannerSettings={isBarcodeMode ? {
            barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e'],
          } : undefined}
          onBarcodeScanned={isBarcodeMode ? handleBarcodeScanned : undefined}
        >
          {/* Barcode Scan Overlay */}
          {isBarcodeMode && (
            <View style={styles.barcodeScanOverlay} pointerEvents="none">
              <View style={styles.barcodeScanFrame}>
                <View style={styles.barcodeScanCorner} />
                <View style={[styles.barcodeScanCorner, styles.barcodeScanCornerTopRight]} />
                <View style={[styles.barcodeScanCorner, styles.barcodeScanCornerBottomLeft]} />
                <View style={[styles.barcodeScanCorner, styles.barcodeScanCornerBottomRight]} />
              </View>
              <Text style={styles.barcodeScanText}>
                {isLookingUpBarcode ? 'Looking up product...' : 'Point camera at barcode'}
              </Text>
              {isLookingUpBarcode && (
                <ActivityIndicator color="#FFFFFF" style={styles.barcodeLoader} />
              )}
            </View>
          )}

          {/* Top App Bar */}
          <View
            style={[styles.topBar, { paddingTop: insets.top + 12 }]}
            onLayout={(event) => setTopBarHeight(event.nativeEvent.layout.height)}
          >
            <TouchableOpacity
              style={[
                styles.barcodeButton,
                isBarcodeMode && styles.barcodeButtonActive,
              ]}
              onPress={() => {
                haptics.tap();
                setIsBarcodeMode(!isBarcodeMode);
                setIsLookingUpBarcode(false);
                setLastScannedBarcode(null);
              }}
              activeOpacity={0.7}
            >
              <IconButton
                icon="barcode-scan"
                iconColor={isBarcodeMode ? '#4B19F2' : '#FFFFFF'}
                size={24}
                style={{ margin: 0 }}
              />
            </TouchableOpacity>
            <Text style={styles.topBarCenterText}>
              {photosRemaining} {isFree ? 'this week' : 'today'}
            </Text>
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
          <View
            style={[styles.bottomControls, { paddingBottom: Math.max(insets.bottom, 24) }]}
            onLayout={(event) => setBottomControlsHeight(event.nativeEvent.layout.height)}
          >
            {/* Camera Controls */}
            <View style={styles.controlsRow}>
              <View style={styles.controlsSide}>
                <TouchableOpacity
                  style={styles.closeButton}
                  onPress={() => navigation.navigate('Home' as never)}
                  activeOpacity={0.7}
                >
                  <IconButton icon="close" iconColor="#FFFFFF" size={28} />
                </TouchableOpacity>
              </View>

              <View style={styles.controlsCenterRow}>
                <TouchableOpacity
                  style={styles.galleryButton}
                  onPress={pickImage}
                  activeOpacity={0.7}
                >
                  <IconButton icon="image" iconColor="#FFFFFF" size={26} />
                </TouchableOpacity>
              </View>

              <View style={styles.controlsSideRight}>
                {/* Flip Camera Button */}
                <TouchableOpacity
                  style={styles.flipButton}
                  onPress={toggleCameraFacing}
                  activeOpacity={0.7}
                >
                  <IconButton icon="camera-flip" iconColor="#FFFFFF" size={28} />
                </TouchableOpacity>
              </View>
            </View>
            {/* Shutter Button */}
            <RNAnimated.View style={[styles.shutterWrap, { transform: [{ scale: shutterScale }] }]}>
              <TouchableOpacity
                style={styles.shutterButton}
                onPress={takePhoto}
                onPressIn={() => {
                  RNAnimated.spring(shutterScale, {
                    toValue: 0.94,
                    speed: 40,
                    bounciness: 0,
                    useNativeDriver: true,
                  }).start();
                }}
                onPressOut={() => {
                  RNAnimated.spring(shutterScale, {
                    toValue: 1,
                    speed: 30,
                    bounciness: 6,
                    useNativeDriver: true,
                  }).start();
                }}
                activeOpacity={0.9}
              >
                <View style={styles.shutterInner} />
              </TouchableOpacity>
            </RNAnimated.View>
            {/* Photos remaining indicator */}
            <View style={styles.photosRemainingContainer}>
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
    paddingHorizontal: 12,
    paddingBottom: 8,
    backgroundColor: '#000',
  },
  topBarButton: {
    margin: 0,
  },
  topBarSide: {
    width: 44,
  },
  topBarCenterText: {
    textAlign: 'center',
    color: 'rgba(255,255,255,0.8)',
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: 0.3,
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
    minHeight: 212,
    paddingTop: 0,
    paddingHorizontal: 32,
    paddingBottom: 12,
    backgroundColor: '#000',
    justifyContent: 'flex-end',
    position: 'relative',
  },
  photosRemainingContainer: {
    position: 'absolute',
    top: 98,
    left: 0,
    right: 0,
    alignItems: 'center',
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
    justifyContent: 'space-between',
    marginTop: 0,
  },
  controlsSide: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  controlsCenterRow: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  controlsSideRight: {
    flex: 1,
    alignItems: 'flex-end',
  },
  shutterWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 8,
    alignItems: 'center',
  },
  closeButton: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  galleryButton: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  shutterButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 3,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#000000',
  },
  shutterInner: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#FFFFFF',
  },
  flipButton: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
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
    paddingHorizontal: 32,
    paddingBottom: 40,
    justifyContent: 'center',
  },
  analyzeCenter: {
    alignItems: 'center',
    gap: 24,
  },
  analyzeIconWrap: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  analyzeTitle: {
    fontSize: 24,
    fontFamily: 'Outfit_600SemiBold',
    color: '#F8F7FF',
    textAlign: 'center',
  },
  analyzeProgressContainer: {
    width: '100%',
    alignItems: 'center',
    gap: 12,
    marginTop: 8,
  },
  analyzeProgressTrack: {
    width: '100%',
    height: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    overflow: 'hidden',
  },
  analyzeProgressFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
  },
  analyzeProgressValue: {
    fontSize: 14,
    fontFamily: 'Outfit_500Medium',
    color: 'rgba(248, 247, 255, 0.6)',
  },
  analyzeStepText: {
    fontSize: 16,
    fontFamily: 'Outfit_500Medium',
    color: 'rgba(248, 247, 255, 0.75)',
    textAlign: 'center',
    marginTop: 8,
  },
  permissionContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  permissionIconWrap: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  permissionTitle: {
    textAlign: 'center',
    marginBottom: 12,
    fontFamily: 'Outfit_600SemiBold',
  },
  permissionSubtext: {
    textAlign: 'center',
    marginBottom: 32,
    paddingHorizontal: 16,
    lineHeight: 22,
    opacity: 0.7,
  },
  permissionButton: {
    paddingHorizontal: 48,
    paddingVertical: 16,
    borderRadius: 14,
    minWidth: 200,
    alignItems: 'center',
  },
  permissionButtonText: {
    fontSize: 16,
    fontFamily: 'Outfit_600SemiBold',
  },
  permissionSkipButton: {
    marginTop: 16,
    paddingVertical: 12,
    paddingHorizontal: 24,
  },
  permissionSkipText: {
    fontSize: 14,
    fontFamily: 'Outfit_500Medium',
  },
  barcodeButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  barcodeButtonActive: {
    backgroundColor: 'rgba(255,255,255,0.95)',
  },
  barcodeScanOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.4)',
    zIndex: 10,
  },
  barcodeScanFrame: {
    width: 280,
    height: 160,
    position: 'relative',
  },
  barcodeScanCorner: {
    position: 'absolute',
    width: 32,
    height: 32,
    borderColor: '#FFFFFF',
    borderLeftWidth: 3,
    borderTopWidth: 3,
    top: 0,
    left: 0,
  },
  barcodeScanCornerTopRight: {
    left: undefined,
    right: 0,
    borderLeftWidth: 0,
    borderRightWidth: 3,
  },
  barcodeScanCornerBottomLeft: {
    top: undefined,
    bottom: 0,
    borderTopWidth: 0,
    borderBottomWidth: 3,
  },
  barcodeScanCornerBottomRight: {
    top: undefined,
    left: undefined,
    bottom: 0,
    right: 0,
    borderLeftWidth: 0,
    borderTopWidth: 0,
    borderRightWidth: 3,
    borderBottomWidth: 3,
  },
  barcodeScanText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    marginTop: 24,
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  barcodeLoader: {
    marginTop: 16,
  },
});
