import React, { useState, useRef } from 'react';
import { View, StyleSheet, Image, Alert, TouchableOpacity, Dimensions } from 'react-native';
import { Text, ActivityIndicator, IconButton } from 'react-native-paper';
import { CameraView, useCameraPermissions, CameraType } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { File } from 'expo-file-system';
import * as FileSystem from 'expo-file-system/legacy';
import { fromByteArray } from 'base64-js';
import { useNavigation } from '@react-navigation/native';
import { useUser } from '../../context/UserContext';
import { useTheme } from '../../context/ThemeContext';
import { RATE_LIMITS } from '../../config/constants';
import { api } from '../../services/api';
import MealConfirmationScreen from './MealConfirmationScreen';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

export default function FoodTrackingScreen() {
  const navigation = useNavigation();
  const { user, usage, refreshUsage } = useUser();
  const { theme, isDark } = useTheme();
  const [permission, requestPermission] = useCameraPermissions();
  const [facing, setFacing] = useState<CameraType>('back');
  const [flashEnabled, setFlashEnabled] = useState(false);
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<any>(null);
  const cameraRef = useRef<CameraView>(null);

  const isFree = user?.tier === 'free';
  const photosRemaining = isFree
    ? RATE_LIMITS.free.photos_per_week - usage.photos_this_week
    : RATE_LIMITS.pro.photos_per_day - usage.photos_today;

  const toggleFlash = () => {
    setFlashEnabled(!flashEnabled);
  };

  const toggleCameraFacing = () => {
    setFacing(current => (current === 'back' ? 'front' : 'back'));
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
        analyzeImage(photo.uri);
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
      analyzeImage(result.assets[0].uri);
    }
  };

  const analyzeImage = async (uri: string) => {
    setIsAnalyzing(true);
    try {
      const file = new File(uri);
      const buffer = await file.arrayBuffer();
      const base64 = fromByteArray(new Uint8Array(buffer));

      const response = await api.analyzeFood(base64);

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

  const uploadImage = async (uri: string) => {
    const extension = uri.split('.').pop()?.toLowerCase() || 'jpg';
    const contentType = extension === 'png' ? 'image/png' : 'image/jpeg';
    const uploadResponse = await api.getFoodUploadUrl(contentType, extension);

    if (!uploadResponse?.success || !uploadResponse.upload_url || !uploadResponse.file_url) {
      throw new Error(uploadResponse?.error || 'Failed to get upload URL');
    }

    const uploadResult = await FileSystem.uploadAsync(
      uploadResponse.upload_url,
      uri,
      {
        httpMethod: 'PUT',
        headers: { 'Content-Type': contentType },
        uploadType: FileSystem.FileSystemUploadType.BINARY_CONTENT,
      }
    );

    if (uploadResult.status < 200 || uploadResult.status >= 300) {
      throw new Error('Image upload failed');
    }

    return uploadResponse.file_url as string;
  };

  const handleRetake = () => {
    setImageUri(null);
    setAnalysisResult(null);
  };

  const handleConfirmMeal = async (mealData: any) => {
    try {
      const imageUrl = imageUri ? await uploadImage(imageUri) : null;
      await api.saveMeal({
        ...mealData,
        image_url: imageUrl,
        logged_at: new Date().toISOString(),
      });
      await refreshUsage();
      Alert.alert('Success', 'Meal logged successfully!');
      setImageUri(null);
      setAnalysisResult(null);
    } catch (error: any) {
      console.error('Save meal error:', error);
      Alert.alert(
        'Error',
        error.response?.data?.message || 'Failed to save meal. Please try again.'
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
      />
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
      <CameraView
        ref={cameraRef}
        style={styles.camera}
        facing={facing}
        flash={flashEnabled ? 'on' : 'off'}
      >
        {/* Gradient overlays for better UI visibility */}
        <View style={styles.topGradient} />
        <View style={styles.bottomGradient} />

        {/* Top App Bar */}
        <View style={styles.topBar}>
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

        {/* Scanning Frame */}
        <View style={styles.scannerContainer}>
          <View style={styles.scannerFrame}>
            {/* Corner accents */}
            <View style={[styles.corner, styles.cornerTopLeft, { borderColor: theme.colors.primary }]} />
            <View style={[styles.corner, styles.cornerTopRight, { borderColor: theme.colors.primary }]} />
            <View style={[styles.corner, styles.cornerBottomLeft, { borderColor: theme.colors.primary }]} />
            <View style={[styles.corner, styles.cornerBottomRight, { borderColor: theme.colors.primary }]} />

            {/* Scanning line */}
            <View style={[styles.scanLine, { backgroundColor: theme.colors.primary }]} />
          </View>

          {/* Instruction text */}
          <View style={styles.instructionContainer}>
            <IconButton
              icon="crosshairs"
              iconColor={theme.colors.primary}
              size={16}
              style={styles.instructionIcon}
            />
            <Text style={styles.instructionText}>Point at your food</Text>
          </View>
        </View>

        {/* Bottom Controls */}
        <View style={styles.bottomControls}>
          {/* Photos remaining indicator */}
          <View style={styles.photosRemainingContainer}>
            <Text style={styles.photosRemainingText}>
              {photosRemaining} {isFree ? 'this week' : 'today'}
            </Text>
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

        {/* Analyzing Overlay */}
        {isAnalyzing && (
          <View style={styles.analyzingOverlay}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
            <Text style={styles.analyzingText}>Analyzing your meal...</Text>
          </View>
        )}
      </CameraView>
    </View>
  );
}

const FRAME_SIZE = SCREEN_WIDTH * 0.85;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  camera: {
    flex: 1,
  },
  topGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 120,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  bottomGradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 200,
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  topBar: {
    position: 'absolute',
    top: 50,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    zIndex: 10,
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
  scannerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  scannerFrame: {
    width: FRAME_SIZE,
    height: FRAME_SIZE,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    position: 'relative',
  },
  corner: {
    position: 'absolute',
    width: 32,
    height: 32,
    borderWidth: 4,
  },
  cornerTopLeft: {
    top: -2,
    left: -2,
    borderRightWidth: 0,
    borderBottomWidth: 0,
    borderTopLeftRadius: 12,
  },
  cornerTopRight: {
    top: -2,
    right: -2,
    borderLeftWidth: 0,
    borderBottomWidth: 0,
    borderTopRightRadius: 12,
  },
  cornerBottomLeft: {
    bottom: -2,
    left: -2,
    borderRightWidth: 0,
    borderTopWidth: 0,
    borderBottomLeftRadius: 12,
  },
  cornerBottomRight: {
    bottom: -2,
    right: -2,
    borderLeftWidth: 0,
    borderTopWidth: 0,
    borderBottomRightRadius: 12,
  },
  scanLine: {
    position: 'absolute',
    top: '50%',
    left: 16,
    right: 16,
    height: 1,
    opacity: 0.5,
  },
  instructionContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 24,
    backgroundColor: 'rgba(0,0,0,0.4)',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 50,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  instructionIcon: {
    margin: 0,
    marginRight: 4,
  },
  instructionText: {
    color: '#FFFFFF',
    fontSize: 16,
  },
  bottomControls: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingBottom: 40,
    paddingTop: 16,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  photosRemainingContainer: {
    alignItems: 'center',
    marginBottom: 16,
  },
  photosRemainingText: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 12,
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
