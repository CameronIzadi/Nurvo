import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Text } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../../context/ThemeContext';
import Card from '../../components/Card';
import { typography } from '../../config/designSystem';

type FAQItemData = {
  question: string;
  answer: string;
};

const FAQ_DATA: FAQItemData[] = [
  {
    question: 'How do I log a meal?',
    answer: 'Tap the camera button in the center tab. Take a clear, well-lit photo of your food and confirm the details before saving.',
  },
  {
    question: 'Can I edit a logged meal?',
    answer: 'Tap any meal in your daily log to view details. You can delete and re-log if needed.',
  },
  {
    question: 'How accurate are the calorie estimates?',
    answer: 'Accuracy depends on photo quality and portion visibility. For best results, use good lighting and show the full plate from above.',
  },
  {
    question: 'How do I set dietary restrictions?',
    answer: 'Go to Profile > Allergies & Preferences. Your settings affect both meal analysis and Foody Finds recommendations.',
  },
  {
    question: 'What is Foody Finds?',
    answer: 'Foody Finds helps you discover restaurants that match your dietary goals. Available for Pro members.',
  },
  {
    question: 'How do I cancel my subscription?',
    answer: 'Manage your subscription through your App Store or Play Store settings. Pro features remain active until the billing period ends.',
  },
];

export default function HelpSupportScreen() {
  const { appColors } = useTheme();
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);

  const toggleFAQ = (index: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setExpandedIndex(expandedIndex === index ? null : index);
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: appColors.background }]} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* FAQ Section */}
        <View style={styles.faqSection}>
          <Text style={[styles.sectionTitle, { color: appColors.text }]}>
            Frequently Asked Questions
          </Text>

          <Card variant="secondary" style={styles.faqCard}>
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
                    !isLast && { borderBottomWidth: 1, borderBottomColor: appColors.divider },
                  ]}
                >
                  <View style={styles.faqHeader}>
                    <Text style={[styles.faqQuestion, { color: appColors.cardText }]}>
                      {item.question}
                    </Text>
                    <View style={[
                      styles.chevronContainer,
                      { backgroundColor: isExpanded ? appColors.primarySoft : 'transparent' },
                    ]}>
                      <MaterialCommunityIcons
                        name={isExpanded ? 'minus' : 'plus'}
                        size={16}
                        color={isExpanded ? appColors.primary : appColors.textMuted}
                      />
                    </View>
                  </View>
                  {isExpanded && (
                    <Text style={[styles.faqAnswer, { color: appColors.cardTextMuted }]}>
                      {item.answer}
                    </Text>
                  )}
                </TouchableOpacity>
              );
            })}
          </Card>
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

  // FAQ Section
  faqSection: {},
  sectionTitle: {
    ...typography.headlineSmall,
    marginBottom: 12,
  },
  faqCard: {
    padding: 0,
    overflow: 'hidden',
  },
  faqItem: {
    padding: 16,
  },
  faqHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  faqQuestion: {
    flex: 1,
    ...typography.labelLarge,
    letterSpacing: 0,
  },
  chevronContainer: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  faqAnswer: {
    ...typography.bodyMedium,
    marginTop: 10,
    lineHeight: 22,
  },
});
