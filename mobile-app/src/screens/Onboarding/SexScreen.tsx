import React, { useState, useEffect } from 'react';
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
  runOnJS,
} from 'react-native-reanimated';
import { OnboardingStackParamList } from '../../navigation/OnboardingNavigator';
import { useOnboarding, Sex } from '../../context/OnboardingContext';
import { useTheme } from '../../context/ThemeContext';
import StepIndicator from '../../components/StepIndicator';
import { getOnboardingColors } from '../../config/onboardingTheme';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const MODAL_HEIGHT = 380;

type SexScreenProps = {
  navigation: NativeStackNavigationProp<OnboardingStackParamList, 'Sex'>;
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export default function SexScreen({ navigation }: SexScreenProps) {
  const { data, setField } = useOnboarding();
  const { theme } = useTheme();
  const onboardingColors = getOnboardingColors(theme);
  const [selectedSex, setSelectedSex] = useState<Sex | null>(data.sex);
  const [showModal, setShowModal] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);

  const modalTranslateY = useSharedValue(MODAL_HEIGHT);
  const backdropOpacity = useSharedValue(0);

  const isFormValid = selectedSex !== null;

  const openModal = () => {
    setModalVisible(true);
    setShowModal(true);
    modalTranslateY.value = withTiming(0, { duration: 300 });
    backdropOpacity.value = withTiming(1, { duration: 300 });
  };

  const closeModal = () => {
    modalTranslateY.value = withTiming(MODAL_HEIGHT, { duration: 300 });
    backdropOpacity.value = withTiming(0, { duration: 300 });
    setTimeout(() => {
      setShowModal(false);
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

  const handleContinue = () => {
    if (!selectedSex) return;
    setField('sex', selectedSex);
    navigation.navigate('Name');
  };

  // Button animations
  const femaleScale = useSharedValue(1);
  const maleScale = useSharedValue(1);
  const continueScale = useSharedValue(1);

  const femaleAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: femaleScale.value }],
  }));

  const maleAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: maleScale.value }],
  }));

  const continueAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: continueScale.value }],
  }));

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: onboardingColors.background }]}>
      <StepIndicator
        currentStep={2}
        totalSteps={19}
        onBack={handleBack}
        showBackButton
      />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text variant="displaySmall" style={[styles.title, { color: onboardingColors.text }]}>
            What's your sex?
          </Text>
          <Text variant="bodyLarge" style={[styles.subtitle, { color: onboardingColors.textMuted }]}>
            This helps us calculate your daily calorie needs accurately.
          </Text>
        </View>

        <View style={styles.optionsRow}>
          <AnimatedPressable
            style={[
              styles.optionCard,
              { backgroundColor: onboardingColors.surface, borderColor: onboardingColors.border },
              selectedSex === 'female' && { backgroundColor: onboardingColors.accent, borderColor: onboardingColors.accent },
              femaleAnimatedStyle,
            ]}
            onPress={() => setSelectedSex('female')}
            onPressIn={() => { femaleScale.value = withSpring(0.97, { damping: 15, stiffness: 400 }); }}
            onPressOut={() => { femaleScale.value = withSpring(1, { damping: 15, stiffness: 400 }); }}
          >
            <MaterialCommunityIcons
              name="gender-female"
              size={48}
              color={selectedSex === 'female' ? '#FFFFFF' : onboardingColors.textMuted}
            />
            <Text
              style={[
                styles.optionLabel,
                { color: onboardingColors.text },
                selectedSex === 'female' && { color: '#FFFFFF' },
              ]}
            >
              Female
            </Text>
          </AnimatedPressable>

          <AnimatedPressable
            style={[
              styles.optionCard,
              { backgroundColor: onboardingColors.surface, borderColor: onboardingColors.border },
              selectedSex === 'male' && { backgroundColor: onboardingColors.accent, borderColor: onboardingColors.accent },
              maleAnimatedStyle,
            ]}
            onPress={() => setSelectedSex('male')}
            onPressIn={() => { maleScale.value = withSpring(0.97, { damping: 15, stiffness: 400 }); }}
            onPressOut={() => { maleScale.value = withSpring(1, { damping: 15, stiffness: 400 }); }}
          >
            <MaterialCommunityIcons
              name="gender-male"
              size={48}
              color={selectedSex === 'male' ? '#FFFFFF' : onboardingColors.textMuted}
            />
            <Text
              style={[
                styles.optionLabel,
                { color: onboardingColors.text },
                selectedSex === 'male' && { color: '#FFFFFF' },
              ]}
            >
              Male
            </Text>
          </AnimatedPressable>
        </View>

        <TouchableOpacity
          onPress={openModal}
          style={styles.helpLink}
          activeOpacity={0.7}
        >
          <Text style={[styles.helpLinkText, { color: onboardingColors.textMuted }]}>
            Which should I select?
          </Text>
        </TouchableOpacity>

        <View style={styles.spacer} />

        <AnimatedPressable
          style={[
            styles.continueButton,
            { backgroundColor: onboardingColors.buttonDisabled },
            isFormValid && { backgroundColor: onboardingColors.buttonEnabled },
            continueAnimatedStyle,
          ]}
          onPress={handleContinue}
          disabled={!isFormValid}
          onPressIn={() => {
            if (isFormValid) continueScale.value = withSpring(0.97, { damping: 15, stiffness: 400 });
          }}
          onPressOut={() => {
            continueScale.value = withSpring(1, { damping: 15, stiffness: 400 });
          }}
        >
          <Text
            style={[
              styles.continueButtonText,
              { color: onboardingColors.buttonTextDisabled },
              isFormValid && { color: onboardingColors.buttonTextEnabled },
            ]}
          >
            Next
          </Text>
        </AnimatedPressable>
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
            <Text style={[styles.modalTitle, { color: onboardingColors.text }]}>
              Which sex should{'\n'}I select?
            </Text>
            <Text style={[styles.modalBody, { color: onboardingColors.textMuted }]}>
              Sex is used within our calorie calculation to determine an appropriate daily calorie goal. Gender-affirming medications may affect which sex you should select. We recommend consulting with your doctor to decide which option is best for calculating your current calorie needs.
            </Text>
            <TouchableOpacity
              style={[styles.modalButton, { backgroundColor: onboardingColors.surface, borderColor: onboardingColors.border }]}
              onPress={closeModal}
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
  header: {
    marginBottom: 40,
  },
  title: {
    fontWeight: '700',
    marginBottom: 12,
  },
  subtitle: {
    lineHeight: 24,
  },
  optionsRow: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 24,
  },
  optionCard: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: 20,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  optionLabel: {
    fontSize: 18,
    fontWeight: '600',
  },
  helpLink: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  helpLinkText: {
    fontSize: 15,
    textDecorationLine: 'underline',
  },
  spacer: {
    flex: 1,
  },
  continueButton: {
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 24,
  },
  continueButtonText: {
    fontSize: 17,
    fontWeight: '600',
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
  },
  modalHandle: {
    width: 40,
    height: 4,
    backgroundColor: 'rgba(128, 128, 128, 0.3)',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 16,
    textAlign: 'center',
  },
  modalBody: {
    fontSize: 16,
    lineHeight: 24,
    marginBottom: 24,
    textAlign: 'center',
  },
  modalButton: {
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
