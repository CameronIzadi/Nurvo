import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Modal,
  Pressable,
  Animated,
  ScrollView,
} from 'react-native';
import { Text, ActivityIndicator } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useUser } from '../../context/UserContext';
import { api } from '../../services/api';
import { Alert } from 'react-native';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const PressableScale = ({ onPress, children, style, disabled }: any) => {
  const scale = React.useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    if (disabled) return;
    Animated.spring(scale, { toValue: 0.96, speed: 40, bounciness: 0, useNativeDriver: true }).start();
  };

  const handlePressOut = () => {
    if (disabled) return;
    Animated.spring(scale, { toValue: 1, speed: 30, bounciness: 6, useNativeDriver: true }).start();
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

export default function FeedbackScreen() {
  const { appColors } = useTheme();
  const { user } = useUser();
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  const accentColor = '#C4A484';

  const handleSubmit = async () => {
    if (!message.trim()) return;

    setLoading(true);
    try {
      await api.submitFeedback({
        message: message.trim(),
        email: user?.email,
        type: 'feedback',
      });
      setLoading(false);
      setMessage('');
      setShowSuccessModal(true);
    } catch (error: any) {
      setLoading(false);
      Alert.alert('Error', 'Could not send feedback. Please try again later.');
      console.error('Feedback error:', error);
    }
  };

  const handleCloseModal = () => {
    setShowSuccessModal(false);
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: appColors.background }]} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.flex}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}
      >
        <ScrollView 
          contentContainerStyle={styles.scrollContent} 
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <View style={[styles.iconCircle, { backgroundColor: `${accentColor}15` }]}>
              <MaterialCommunityIcons name="message-alert-outline" size={32} color={accentColor} />
            </View>
            <Text variant="headlineSmall" style={[styles.title, { color: appColors.text }]}>
              Feedback & Bug Report
            </Text>
            <Text variant="bodyLarge" style={[styles.description, { color: appColors.textMuted }]}>
              Found a bug or have an idea? Tell us what's not working or what you'd love to see! Every message goes straight to the team.
            </Text>
          </View>

          <View style={styles.inputContainer}>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: appColors.cardItem,
                  color: appColors.text,
                  borderColor: appColors.border,
                },
              ]}
              placeholder="Type your message here..."
              placeholderTextColor={appColors.textMuted}
              multiline
              textAlignVertical="top"
              value={message}
              onChangeText={setMessage}
              maxLength={1000}
            />
          </View>

          <View style={styles.footer}>
            <PressableScale
              onPress={handleSubmit}
              disabled={!message.trim() || loading}
              style={[
                styles.submitButton,
                { backgroundColor: accentColor },
                (!message.trim() || loading) && { opacity: 0.6 },
              ]}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <Text style={styles.submitButtonText}>Send Feedback</Text>
              )}
            </PressableScale>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Success Modal */}
      <Modal
        visible={showSuccessModal}
        transparent
        animationType="slide"
        onRequestClose={handleCloseModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalIconCircle}>
              <MaterialCommunityIcons name="check" size={40} color="#FFFFFF" />
            </View>
            <Text variant="titleLarge" style={styles.modalTitle}>
              Thanks for your feedback!
            </Text>
            <Text variant="bodyMedium" style={styles.modalBody}>
              We really appreciate you taking the time to share this.
            </Text>
            <PressableScale
              onPress={handleCloseModal}
              style={styles.modalButton}
            >
              <Text style={styles.modalButtonText}>Ok</Text>
            </PressableScale>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    padding: 24,
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: {
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 12,
  },
  description: {
    textAlign: 'center',
    lineHeight: 24,
  },
  inputContainer: {
    marginBottom: 20,
  },
  input: {
    height: 200,
    borderRadius: 16,
    padding: 16,
    fontSize: 16,
    borderWidth: 1,
  },
  footer: {
    paddingTop: 16,
  },
  submitButton: {
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitButtonText: {
    fontSize: 17,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#4CAF50',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 32,
    alignItems: 'center',
    paddingBottom: 48,
  },
  modalIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 8,
    color: '#FFFFFF',
  },
  modalBody: {
    textAlign: 'center',
    marginBottom: 32,
    lineHeight: 22,
    color: 'rgba(255,255,255,0.9)',
  },
  modalButton: {
    width: '100%',
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  modalButtonText: {
    fontSize: 17,
    fontWeight: '600',
    color: '#4CAF50',
  },
});
