import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, Linking, TouchableOpacity } from 'react-native';
import { Text } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../../context/ThemeContext';

const accentColor = '#C4A484';

type FAQItemData = {
  question: string;
  answer: string;
};

const FAQ_DATA: FAQItemData[] = [
  {
    question: 'How do I take a photo of my food?',
    answer: 'Tap the camera button in the center tab. Take a clear, well-lit photo and confirm the meal details before logging.',
  },
  {
    question: 'Can I edit a logged meal?',
    answer: 'You can retake or cancel before saving. For corrections after logging, contact support and we can help.',
  },
  {
    question: 'How accurate are the calorie estimates?',
    answer: 'AI estimates vary by photo quality and portion visibility. For best results, use good lighting and include the full plate.',
  },
  {
    question: 'What if I have dietary restrictions?',
    answer: 'Set allergies, dislikes, and preferences in Profile > Allergies & Preferences. We use that data to guide your targets and Foody Finds.',
  },
  {
    question: 'Can the AI coach adjust my targets?',
    answer: 'Your targets update when you change your goal, intensity, or weight. The coach can help explain what to change.',
  },
  {
    question: 'How do I cancel my subscription?',
    answer: 'Cancel through your app store settings. Your Pro features remain active until the billing period ends.',
  },
];

export default function HelpSupportScreen() {
  const { theme, appColors } = useTheme();
  const cardGradient = appColors.cardGradient;
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);

  const handleEmailSupport = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Linking.openURL('mailto:support@ophem.com');
  };

  const toggleFAQ = (index: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setExpandedIndex(expandedIndex === index ? null : index);
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Contact Support */}
        <TouchableOpacity onPress={handleEmailSupport} activeOpacity={0.8}>
          <LinearGradient
            colors={cardGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.contactCard}
          >
            <View style={styles.contactContent}>
              <View style={[styles.contactIcon, { backgroundColor: 'rgba(100, 181, 246, 0.15)' }]}>
                <MaterialCommunityIcons name="email-outline" size={24} color="#64B5F6" />
              </View>
              <View style={styles.contactText}>
                <Text style={[styles.contactTitle, { color: appColors.cardText }]}>
                  Email Support
                </Text>
                <Text style={[styles.contactSubtitle, { color: appColors.textMuted }]}>
                  support@ophem.com
                </Text>
              </View>
              <MaterialCommunityIcons name="chevron-right" size={24} color={appColors.textMuted} />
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
            <MaterialCommunityIcons name="frequently-asked-questions" size={22} color="#FFC107" />
            <Text style={[styles.sectionTitle, { color: appColors.cardText }]}>
              FAQ
            </Text>
          </View>

          {FAQ_DATA.map((item, index) => {
            const isExpanded = expandedIndex === index;
            const isLast = index === FAQ_DATA.length - 1;

            return (
              <TouchableOpacity
                key={index}
                onPress={() => toggleFAQ(index)}
                activeOpacity={0.7}
                style={[
                  styles.faqItem,
                  !isLast && styles.faqItemBorder,
                ]}
              >
                <View style={styles.faqHeader}>
                  <Text style={[styles.faqQuestion, { color: appColors.cardText }]}>
                    {item.question}
                  </Text>
                  <MaterialCommunityIcons
                    name={isExpanded ? 'chevron-up' : 'chevron-down'}
                    size={20}
                    color={appColors.textMuted}
                  />
                </View>
                {isExpanded && (
                  <Text style={[styles.faqAnswer, { color: appColors.textSoft }]}>
                    {item.answer}
                  </Text>
                )}
              </TouchableOpacity>
            );
          })}
        </LinearGradient>

        {/* Tip */}
        <View style={[styles.tipNote, { backgroundColor: 'rgba(255, 193, 7, 0.1)' }]}>
          <MaterialCommunityIcons name="lightbulb-outline" size={18} color="#FFC107" />
          <Text style={[styles.tipNoteText, { color: appColors.textSoft }]}>
            For the fastest response, include your account email and a screenshot if you hit an error.
          </Text>
        </View>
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
    paddingBottom: 40,
  },

  // Contact Card
  contactCard: {
    padding: 16,
    borderRadius: 16,
    marginBottom: 16,
  },
  contactContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  contactIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contactText: {
    flex: 1,
  },
  contactTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  contactSubtitle: {
    fontSize: 13,
  },

  // FAQ Section
  faqCard: {
    padding: 20,
    borderRadius: 16,
    marginBottom: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  faqItem: {
    paddingVertical: 14,
  },
  faqItemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.08)',
  },
  faqHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  faqQuestion: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
  },
  faqAnswer: {
    fontSize: 13,
    lineHeight: 20,
    marginTop: 10,
  },

  // Tip note
  tipNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 14,
    borderRadius: 12,
  },
  tipNoteText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
  },
});
