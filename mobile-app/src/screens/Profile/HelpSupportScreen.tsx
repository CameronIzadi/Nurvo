import React from 'react';
import { View, StyleSheet, ScrollView, Linking, TouchableOpacity } from 'react-native';
import { Text } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';

export default function HelpSupportScreen() {
  const { theme, isDark } = useTheme();
  const cardGradient = isDark ? ['#263238', '#2C3942'] : ['#ffffff', '#f1f7f8'];
  const contactGradient = isDark ? ['#1E3A5F', '#2A4A6F'] : ['#e3f2fd', '#f1f8ff'];

  const handleEmailSupport = () => {
    Linking.openURL('mailto:support@ophem.com');
  };

  const FAQItem = ({ question, answer }: { question: string; answer: string }) => (
    <View style={[styles.faqItem, { borderBottomColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(15, 23, 42, 0.08)' }]}>
      <View style={styles.questionRow}>
        <MaterialCommunityIcons name="help-circle" size={20} color="#13c8ec" />
        <Text variant="titleSmall" style={[styles.question, { color: theme.colors.onSurface }]}>
          {question}
        </Text>
      </View>
      <Text variant="bodyMedium" style={[styles.answer, { color: theme.colors.onSurfaceVariant }]}>
        {answer}
      </Text>
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Header Card */}
        <LinearGradient
          colors={cardGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.headerCard}
        >
          <MaterialCommunityIcons name="help-circle" size={48} color="#13c8ec" />
          <Text variant="headlineMedium" style={[styles.headerTitle, { color: theme.colors.onSurface }]}>
            Help & Support
          </Text>
          <Text variant="bodyMedium" style={[styles.headerSubtitle, { color: theme.colors.onSurfaceVariant }]}>
            We're here to help you succeed
          </Text>
        </LinearGradient>

        {/* Contact Support Card */}
        <TouchableOpacity onPress={handleEmailSupport} activeOpacity={0.8}>
          <LinearGradient
            colors={contactGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.contactCard}
          >
            <View style={styles.contactContent}>
              <MaterialCommunityIcons name="email" size={32} color="#64B5F6" />
              <View style={styles.contactText}>
                <Text variant="titleMedium" style={[styles.contactTitle, { color: theme.colors.onSurface }]}>
                  Email Support
                </Text>
                <Text variant="bodyMedium" style={[styles.contactSubtitle, { color: theme.colors.onSurfaceVariant }]}>
                  support@ophem.com
                </Text>
              </View>
              <MaterialCommunityIcons name="chevron-right" size={24} color="#64B5F6" />
            </View>
          </LinearGradient>
        </TouchableOpacity>

        {/* FAQ Section */}
        <LinearGradient
          colors={cardGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.faqCard}
        >
          <View style={styles.sectionHeader}>
            <MaterialCommunityIcons name="frequently-asked-questions" size={24} color="#FFC107" />
            <Text variant="titleLarge" style={[styles.sectionTitle, { color: theme.colors.onSurface }]}>
              Frequently Asked Questions
            </Text>
          </View>

          <FAQItem
            question="How do I take a photo of my food?"
            answer="Tap the camera button in the center tab. Take a clear, well-lit photo and confirm the meal details before logging."
          />

          <FAQItem
            question="Can I edit a logged meal?"
            answer="You can retake or cancel before saving. For corrections after logging, contact support and we can help."
          />

          <FAQItem
            question="How accurate are the calorie estimates?"
            answer="AI estimates vary by photo quality and portion visibility. For best results, use good lighting and include the full plate."
          />

          <FAQItem
            question="What if I have dietary restrictions?"
            answer="Set allergies, dislikes, and preferences in Profile > Allergies & Preferences. We use that data to guide your targets and Foody Finds."
          />

          <FAQItem
            question="Can the AI coach adjust my targets?"
            answer="Your targets update when you change your goal, intensity, or weight. The coach can help explain what to change."
          />

          <FAQItem
            question="How do I cancel my subscription?"
            answer="Cancel through your app store settings. Your Pro features remain active until the billing period ends."
          />
        </LinearGradient>

        {/* Tips Card */}
        <LinearGradient
          colors={cardGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.tipsCard}
        >
          <View style={styles.tipsHeader}>
            <MaterialCommunityIcons name="lightbulb-outline" size={20} color="#FFC107" />
            <Text variant="labelMedium" style={[styles.tipsBadge, { color: theme.colors.primary }]}>
              PRO TIP
            </Text>
          </View>
          <Text variant="bodyMedium" style={[styles.tipsText, { color: theme.colors.onSurfaceVariant }]}>
            For the fastest response, include your account email and a screenshot if you hit an error.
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
