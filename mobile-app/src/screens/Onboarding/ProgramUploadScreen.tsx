import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { Text, Button, Surface, TextInput, ActivityIndicator } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import * as ImagePicker from 'expo-image-picker';
import { OnboardingStackParamList } from '../../navigation/OnboardingNavigator';

type ProgramUploadScreenProps = {
  navigation: NativeStackNavigationProp<OnboardingStackParamList, 'ProgramUpload'>;
};

type UploadMethod = 'camera' | 'document' | 'text' | null;

export default function ProgramUploadScreen({ navigation }: ProgramUploadScreenProps) {
  const [uploadMethod, setUploadMethod] = useState<UploadMethod>(null);
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [textInput, setTextInput] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      alert('Camera permission is required to take a photo');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
    });

    if (!result.canceled) {
      setImageUri(result.assets[0].uri);
      setUploadMethod('camera');
    }
  };

  const pickDocument = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
    });

    if (!result.canceled) {
      setImageUri(result.assets[0].uri);
      setUploadMethod('document');
    }
  };

  const handleAnalyze = async () => {
    setIsProcessing(true);
    // TODO: Send to backend for OCR/analysis
    // await api.analyzeProgram({ image: imageUri, text: textInput });

    setTimeout(() => {
      setIsProcessing(false);
      navigation.navigate('ProgramReview');
    }, 2000);
  };

  if (isProcessing) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#13c8ec" />
          <Text variant="titleLarge" style={styles.loadingText}>
            Analyzing your program...
          </Text>
          <Text variant="bodyMedium" style={styles.loadingSubtext}>
            Our AI is reading and understanding your diet plan
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <View style={styles.header}>
          <Text variant="headlineMedium" style={styles.title}>
            Upload Your Program
          </Text>
          <Text variant="bodyLarge" style={styles.subtitle}>
            Choose how you'd like to share your existing plan
          </Text>
        </View>

        <View style={styles.optionsContainer}>
          <TouchableOpacity onPress={takePhoto} activeOpacity={0.7} style={styles.optionTouchable}>
            <Surface style={[styles.optionCard, uploadMethod === 'camera' && imageUri && styles.optionCardSelected]} elevation={2}>
              <View style={styles.optionIconContainer}>
                <Text style={styles.optionIcon}>📷</Text>
              </View>
              <View style={styles.optionTextContainer}>
                <Text variant="titleMedium" style={styles.optionTitle}>Take a Photo</Text>
                <Text variant="bodySmall" style={styles.optionDescription}>
                  Snap a picture of your diet/workout plan
                </Text>
              </View>
            </Surface>
          </TouchableOpacity>

          <TouchableOpacity onPress={pickDocument} activeOpacity={0.7} style={styles.optionTouchable}>
            <Surface style={[styles.optionCard, uploadMethod === 'document' && imageUri && styles.optionCardSelected]} elevation={2}>
              <View style={styles.optionIconContainer}>
                <Text style={styles.optionIcon}>📁</Text>
              </View>
              <View style={styles.optionTextContainer}>
                <Text variant="titleMedium" style={styles.optionTitle}>Upload from Gallery</Text>
                <Text variant="bodySmall" style={styles.optionDescription}>
                  Select an image from your photo library
                </Text>
              </View>
            </Surface>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setUploadMethod('text')}
            activeOpacity={0.7}
            style={styles.optionTouchable}
          >
            <Surface style={[styles.optionCard, uploadMethod === 'text' && styles.optionCardSelected]} elevation={2}>
              <View style={styles.optionIconContainer}>
                <Text style={styles.optionIcon}>✍️</Text>
              </View>
              <View style={styles.optionTextContainer}>
                <Text variant="titleMedium" style={styles.optionTitle}>Type It Out</Text>
                <Text variant="bodySmall" style={styles.optionDescription}>
                  Manually enter your plan details
                </Text>
              </View>
            </Surface>
          </TouchableOpacity>
        </View>

        {imageUri && (
          <Surface style={styles.previewContainer} elevation={1}>
            <Image source={{ uri: imageUri }} style={styles.previewImage} />
            <Button mode="text" onPress={() => setImageUri(null)}>
              Remove
            </Button>
          </Surface>
        )}

        {uploadMethod === 'text' && (
          <TextInput
            label="Describe your diet/workout plan"
            value={textInput}
            onChangeText={setTextInput}
            mode="outlined"
            multiline
            numberOfLines={6}
            style={styles.textInput}
            placeholder="E.g., I eat 2000 calories a day with 150g protein. Breakfast is usually eggs and toast..."
          />
        )}

        <View style={styles.buttonContainer}>
          <Button
            mode="outlined"
            onPress={() => navigation.goBack()}
            textColor="#13c8ec"
            style={[styles.backButton, styles.backButtonOutline]}
            contentStyle={styles.buttonContent}
          >
            Back
          </Button>
          <Button
            mode="contained"
            onPress={handleAnalyze}
            disabled={!imageUri && !textInput}
            style={styles.continueButton}
            contentStyle={styles.buttonContent}
            buttonColor="#13c8ec"
            textColor="#0B0F12"
          >
            Analyze Program
          </Button>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F151A',
  },
  content: {
    flex: 1,
    padding: 24,
  },
  header: {
    marginBottom: 24,
  },
  title: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  subtitle: {
    color: '#B0BEC5',
    marginTop: 8,
  },
  optionsContainer: {
    flexDirection: 'column',
    gap: 12,
    marginBottom: 24,
  },
  optionTouchable: {
    width: '100%',
  },
  optionCard: {
    flexDirection: 'row',
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#263238',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  optionCardSelected: {
    borderColor: '#13c8ec',
    backgroundColor: '#1B2A33',
  },
  optionIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#1B2A33',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  optionIcon: {
    fontSize: 28,
  },
  optionTextContainer: {
    flex: 1,
  },
  optionTitle: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  optionDescription: {
    color: '#B0BEC5',
    marginTop: 4,
  },
  previewContainer: {
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#1B2A33',
    alignItems: 'center',
    marginBottom: 16,
  },
  previewImage: {
    width: '100%',
    height: 200,
    borderRadius: 8,
    marginBottom: 8,
  },
  textInput: {
    backgroundColor: '#1B2A33',
    marginBottom: 16,
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 'auto',
  },
  backButton: {
    flex: 1,
    borderRadius: 12,
  },
  backButtonOutline: {
    borderColor: '#13c8ec',
  },
  continueButton: {
    flex: 2,
    borderRadius: 12,
  },
  buttonContent: {
    paddingVertical: 8,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  loadingText: {
    color: '#FFFFFF',
    marginTop: 24,
    textAlign: 'center',
  },
  loadingSubtext: {
    color: '#B0BEC5',
    marginTop: 8,
    textAlign: 'center',
  },
});
