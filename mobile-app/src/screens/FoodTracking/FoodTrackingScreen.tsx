import React, { useState } from 'react';
import { View, StyleSheet, Image, ScrollView, Alert } from 'react-native';
import { Text, Button, Surface, ActivityIndicator } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { File } from 'expo-file-system';
import * as FileSystem from 'expo-file-system/legacy';
import { fromByteArray } from 'base64-js';
import { useUser } from '../../context/UserContext';
import { useTheme } from '../../context/ThemeContext';
import { RATE_LIMITS } from '../../config/constants';
import { api } from '../../services/api';

export default function FoodTrackingScreen() {
  const { user, usage, refreshUsage } = useUser();
  const { theme } = useTheme();
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<any>(null);

  const isFree = user?.tier === 'free';
  const photosRemaining = isFree
    ? RATE_LIMITS.free.photos_per_week - usage.photos_this_week
    : RATE_LIMITS.pro.photos_per_day - usage.photos_today;

  const takePhoto = async () => {
    if (photosRemaining <= 0) {
      alert('You have reached your photo limit. Upgrade to Pro for more!');
      return;
    }

    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      alert('Camera permission is required');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      quality: 0.8,
    });

    if (!result.canceled) {
      setImageUri(result.assets[0].uri);
      analyzeImage(result.assets[0].uri);
    }
  };

  const pickImage = async () => {
    if (photosRemaining <= 0) {
      alert('You have reached your photo limit. Upgrade to Pro for more!');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
    });

    if (!result.canceled) {
      setImageUri(result.assets[0].uri);
      analyzeImage(result.assets[0].uri);
    }
  };

  const analyzeImage = async (uri: string) => {
    setIsAnalyzing(true);
    try {
      const file = new File(uri);
      const buffer = await file.arrayBuffer();
      const base64 = fromByteArray(new Uint8Array(buffer));

      const response = await api.analyzeFood(base64);

      if (response.success && response.data) {
        setAnalysisResult(response.data);
      } else {
        throw new Error(response.error || 'Failed to analyze image');
      }
    } catch (error: any) {
      console.error('Food analysis error:', error);
      Alert.alert(
        'Analysis Failed',
        error.response?.data?.message || error.message || 'Could not analyze the food image. Please try again.',
        [{ text: 'OK', onPress: () => { setImageUri(null); } }]
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const uploadImage = async (uri: string) => {
    const extension = uri.split('.').pop()?.toLowerCase() || 'jpg';
    const contentType = extension === 'png' ? 'image/png' : 'image/jpeg';
    const uploadResponse = await api.getFoodUploadUrl(contentType, extension);

    if (!uploadResponse?.success || !uploadResponse.upload_url || !uploadResponse.file_url) {
      throw new Error(uploadResponse?.error || 'Failed to get upload URL');
    }

    const uploadResult = await FileSystem.uploadAsync(
      uploadResponse.upload_url,
      uri,
      {
        httpMethod: 'PUT',
        headers: { 'Content-Type': contentType },
        uploadType: FileSystem.FileSystemUploadType.BINARY_CONTENT,
      }
    );

    if (uploadResult.status < 200 || uploadResult.status >= 300) {
      throw new Error('Image upload failed');
    }

    return uploadResponse.file_url as string;
  };

  const saveMeal = async () => {
    try {
      const imageUrl = imageUri ? await uploadImage(imageUri) : null;
      await api.saveMeal({
        ...analysisResult,
        image_url: imageUrl,
        logged_at: new Date().toISOString(),
      });
      await refreshUsage();
      Alert.alert('Success', 'Meal logged successfully!');
      setImageUri(null);
      setAnalysisResult(null);
    } catch (error: any) {
      console.error('Save meal error:', error);
      Alert.alert(
        'Error',
        error.response?.data?.message || 'Failed to save meal. Please try again.'
      );
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text variant="headlineSmall" style={[styles.title, { color: theme.colors.onBackground }]}>
            Track Your Food
          </Text>
          <Text variant="bodyMedium" style={[styles.subtitle, { color: theme.colors.onSurfaceVariant }]}>
            Take a photo of your meal for instant nutrition analysis
          </Text>
        </View>

        <Surface style={[styles.limitCard, { backgroundColor: theme.colors.surfaceVariant }]} elevation={1}>
          <Text variant="bodyMedium" style={{ color: theme.colors.onSurface }}>
            Photos remaining: <Text style={[styles.limitValue, { color: theme.colors.secondary }]}>{photosRemaining}</Text>
            {isFree ? ' this week' : ' today'}
          </Text>
        </Surface>

        {!imageUri && !isAnalyzing && (
          <View style={styles.buttonsContainer}>
            <Button
              mode="contained"
              icon="camera"
              onPress={takePhoto}
              style={styles.captureButton}
              contentStyle={styles.captureButtonContent}
            >
              Take Photo
            </Button>
            <Button
              mode="outlined"
              icon="image"
              onPress={pickImage}
              style={styles.galleryButton}
              contentStyle={styles.captureButtonContent}
            >
              Choose from Gallery
            </Button>
          </View>
        )}

        {isAnalyzing && (
          <View style={styles.analyzingContainer}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
            <Text variant="titleMedium" style={[styles.analyzingText, { color: theme.colors.onSurfaceVariant }]}>
              Analyzing your meal...
            </Text>
          </View>
        )}

        {imageUri && !isAnalyzing && (
          <Surface style={[styles.resultCard, { backgroundColor: theme.colors.surface }]} elevation={2}>
            <Image source={{ uri: imageUri }} style={styles.foodImage} />

            {analysisResult && (
              <View style={styles.nutritionContainer}>
                <Text variant="titleLarge" style={[styles.foodName, { color: theme.colors.onSurface }]}>
                  {analysisResult.food_name}
                </Text>
                <Text variant="bodySmall" style={[styles.confidence, { color: theme.colors.primary }]}>
                  {Math.round(analysisResult.confidence * 100)}% confident
                </Text>

                <View style={styles.nutritionGrid}>
                  <View style={styles.nutritionItem}>
                    <Text variant="headlineMedium" style={[styles.nutritionValue, { color: theme.colors.primary }]}>
                      {analysisResult.calories}
                    </Text>
                    <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>Calories</Text>
                  </View>
                  <View style={styles.nutritionItem}>
                    <Text variant="headlineMedium" style={[styles.nutritionValue, { color: theme.colors.primary }]}>
                      {analysisResult.protein_g}g
                    </Text>
                    <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>Protein</Text>
                  </View>
                  <View style={styles.nutritionItem}>
                    <Text variant="headlineMedium" style={[styles.nutritionValue, { color: theme.colors.primary }]}>
                      {analysisResult.carbs_g}g
                    </Text>
                    <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>Carbs</Text>
                  </View>
                  <View style={styles.nutritionItem}>
                    <Text variant="headlineMedium" style={[styles.nutritionValue, { color: theme.colors.primary }]}>
                      {analysisResult.fat_g}g
                    </Text>
                    <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>Fat</Text>
                  </View>
                </View>

                <View style={styles.actionButtons}>
                  <Button
                    mode="outlined"
                    icon="camera"
                    onPress={() => {
                      setImageUri(null);
                      setAnalysisResult(null);
                    }}
                    style={styles.retakeButton}
                  >
                    Retake
                  </Button>
                  <Button
                    mode="contained"
                    onPress={saveMeal}
                    style={styles.saveButton}
                  >
                    Log This Meal
                  </Button>
                </View>
              </View>
            )}
          </Surface>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    flexGrow: 1,
  },
  header: {
    marginBottom: 16,
  },
  title: {
    fontWeight: 'bold',
  },
  subtitle: {
    marginTop: 4,
  },
  limitCard: {
    padding: 12,
    borderRadius: 8,
    marginBottom: 24,
  },
  limitValue: {
    fontWeight: 'bold',
  },
  buttonsContainer: {
    flex: 1,
    justifyContent: 'center',
    gap: 16,
  },
  captureButton: {
    borderRadius: 12,
  },
  captureButtonContent: {
    paddingVertical: 16,
  },
  galleryButton: {
    borderRadius: 12,
  },
  analyzingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  analyzingText: {
    marginTop: 16,
  },
  resultCard: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  foodImage: {
    width: '100%',
    height: 200,
  },
  nutritionContainer: {
    padding: 20,
  },
  foodName: {
    fontWeight: 'bold',
  },
  confidence: {
    marginTop: 4,
  },
  nutritionGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
    marginBottom: 20,
  },
  nutritionItem: {
    alignItems: 'center',
  },
  nutritionValue: {
    fontWeight: 'bold',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  retakeButton: {
    flex: 1,
  },
  saveButton: {
    flex: 2,
  },
});
