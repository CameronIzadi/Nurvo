import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Modal,
  Image,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Text } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { OnboardingStackParamList } from '../../navigation/OnboardingNavigator';
import { useTheme } from '../../context/ThemeContext';
import { useOnboarding } from '../../context/OnboardingContext';
import StepIndicator from '../../components/StepIndicator';
import { getOnboardingColors } from '../../config/onboardingTheme';
import { api } from '../../services/api';

const MODAL_HEIGHT = 340;

type BeforePhotoScreenProps = {
  navigation: NativeStackNavigationProp<OnboardingStackParamList, 'BeforePhoto'>;
};

const AnimatedPressable = Animated.createAnimatedComponent(TouchableOpacity);

export default function BeforePhotoScreen({ navigation }: BeforePhotoScreenProps) {
  const { theme } = useTheme();
  const onboardingColors = getOnboardingColors(theme);
  const { data, setField } = useOnboarding();
  const [modalVisible, setModalVisible] = useState(false);
  const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const modalTranslateY = useSharedValue(MODAL_HEIGHT);
  const backdropOpacity = useSharedValue(0);

  const openModal = () => {
    setModalVisible(true);
    modalTranslateY.value = withTiming(0, { duration: 300 });
    backdropOpacity.value = withTiming(1, { duration: 300 });
  };

  const closeModal = (callback?: () => void) => {
    modalTranslateY.value = withTiming(MODAL_HEIGHT, { duration: 300 });
    backdropOpacity.value = withTiming(0, { duration: 300 });
    setTimeout(() => {
      setModalVisible(false);
      if (callback) {
        // Small delay after modal unmounts to ensure clean state
        setTimeout(callback, 50);
      }
    }, 300);
  };

  const modalAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: modalTranslateY.value }],
  }));

  const backdropAnimatedStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value,
  }));

  const handleBack = () => {
    navigation.goBack();
  };

  const handleTakePhoto = () => {
    openModal();
  };

  const handleSkip = () => {
    navigation.navigate('ContactsSync');
  };

  const launchCamera = async () => {
    // Close modal first, then launch camera after it's fully closed
    closeModal(async () => {
      try {
        // Request camera permission
        const { status } = await ImagePicker.requestCameraPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert(
            'Camera Permission Required',
            'Please enable camera access in your device settings to take a progress photo.',
            [{ text: 'OK' }]
          );
          return;
        }

        // Launch camera
        const result = await ImagePicker.launchCameraAsync({
          mediaTypes: ['images'],
          allowsEditing: true,
          aspect: [3, 4],
          quality: 0.8,
        });

        if (!result.canceled && result.assets[0]) {
          setCapturedPhoto(result.assets[0].uri);
        }
      } catch (error) {
        console.error('Camera error:', error);
        Alert.alert('Error', 'Failed to open camera. Please try again.');
      }
    });
  };

  const handleRetake = async () => {
    setCapturedPhoto(null);
    try {
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [3, 4],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        setCapturedPhoto(result.assets[0].uri);
      }
    } catch (error) {
      console.error('Camera error:', error);
      Alert.alert('Error', 'Failed to open camera. Please try again.');
    }
  };

  const handleConfirmAndUpload = async () => {
    if (!capturedPhoto) return;

    setUploading(true);
    try {
      // Upload the photo as a "before" photo
      const result = await api.uploadProgressPhoto(capturedPhoto, 'before', data.weight_kg || undefined);

      // Store the URL in onboarding context
      setField('beforePhotoUri', result.file_url);

      // Navigate to next screen
      navigation.navigate('ContactsSync');
    } catch (error: any) {
      console.error('Failed to upload progress photo:', error);
      Alert.alert(
        'Upload Failed',
        'Failed to save your photo. Would you like to try again or skip for now?',
        [
          { text: 'Try Again', onPress: handleConfirmAndUpload },
          { text: 'Skip', onPress: () => navigation.navigate('ContactsSync') },
        ]
      );
    } finally {
      setUploading(false);
    }
  };

  // Button animations
  const primaryScale = useSharedValue(1);

  const primaryAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: primaryScale.value }],
  }));

  // If we have a captured photo, show the preview
  if (capturedPhoto) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: onboardingColors.background }]}>
        <StepIndicator
          currentStep={16}
          totalSteps={19}
          onBack={() => setCapturedPhoto(null)}
          showBackButton
        />

        <View style={styles.previewContent}>
          <Text variant="headlineSmall" style={[styles.previewTitle, { color: onboardingColors.text }]}>
            Looking good!
          </Text>

          <View style={styles.photoPreviewContainer}>
            <Image source={{ uri: capturedPhoto }} style={styles.photoPreview} />
          </View>

          <Text style={[styles.previewHint, { color: onboardingColors.textMuted }]}>
            This photo will be saved privately for your before/after comparison
          </Text>

          <View style={styles.previewButtons}>
            <TouchableOpacity
              style={[styles.primaryButton, { backgroundColor: onboardingColors.buttonEnabled }]}
              onPress={handleConfirmAndUpload}
              activeOpacity={0.8}
              disabled={uploading}
            >
              {uploading ? (
                <ActivityIndicator color={onboardingColors.buttonTextEnabled} />
              ) : (
                <Text style={[styles.primaryButtonText, { color: onboardingColors.buttonTextEnabled }]}>
                  Save & Continue
                </Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.retakeButton}
              onPress={handleRetake}
              activeOpacity={0.7}
              disabled={uploading}
            >
              <MaterialCommunityIcons
                name="camera-retake"
                size={20}
                color={onboardingColors.textMuted}
              />
              <Text style={[styles.retakeButtonText, { color: onboardingColors.textMuted }]}>
                Retake Photo
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: onboardingColors.background }]}>
      <StepIndicator
        currentStep={16}
        totalSteps={19}
        onBack={handleBack}
        showBackButton
      />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.iconContainer}>
          <View style={[styles.cameraIcon, { backgroundColor: onboardingColors.surface }]}>
            <MaterialCommunityIcons
              name="camera"
              size={64}
              color={onboardingColors.accent}
            />
          </View>
        </View>

        <View style={styles.header}>
          <Text variant="displaySmall" style={[styles.title, { color: onboardingColors.text }]}>
            Capture your starting point
          </Text>
          <Text variant="bodyLarge" style={[styles.subtitle, { color: onboardingColors.textMuted }]}>
            Take a photo to track your visual progress over time
          </Text>
        </View>

        <View style={styles.spacer} />

        <View style={styles.buttonContainer}>
          <AnimatedPressable
            style={[styles.primaryButton, { backgroundColor: onboardingColors.buttonEnabled }, primaryAnimatedStyle]}
            onPress={handleTakePhoto}
            onPressIn={() => { primaryScale.value = withSpring(0.97, { damping: 15, stiffness: 400 }); }}
            onPressOut={() => { primaryScale.value = withSpring(1, { damping: 15, stiffness: 400 }); }}
            activeOpacity={0.8}
          >
            <MaterialCommunityIcons
              name="camera"
              size={24}
              color={onboardingColors.buttonTextEnabled}
              style={styles.buttonIcon}
            />
            <Text style={[styles.primaryButtonText, { color: onboardingColors.buttonTextEnabled }]}>
              Take Photo
            </Text>
          </AnimatedPressable>

          <TouchableOpacity
            style={styles.skipButton}
            onPress={handleSkip}
            activeOpacity={0.7}
          >
            <Text style={[styles.skipButtonText, { color: onboardingColors.textMuted }]}>
              Skip for now
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Animated Bottom Sheet Modal - Tips before taking photo */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="none"
        onRequestClose={closeModal}
      >
        <View style={styles.modalContainer}>
          <Animated.View style={[styles.modalBackdrop, backdropAnimatedStyle]}>
            <TouchableOpacity style={styles.backdropTouchable} onPress={closeModal} activeOpacity={1} />
          </Animated.View>

          <Animated.View style={[styles.modalSheet, { backgroundColor: onboardingColors.surface }, modalAnimatedStyle]}>
            <View style={styles.modalHandle} />
            <MaterialCommunityIcons
              name="lightbulb-outline"
              size={40}
              color={onboardingColors.accent}
              style={styles.modalIcon}
            />
            <Text style={[styles.modalTitle, { color: onboardingColors.text }]}>
              Tips for a great photo
            </Text>
            <Text style={[styles.modalBody, { color: onboardingColors.textMuted }]}>
              Stand in good lighting, keep your phone at chest height, and ensure your full body is visible.
            </Text>
            <TouchableOpacity
              style={[styles.modalButton, { backgroundColor: onboardingColors.buttonEnabled }]}
              onPress={launchCamera}
              activeOpacity={0.8}
            >
              <Text style={[styles.modalButtonText, { color: onboardingColors.buttonTextEnabled }]}>
                Open Camera
              </Text>
            </TouchableOpacity>
          </Animated.View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: 24,
  },
  iconContainer: {
    alignItems: 'center',
    marginBottom: 32,
  },
  cameraIcon: {
    width: 120,
    height: 120,
    borderRadius: 60,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    alignItems: 'center',
  },
  title: {
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 12,
  },
  subtitle: {
    textAlign: 'center',
    lineHeight: 24,
  },
  spacer: {
    flex: 1,
    minHeight: 40,
  },
  buttonContainer: {
    gap: 12,
    marginBottom: 24,
  },
  primaryButton: {
    borderRadius: 14,
    paddingVertical: 16,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonIcon: {
    marginRight: 8,
  },
  primaryButtonText: {
    fontSize: 17,
    fontWeight: '600',
  },
  skipButton: {
    paddingVertical: 12,
    alignItems: 'center',
  },
  skipButtonText: {
    fontSize: 16,
  },
  // Preview styles
  previewContent: {
    flex: 1,
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  previewTitle: {
    fontWeight: '700',
    marginBottom: 24,
  },
  photoPreviewContainer: {
    width: '100%',
    aspectRatio: 3 / 4,
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 16,
  },
  photoPreview: {
    width: '100%',
    height: '100%',
  },
  previewHint: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 24,
  },
  previewButtons: {
    width: '100%',
    gap: 12,
  },
  retakeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
  },
  retakeButtonText: {
    fontSize: 16,
  },
  // Modal styles
  modalContainer: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  backdropTouchable: {
    flex: 1,
  },
  modalSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 40,
    alignItems: 'center',
  },
  modalHandle: {
    width: 40,
    height: 4,
    backgroundColor: 'rgba(128, 128, 128, 0.3)',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 20,
  },
  modalIcon: {
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 12,
    textAlign: 'center',
  },
  modalBody: {
    fontSize: 16,
    lineHeight: 24,
    marginBottom: 24,
    textAlign: 'center',
  },
  modalButton: {
    width: '100%',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
  },
  modalButtonText: {
    fontSize: 17,
    fontWeight: '600',
  },
});
