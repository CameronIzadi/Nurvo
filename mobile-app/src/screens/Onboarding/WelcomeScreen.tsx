import React, { useState, useRef } from 'react';
import {
  View,
  StyleSheet,
  Dimensions,
  FlatList,
  TouchableOpacity,
  Image,
} from 'react-native';
import { Text } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../context/ThemeContext';
import { RootStackParamList } from '../../navigation/RootNavigator';
import { getOnboardingColors } from '../../config/onboardingTheme';
import { colors, gradients, typography } from '../../config/designSystem';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

type WelcomeScreenProps = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Welcome'>;
};

type CarouselItem = {
  id: string;
  title: string;
  subtitle: string;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  gradient: [string, string];
  iconColor: string;
};

const carouselData: CarouselItem[] = [
  {
    id: '1',
    title: 'Track Your Meals',
    subtitle: 'Simply snap a photo and let AI do the rest',
    icon: 'camera',
    gradient: ['#1e3a5f', '#0f1f2e'],
    iconColor: colors.accent.primary,
  },
  {
    id: '2',
    title: 'Personalized Goals',
    subtitle: 'Targets tailored to your body and lifestyle',
    icon: 'target',
    gradient: ['#14532d', '#0f1f15'],
    iconColor: colors.feedback.success,
  },
  {
    id: '3',
    title: 'Smart Insights',
    subtitle: 'Learn what works best for you over time',
    icon: 'chart-line',
    gradient: ['#831843', '#1f1315'],
    iconColor: colors.feedback.celebrate,
  },
  {
    id: '4',
    title: 'No Counting Required',
    subtitle: 'Focus on eating well, not numbers',
    icon: 'heart-pulse',
    gradient: ['#7c2d12', '#1f1310'],
    iconColor: colors.macros.protein,
  },
];

export default function WelcomeScreen({ navigation }: WelcomeScreenProps) {
  const { theme } = useTheme();
  const onboardingColors = getOnboardingColors(theme);
  const [activeIndex, setActiveIndex] = useState(0);
  const flatListRef = useRef<FlatList>(null);

  const handleScroll = (event: any) => {
    const scrollPosition = event.nativeEvent.contentOffset.x;
    const index = Math.round(scrollPosition / SCREEN_WIDTH);
    setActiveIndex(index);
  };

  const renderCarouselItem = ({ item }: { item: CarouselItem }) => (
    <View style={styles.carouselItem}>
      <LinearGradient
        colors={item.gradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.carouselCard}
      >
        <View style={[styles.iconContainer, { backgroundColor: `${item.iconColor}20` }]}>
          <MaterialCommunityIcons
            name={item.icon}
            size={64}
            color={item.iconColor}
          />
        </View>
      </LinearGradient>
      <Text style={[styles.carouselTitle, { color: onboardingColors.text }]}>
        {item.title}
      </Text>
      <Text style={[styles.carouselSubtitle, { color: onboardingColors.textMuted }]}>
        {item.subtitle}
      </Text>
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: onboardingColors.background }]}>
      <View style={styles.content}>
        {/* Header with App Name */}
        <View style={styles.header}>
          <View style={[styles.logoContainer, { backgroundColor: onboardingColors.surface }]}>
            <Image source={require('../../../assets/icon.png')} style={styles.logoImage} />
          </View>
          <Text variant="headlineLarge" style={[styles.appName, { color: onboardingColors.text }]}>
            Ophem
          </Text>
        </View>

        {/* Carousel */}
        <View style={styles.carouselContainer}>
          <FlatList
            ref={flatListRef}
            data={carouselData}
            renderItem={renderCarouselItem}
            keyExtractor={(item) => item.id}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onScroll={handleScroll}
            scrollEventThrottle={16}
          />
        </View>

        {/* Pagination Dots */}
        <View style={styles.pagination}>
          {carouselData.map((_, index) => (
            <View
              key={index}
              style={[
                styles.dot,
                { backgroundColor: onboardingColors.border },
                index === activeIndex && styles.dotActive,
              ]}
            />
          ))}
        </View>

        {/* Bottom Buttons */}
        <View style={styles.bottomContainer}>
          <TouchableOpacity
            style={styles.createAccountButton}
            onPress={() => navigation.navigate('AuthMethod')}
            activeOpacity={0.8}
          >
            <Text style={styles.createAccountText}>Get Started</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.loginButton}
            onPress={() => navigation.navigate('Login')}
            activeOpacity={0.7}
          >
            <Text style={[styles.loginText, { color: onboardingColors.textMuted }]}>
              Already have an account? <Text style={{ color: colors.accent.primary }}>Log in</Text>
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
  header: {
    alignItems: 'center',
    paddingTop: 20,
    paddingBottom: 10,
  },
  logoContainer: {
    width: 72,
    height: 72,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  logoImage: {
    width: 56,
    height: 56,
    borderRadius: 14,
  },
  appName: {
    fontWeight: '700',
    fontStyle: 'italic',
  },
  carouselContainer: {
    flex: 1,
  },
  carouselItem: {
    width: SCREEN_WIDTH,
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  carouselCard: {
    width: SCREEN_WIDTH - 64,
    height: 280,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 32,
  },
  iconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    justifyContent: 'center',
    alignItems: 'center',
  },
  carouselTitle: {
    ...typography.headlineLarge,
    textAlign: 'center',
    marginBottom: 12,
  },
  carouselSubtitle: {
    ...typography.bodyLarge,
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  pagination: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 20,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  dotActive: {
    backgroundColor: colors.accent.primary,
    width: 24,
  },
  bottomContainer: {
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  createAccountButton: {
    backgroundColor: colors.accent.primary,
    borderRadius: 14,
    paddingVertical: 18,
    alignItems: 'center',
    marginBottom: 16,
  },
  createAccountText: {
    ...typography.labelLarge,
    color: colors.base.background,
    fontSize: 17,
    fontWeight: '600',
  },
  loginButton: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  loginText: {
    ...typography.bodyMedium,
  },
});
