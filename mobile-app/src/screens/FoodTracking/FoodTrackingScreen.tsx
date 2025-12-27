import React, { useState, useRef } from 'react';
import { View, StyleSheet, Image, Alert, TouchableOpacity, Dimensions } from 'react-native';
import { Text, ActivityIndicator, IconButton } from 'react-native-paper';
import { CameraView, useCameraPermissions, CameraType } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { File } from 'expo-file-system';
import * as FileSystem from 'expo-file-system/legacy';
import { fromByteArray } from 'base64-js';
import { useIsFocused, useNavigation } from '@react-navigation/native';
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
  const isFocused = useIsFocused();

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
        timezone_offset_minutes: new Date().getTimezoneOffset(),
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
            style={[styles.previewButton, styles.analyzeButton]}
            onPress={() => analyzeImage(imageUri)}
            disabled={isAnalyzing}
          >
            <Text style={styles.analyzeButtonText}>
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

          {/* Spacer to push controls to bottom */}
          <View style={styles.spacer} />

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
    paddingTop: 50,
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
    paddingBottom: 40,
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
