import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView, Modal, Dimensions, Pressable } from 'react-native';
import { Text } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { OnboardingStackParamList } from '../../navigation/OnboardingNavigator';
import { useTheme } from '../../context/ThemeContext';
import StepIndicator from '../../components/StepIndicator';
import { getOnboardingColors } from '../../config/onboardingTheme';

const MODAL_HEIGHT = 340;

type BeforePhotoScreenProps = {
  navigation: NativeStackNavigationProp<OnboardingStackParamList, 'BeforePhoto'>;
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export default function BeforePhotoScreen({ navigation }: BeforePhotoScreenProps) {
  const { theme } = useTheme();
  const onboardingColors = getOnboardingColors(theme);
  const [modalVisible, setModalVisible] = useState(false);

  const modalTranslateY = useSharedValue(MODAL_HEIGHT);
  const backdropOpacity = useSharedValue(0);

  const openModal = () => {
    setModalVisible(true);
    modalTranslateY.value = withTiming(0, { duration: 300 });
    backdropOpacity.value = withTiming(1, { duration: 300 });
  };

  const closeModal = () => {
    modalTranslateY.value = withTiming(MODAL_HEIGHT, { duration: 300 });
    backdropOpacity.value = withTiming(0, { duration: 300 });
    setTimeout(() => {
      setModalVisible(false);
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

  const handleConfirmPhoto = () => {
    closeModal();
    // TODO: Implement camera functionality
    // For now, just skip to next screen after modal closes
    setTimeout(() => {
      navigation.navigate('ContactsSync');
    }, 350);
  };

  // Button animations
  const primaryScale = useSharedValue(1);

  const primaryAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: primaryScale.value }],
  }));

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

      {/* Animated Bottom Sheet Modal */}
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
              style={[styles.modalButton, { backgroundColor: onboardingColors.surface, borderColor: onboardingColors.border }]}
              onPress={handleConfirmPhoto}
              activeOpacity={0.8}
            >
              <Text style={[styles.modalButtonText, { color: onboardingColors.text }]}>
                Got It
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
    borderWidth: 1,
  },
  modalButtonText: {
    fontSize: 17,
    fontWeight: '600',
  },
});
