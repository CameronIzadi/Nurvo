import React from 'react';
import { View, StyleSheet, ScrollView, Linking, TouchableOpacity } from 'react-native';
import { Text } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';

export default function HelpSupportScreen() {
  const { theme } = useTheme();

  const handleEmailSupport = () => {
    Linking.openURL('mailto:support@ophem.com');
  };

  const FAQItem = ({ question, answer }: { question: string; answer: string }) => (
    <View style={styles.faqItem}>
      <View style={styles.questionRow}>
        <MaterialCommunityIcons name="help-circle" size={20} color="#13c8ec" />
        <Text variant="titleSmall" style={styles.question}>
          {question}
        </Text>
      </View>
      <Text variant="bodyMedium" style={styles.answer}>
        {answer}
      </Text>
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Header Card */}
        <LinearGradient
          colors={['#263238', '#2C3942']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.headerCard}
        >
          <MaterialCommunityIcons name="help-circle" size={48} color="#13c8ec" />
          <Text variant="headlineMedium" style={styles.headerTitle}>
            Help & Support
          </Text>
          <Text variant="bodyMedium" style={styles.headerSubtitle}>
            We're here to help you succeed
          </Text>
        </LinearGradient>

        {/* Contact Support Card */}
        <TouchableOpacity onPress={handleEmailSupport} activeOpacity={0.8}>
          <LinearGradient
            colors={['#1E3A5F', '#2A4A6F']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.contactCard}
          >
            <View style={styles.contactContent}>
              <MaterialCommunityIcons name="email" size={32} color="#64B5F6" />
              <View style={styles.contactText}>
                <Text variant="titleMedium" style={styles.contactTitle}>
                  Email Support
                </Text>
                <Text variant="bodyMedium" style={styles.contactSubtitle}>
                  support@ophem.com
                </Text>
              </View>
              <MaterialCommunityIcons name="chevron-right" size={24} color="#64B5F6" />
            </View>
          </LinearGradient>
        </TouchableOpacity>

        {/* FAQ Section */}
        <LinearGradient
          colors={['#263238', '#2C3942']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.faqCard}
        >
          <View style={styles.sectionHeader}>
            <MaterialCommunityIcons name="frequently-asked-questions" size={24} color="#FFC107" />
            <Text variant="titleLarge" style={styles.sectionTitle}>
              Frequently Asked Questions
            </Text>
          </View>

          <FAQItem
            question="How do I take a photo of my food?"
            answer="Tap the camera button in the center of the tab bar. Point your camera at your meal and tap the capture button. Our AI will analyze the food and provide nutritional information."
          />

          <FAQItem
            question="Can I edit a logged meal?"
            answer="Currently, you cannot edit meals after logging. If you made a mistake, please contact support and we'll help you correct it."
          />

          <FAQItem
            question="How accurate are the calorie estimates?"
            answer="Our AI provides estimates based on visual analysis. Accuracy can vary depending on photo quality and food complexity. For best results, take clear, well-lit photos showing portion sizes."
          />

          <FAQItem
            question="What if I have dietary restrictions?"
            answer="You can specify allergies and food dislikes in your profile under Allergies & Preferences. Our meal plans will automatically avoid these foods."
          />

          <FAQItem
            question="How do I cancel my subscription?"
            answer="You can cancel your subscription through your app store settings (App Store or Google Play). Your Pro features will remain active until the end of your billing period."
          />

          <FAQItem
            question="Can I export my data?"
            answer="Yes! Contact support at support@ophem.com to request a copy of your data. We'll send you a complete export within 48 hours."
          />
        </LinearGradient>

        {/* Tips Card */}
        <LinearGradient
          colors={['#263238', '#2C3942']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.tipsCard}
        >
          <View style={styles.tipsHeader}>
            <MaterialCommunityIcons name="lightbulb-outline" size={20} color="#FFC107" />
            <Text variant="labelMedium" style={styles.tipsBadge}>
              PRO TIP
            </Text>
          </View>
          <Text variant="bodyMedium" style={styles.tipsText}>
            For the fastest response, include your account email and a detailed description when contacting support.
          </Text>
        </LinearGradient>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 32,
  },

  // Header Card
  headerCard: {
    padding: 32,
    borderRadius: 20,
    marginBottom: 24,
    alignItems: 'center',
  },
  headerTitle: {
    color: '#E8EEF2',
    fontWeight: 'bold',
    marginTop: 16,
    marginBottom: 8,
  },
  headerSubtitle: {
    color: '#90A4AE',
  },

  // Contact Card
  contactCard: {
    padding: 20,
    borderRadius: 20,
    marginBottom: 24,
  },
  contactContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  contactText: {
    flex: 1,
  },
  contactTitle: {
    color: '#E8EEF2',
    fontWeight: '600',
    marginBottom: 4,
  },
  contactSubtitle: {
    color: '#90CAF9',
  },

  // FAQ Section
  faqCard: {
    padding: 24,
    borderRadius: 20,
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 24,
  },
  sectionTitle: {
    color: '#E8EEF2',
    fontWeight: 'bold',
  },
  faqItem: {
    marginBottom: 20,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
  },
  questionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  question: {
    color: '#E8EEF2',
    fontWeight: '600',
    flex: 1,
  },
  answer: {
    color: '#B0BEC5',
    lineHeight: 20,
    marginLeft: 28,
  },

  // Tips Card
  tipsCard: {
    padding: 20,
    borderRadius: 20,
  },
  tipsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  tipsBadge: {
    color: '#FFC107',
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  tipsText: {
    color: '#B0BEC5',
    lineHeight: 20,
  },
});
