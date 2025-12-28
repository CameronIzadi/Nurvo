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
import { useTheme } from '../../context/ThemeContext';
import { RootStackParamList } from '../../navigation/RootNavigator';
import { getOnboardingColors } from '../../config/onboardingTheme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

type WelcomeScreenProps = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Welcome'>;
};

const carouselData = [
  {
    id: '1',
    title: 'Track Your Meals',
    subtitle: 'Simply snap a photo and let AI do the rest',
  },
  {
    id: '2',
    title: 'Personalized Goals',
    subtitle: 'Targets tailored to your body and lifestyle',
  },
  {
    id: '3',
    title: 'Smart Insights',
    subtitle: 'Learn what works best for you over time',
  },
  {
    id: '4',
    title: 'No Counting Required',
    subtitle: 'Focus on eating well, not numbers',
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

  const renderCarouselItem = ({ item }: { item: typeof carouselData[0] }) => (
    <View style={styles.carouselItem}>
      <View style={[styles.carouselPlaceholder, { backgroundColor: onboardingColors.surface }]}>
        <MaterialCommunityIcons
          name="food-apple-outline"
          size={80}
          color={onboardingColors.border}
        />
      </View>
      <Text variant="headlineSmall" style={[styles.carouselTitle, { color: onboardingColors.text }]}>
        {item.title}
      </Text>
      <Text variant="bodyMedium" style={[styles.carouselSubtitle, { color: onboardingColors.textMuted }]}>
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
                index === activeIndex && { backgroundColor: onboardingColors.buttonEnabled },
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
            <Text style={styles.createAccountText}>Create Account</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.loginButton}
            onPress={() => navigation.navigate('Login')}
            activeOpacity={0.7}
          >
            <Text style={[styles.loginText, { color: onboardingColors.text }]}>Returning User? Log in</Text>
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
    paddingHorizontal: 40,
  },
  carouselPlaceholder: {
    width: SCREEN_WIDTH - 48,
    height: 300,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  carouselTitle: {
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 8,
  },
  carouselSubtitle: {
    textAlign: 'center',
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
  bottomContainer: {
    paddingHorizontal: 24,
    paddingBottom: 20,
  },
  createAccountButton: {
    backgroundColor: '#C4A77D',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 16,
  },
  createAccountText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '600',
  },
  loginButton: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  loginText: {
    fontSize: 15,
  },
});
