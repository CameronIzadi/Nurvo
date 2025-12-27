import axios, { AxiosInstance } from 'axios';
import * as SecureStore from 'expo-secure-store';
import { API_URL } from '../config/constants';

class ApiService {
  private client: AxiosInstance;
  private dashboardCache?: { data: any; timestamp: number };
  private dashboardTtlMs = 45 * 1000;

  constructor() {
    this.client = axios.create({
      baseURL: API_URL,
      timeout: 60000, // 60 seconds for Gemini API calls
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Add auth token to requests
    this.client.interceptors.request.use(async (config) => {
      const token = await SecureStore.getItemAsync('auth_token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    });

    // Handle 401 errors
    this.client.interceptors.response.use(
      (response) => response,
      async (error) => {
        if (error.response?.status === 401) {
          await SecureStore.deleteItemAsync('auth_token');
          // TODO: Redirect to login
        }
        return Promise.reject(error);
      }
    );
  }

  // ============ AUTH ============

  async login(identifier: string, password: string) {
    const response = await this.client.post('/auth/login', { identifier, password });
    return response.data;
  }

  async signup(email: string, password: string, username: string) {
    const response = await this.client.post('/auth/signup', { email, password, username });
    return response.data;
  }

  async logout() {
    await this.client.post('/auth/logout');
  }

  // ============ USER ============

  async getProfile() {
    const response = await this.client.get('/user/profile');
    return response.data;
  }

  async updateProfile(profileData: any) {
    const response = await this.client.put('/user/profile', profileData);
    return response.data;
  }

  async getUsage() {
    const response = await this.client.get('/user/usage');
    return response.data;
  }

  // ============ PROGRAMS ============

  // ============ FOOD ============

  async analyzeFood(imageBase64: string) {
    const response = await this.client.post('/food/analyze', {
      image: imageBase64,
    });
    return response.data;
  }

  async getFoodUploadUrl(contentType = 'image/jpeg', fileExtension = 'jpg') {
    const response = await this.client.post('/food/upload-url', {
      content_type: contentType,
      file_extension: fileExtension,
    });
    return response.data;
  }

  async saveMeal(mealData: any) {
    const response = await this.client.post('/food/log', mealData);
    return response.data;
  }

  async getMeals(startDate: string, endDate: string) {
    const response = await this.client.get('/food/meals', {
      params: { startDate, endDate },
    });
    return response.data;
  }

  // ============ FOODY FINDS ============

  async getFoodyFindsNearby(latitude: number, longitude: number, radius = 5000) {
    const response = await this.client.get('/foody-finds/nearby', {
      params: { latitude, longitude, radius },
    });
    return response.data;
  }

  async analyzeFoodyFindsRestaurants(
    latitude: number,
    longitude: number,
    options?: { mealWindow?: string; radiusMeters?: number; serviceStyle?: string }
  ) {
    const timezoneOffsetMinutes = new Date().getTimezoneOffset();
    // Calls backend which uses Gemini Flash to:
    // 1. Fetch nearby restaurants from Google Places
    // 2. Get user's remaining macros, allergies, conditions
    // 3. Use Gemini to analyze and score each restaurant
    // 4. Return recommendations with match scores and suggested menu items
    const response = await this.client.post('/foody-finds/analyze', {
      latitude,
      longitude,
      radius: options?.radiusMeters,
      meal_window: options?.mealWindow,
      service_style: options?.serviceStyle,
      timezone_offset_minutes: timezoneOffsetMinutes,
    });
    return response.data;
  }

  async getRestaurantRecommendations(
    restaurantId: string,
    restaurantName: string,
    options?: { mealWindow?: string }
  ) {
    const timezoneOffsetMinutes = new Date().getTimezoneOffset();
    // Calls backend which uses Gemini Flash to:
    // 1. Analyze specific restaurant's menu
    // 2. Consider user's remaining macros, allergies, conditions
    // 3. Return personalized menu recommendations with nutritional info
    const response = await this.client.post('/foody-finds/restaurant-recommendations', {
      restaurant_id: restaurantId,
      restaurant_name: restaurantName,
      meal_window: options?.mealWindow,
      timezone_offset_minutes: timezoneOffsetMinutes,
    });
    return response.data;
  }

  async getFoodyFindsPhoto(photoReference: string, maxWidth = 600) {
    const response = await this.client.get('/foody-finds/photo', {
      params: { photo_reference: photoReference, max_width: maxWidth },
    });
    return response.data;
  }

  // ============ DASHBOARD ============

  async getDashboard(force = false) {
    if (!force && this.dashboardCache) {
      const age = Date.now() - this.dashboardCache.timestamp;
      if (age < this.dashboardTtlMs) {
        return this.dashboardCache.data;
      }
    }
    const timezoneOffsetMinutes = new Date().getTimezoneOffset();
    const response = await this.client.get('/dashboard', {
      params: { timezone_offset_minutes: timezoneOffsetMinutes },
    });
    if (response.data?.success) {
      this.dashboardCache = { data: response.data, timestamp: Date.now() };
    }
    return response.data;
  }

  async getWeeklyRecap(weekStart?: string) {
    const timezoneOffsetMinutes = new Date().getTimezoneOffset();
    const response = await this.client.get('/dashboard/weekly-recap', {
      params: {
        week_start: weekStart,
        timezone_offset_minutes: timezoneOffsetMinutes,
      },
    });
    return response.data;
  }

  async getNextStep() {
    const timezoneOffsetMinutes = new Date().getTimezoneOffset();
    const response = await this.client.get('/dashboard/next-step', {
      params: { timezone_offset_minutes: timezoneOffsetMinutes },
    });
    return response.data;
  }

  async reportWeight(weightKg: number) {
    const response = await this.client.post('/weight/feedback', {
      reported_weight_kg: weightKg,
    });
    return response.data;
  }

  // ============ CHAT ============

  async sendChatMessage(message: string) {
    const response = await this.client.post('/chat/message', { message });
    return response.data;
  }

  async getChatHistory() {
    const response = await this.client.get('/chat/history');
    return response.data;
  }

  // ============ SUBSCRIPTION ============

  async verifyPurchase(purchaseData: any) {
    const response = await this.client.post('/subscription/verify', purchaseData);
    return response.data;
  }

  async getSubscriptionStatus() {
    const response = await this.client.get('/subscription/status');
    return response.data;
  }
}

export const api = new ApiService();
