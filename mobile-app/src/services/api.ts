import axios, { AxiosInstance, AxiosRequestConfig } from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import * as SecureStore from 'expo-secure-store';
import * as FileSystem from 'expo-file-system/legacy';
import { API_URL } from '../config/constants';

const IDEMPOTENT_METHODS = new Set(['get', 'head', 'options']);
const RETRY_STATUS_CODES = new Set([408, 429, 500, 502, 503, 504]);
const MAX_RETRIES = 3;
const BASE_DELAY_MS = 300;
const JITTER_MS = 200;
const PERSISTED_CACHE_TTL_MS = 5 * 60 * 1000;
const DASHBOARD_CACHE_KEY = 'dashboard_cache_v1';
const PROFILE_CACHE_KEY = 'profile_cache_v1';
const USAGE_CACHE_KEY = 'usage_cache_v1';
const OFFLINE_QUEUE_KEY = 'offline_queue_v1';
const OFFLINE_RETRY_BASE_MS = 2000;
const OFFLINE_RETRY_MAX_MS = 60 * 1000;
const OFFLINE_RETRY_JITTER_MS = 1000;

type OfflineQueueItem = {
  id: string;
  type: 'saveMeal' | 'reportWeight';
  payload: any;
  createdAt: number;
  retryCount: number;
  nextAttemptAt: number | null;
};

type RequestConfig = AxiosRequestConfig & {
  skipRetry?: boolean;
  __retryCount?: number;
};

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const isIdempotent = (method?: string) =>
  method ? IDEMPOTENT_METHODS.has(method.toLowerCase()) : false;

const shouldRetry = (error: any) => {
  const status = error?.response?.status;
  if (status && RETRY_STATUS_CODES.has(status)) {
    return true;
  }
  if (!error?.response) {
    const code = error?.code;
    if (code === 'ECONNABORTED' || code === 'ERR_NETWORK') {
      return true;
    }
  }
  return false;
};

const getOfflineBackoffMs = (retryCount: number) => {
  const exponent = Math.max(0, retryCount - 1);
  const backoff = Math.min(OFFLINE_RETRY_MAX_MS, OFFLINE_RETRY_BASE_MS * 2 ** exponent);
  const jitter = Math.floor(Math.random() * OFFLINE_RETRY_JITTER_MS);
  return backoff + jitter;
};

const normalizeOfflineQueueItem = (item: any): OfflineQueueItem | null => {
  if (!item || !item.type || !item.payload) {
    return null;
  }
  return {
    id: item.id || `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    type: item.type,
    payload: item.payload,
    createdAt: item.createdAt || Date.now(),
    retryCount: Number.isFinite(item.retryCount) ? item.retryCount : 0,
    nextAttemptAt: Number.isFinite(item.nextAttemptAt) ? item.nextAttemptAt : null,
  };
};

class ApiService {
  private client: AxiosInstance;
  private dashboardCache?: { data: any; timestamp: number };
  private dashboardTtlMs = 45 * 1000;
  private onUnauthorized?: () => void;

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
          this.clearCache();
          if (this.onUnauthorized) {
            this.onUnauthorized();
          }
        }

        const config: RequestConfig = error.config || {};
        if (config.skipRetry || !isIdempotent(config.method) || !shouldRetry(error)) {
          return Promise.reject(error);
        }

        config.__retryCount = config.__retryCount || 0;
        if (config.__retryCount >= MAX_RETRIES) {
          return Promise.reject(error);
        }

        config.__retryCount += 1;
        const backoff = BASE_DELAY_MS * 2 ** (config.__retryCount - 1);
        const jitter = Math.floor(Math.random() * JITTER_MS);
        await delay(backoff + jitter);
        return this.client(config);
      }
    );
  }

  setUnauthorizedHandler(handler?: () => void) {
    this.onUnauthorized = handler;
  }

  private async isOnline() {
    const state = await NetInfo.fetch();
    return Boolean(state.isConnected && state.isInternetReachable !== false);
  }

  private async readCache(key: string, allowStale = false) {
    try {
      const raw = await AsyncStorage.getItem(key);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!allowStale && parsed.timestamp && Date.now() - parsed.timestamp > PERSISTED_CACHE_TTL_MS) {
        return null;
      }
      return parsed.data ?? null;
    } catch (error) {
      console.warn('Cache read failed:', error);
      return null;
    }
  }

  private async writeCache(key: string, data: any) {
    try {
      await AsyncStorage.setItem(
        key,
        JSON.stringify({ data, timestamp: Date.now() })
      );
    } catch (error) {
      console.warn('Cache write failed:', error);
    }
  }

  private async getOfflineQueue(): Promise<OfflineQueueItem[]> {
    try {
      const raw = await AsyncStorage.getItem(OFFLINE_QUEUE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        return [];
      }
      return parsed
        .map(normalizeOfflineQueueItem)
        .filter((item): item is OfflineQueueItem => Boolean(item));
    } catch (error) {
      console.warn('Offline queue read failed:', error);
      return [];
    }
  }

  private async setOfflineQueue(queue: OfflineQueueItem[]) {
    try {
      await AsyncStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(queue));
    } catch (error) {
      console.warn('Offline queue write failed:', error);
    }
  }

  private buildQueueItem(type: OfflineQueueItem['type'], payload: any): OfflineQueueItem {
    return {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      type,
      payload,
      createdAt: Date.now(),
      retryCount: 0,
      nextAttemptAt: null,
    };
  }

  async uploadMealImage(imageUri: string) {
    // Extract extension from URI, handling query params and edge cases
    const uriWithoutQuery = imageUri.split('?')[0];
    const lastDotIndex = uriWithoutQuery.lastIndexOf('.');
    let rawExtension = lastDotIndex > 0 ? uriWithoutQuery.slice(lastDotIndex + 1).toLowerCase() : '';

    // Normalize extension - HEIC/HEIF should be treated as JPEG (iOS converts on upload)
    // Only allow jpg, jpeg, png - default to jpg for anything else
    let extension: string;
    let contentType: string;
    if (rawExtension === 'png') {
      extension = 'png';
      contentType = 'image/png';
    } else if (rawExtension === 'jpg' || rawExtension === 'jpeg') {
      extension = 'jpg';
      contentType = 'image/jpeg';
    } else {
      // HEIC, HEIF, or unknown - default to jpg (expo handles conversion)
      extension = 'jpg';
      contentType = 'image/jpeg';
    }

    const uploadResponse = await this.getFoodUploadUrl(contentType, extension);

    if (!uploadResponse?.success || !uploadResponse.upload_url || !uploadResponse.file_url) {
      throw new Error(uploadResponse?.error || 'Failed to get upload URL');
    }

    const uploadResult = await FileSystem.uploadAsync(
      uploadResponse.upload_url,
      imageUri,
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
  }

  async flushOfflineQueue() {
    const online = await this.isOnline();
    if (!online) {
      return;
    }
    const queue = await this.getOfflineQueue();
    if (!queue.length) {
      return;
    }
    const now = Date.now();
    const remaining: OfflineQueueItem[] = [];
    for (const item of queue) {
      if (item.nextAttemptAt && now < item.nextAttemptAt) {
        remaining.push(item);
        continue;
      }
      try {
        if (item.type === 'saveMeal') {
          const payload = { ...item.payload };
          if (payload.image_uri && !payload.image_url) {
            const uploadedUrl = await this.uploadMealImage(payload.image_uri);
            payload.image_url = uploadedUrl;
          }
          delete payload.image_uri;
          await this.client.post('/food/log', payload, { skipRetry: true } as RequestConfig);
        } else if (item.type === 'reportWeight') {
          await this.client.post('/weight/feedback', item.payload, { skipRetry: true } as RequestConfig);
        }
      } catch (error) {
        const nextRetry = item.retryCount + 1;
        const delayMs = getOfflineBackoffMs(nextRetry);
        remaining.push({
          ...item,
          retryCount: nextRetry,
          nextAttemptAt: now + delayMs,
        });
      }
    }
    await this.setOfflineQueue(remaining);
  }

  // ============ AUTH ============

  async login(email: string, password: string) {
    const response = await this.client.post('/auth/login', { email, password });
    return response.data;
  }

  async signup(email: string, password: string, name: string) {
    const response = await this.client.post('/auth/signup', { email, password, name });
    return response.data;
  }

  async socialAuth(provider: 'google' | 'apple', idToken: string, name?: string) {
    const response = await this.client.post('/auth/social', {
      provider,
      id_token: idToken,
      name,
    });
    return response.data;
  }

  async logout() {
    await this.client.post('/auth/logout');
  }

  clearCache() {
    this.dashboardCache = undefined;
    AsyncStorage.multiRemove([
      DASHBOARD_CACHE_KEY,
      PROFILE_CACHE_KEY,
      USAGE_CACHE_KEY,
      OFFLINE_QUEUE_KEY,
    ]).catch((error) => {
      console.warn('Cache clear failed:', error);
    });
  }

  // ============ USER ============

  async getProfile() {
    const online = await this.isOnline();
    if (!online) {
      const cached = await this.readCache(PROFILE_CACHE_KEY, true);
      if (cached) {
        return cached;
      }
      return { success: false, offline: true };
    }
    const response = await this.client.get('/user/profile');
    if (response.data?.success) {
      await this.writeCache(PROFILE_CACHE_KEY, response.data);
    }
    return response.data;
  }

  async updateProfile(profileData: any) {
    const response = await this.client.put('/user/profile', profileData);
    return response.data;
  }

  async getUsage() {
    const online = await this.isOnline();
    if (!online) {
      const cached = await this.readCache(USAGE_CACHE_KEY, true);
      if (cached) {
        return cached;
      }
      return { success: false, offline: true };
    }
    const response = await this.client.get('/user/usage');
    if (response.data?.success) {
      await this.writeCache(USAGE_CACHE_KEY, response.data);
    }
    return response.data;
  }

  // ============ WATER INTAKE ============

  async updateWater(date: string, waterCups: number) {
    const response = await this.client.put('/user/water', {
      date,
      water_cups: waterCups,
    });
    return response.data;
  }

  // ============ PROFILE PICTURE ============

  async getProfilePictureUploadUrl(contentType = 'image/jpeg', fileExtension = 'jpg') {
    const response = await this.client.post('/user/profile-picture', {
      content_type: contentType,
      file_extension: fileExtension,
    });
    return response.data;
  }

  async uploadProfilePicture(imageUri: string) {
    // Extract extension from URI
    const uriWithoutQuery = imageUri.split('?')[0];
    const lastDotIndex = uriWithoutQuery.lastIndexOf('.');
    let rawExtension = lastDotIndex > 0 ? uriWithoutQuery.slice(lastDotIndex + 1).toLowerCase() : '';

    let extension: string;
    let contentType: string;
    if (rawExtension === 'png') {
      extension = 'png';
      contentType = 'image/png';
    } else {
      extension = 'jpg';
      contentType = 'image/jpeg';
    }

    const uploadResponse = await this.getProfilePictureUploadUrl(contentType, extension);

    if (!uploadResponse?.success || !uploadResponse.upload_url || !uploadResponse.file_url) {
      throw new Error(uploadResponse?.error || 'Failed to get upload URL');
    }

    const uploadResult = await FileSystem.uploadAsync(
      uploadResponse.upload_url,
      imageUri,
      {
        httpMethod: 'PUT',
        headers: { 'Content-Type': contentType },
        uploadType: FileSystem.FileSystemUploadType.BINARY_CONTENT,
      }
    );

    if (uploadResult.status < 200 || uploadResult.status >= 300) {
      throw new Error('Profile picture upload failed');
    }

    return uploadResponse.file_url as string;
  }

  // ============ PROGRESS PHOTOS ============

  async getProgressPhotoUploadUrl(
    photoType: 'before' | 'progress' | 'after' = 'progress',
    contentType = 'image/jpeg',
    fileExtension = 'jpg',
    weightKg?: number
  ) {
    const response = await this.client.post('/user/progress-photo', {
      content_type: contentType,
      file_extension: fileExtension,
      photo_type: photoType,
      weight_kg: weightKg,
    });
    return response.data;
  }

  async uploadProgressPhoto(
    imageUri: string,
    photoType: 'before' | 'progress' | 'after' = 'progress',
    weightKg?: number
  ) {
    // Extract extension from URI
    const uriWithoutQuery = imageUri.split('?')[0];
    const lastDotIndex = uriWithoutQuery.lastIndexOf('.');
    let rawExtension = lastDotIndex > 0 ? uriWithoutQuery.slice(lastDotIndex + 1).toLowerCase() : '';

    let extension: string;
    let contentType: string;
    if (rawExtension === 'png') {
      extension = 'png';
      contentType = 'image/png';
    } else {
      extension = 'jpg';
      contentType = 'image/jpeg';
    }

    const uploadResponse = await this.getProgressPhotoUploadUrl(photoType, contentType, extension, weightKg);

    if (!uploadResponse?.success || !uploadResponse.upload_url || !uploadResponse.file_url) {
      throw new Error(uploadResponse?.error || 'Failed to get upload URL');
    }

    const uploadResult = await FileSystem.uploadAsync(
      uploadResponse.upload_url,
      imageUri,
      {
        httpMethod: 'PUT',
        headers: { 'Content-Type': contentType },
        uploadType: FileSystem.FileSystemUploadType.BINARY_CONTENT,
      }
    );

    if (uploadResult.status < 200 || uploadResult.status >= 300) {
      throw new Error('Progress photo upload failed');
    }

    return {
      file_url: uploadResponse.file_url as string,
      photo: uploadResponse.photo,
    };
  }

  async getProgressPhotos() {
    const response = await this.client.get('/user/progress-photos');
    return response.data;
  }

  // ============ CONTACTS & FRIENDS ============

  async syncContacts(phoneHashes: string[], userPhoneHash?: string) {
    const response = await this.client.post('/user/contacts/sync', {
      phone_hashes: phoneHashes,
      user_phone_hash: userPhoneHash,
    });
    return response.data;
  }

  async getFriends() {
    const response = await this.client.get('/user/friends');
    return response.data;
  }

  // ============ LEADERBOARD ============

  async getLeaderboard(mode: 'weight' | 'streak', period: string) {
    const response = await this.client.get('/leaderboard', {
      params: { mode, period },
    });
    return response.data;
  }

  // ============ PROGRAMS ============

  // ============ FOOD ============

  async analyzeFood(formData: FormData, options?: { onUploadProgress?: (progressEvent: any) => void }) {
    const response = await this.client.post('/food/analyze', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: options?.onUploadProgress,
    });
    return response.data;
  }

  async lookupBarcode(barcode: string) {
    const response = await this.client.post('/food/barcode', { barcode });
    return response.data;
  }

  async getFoodUploadUrl(contentType = 'image/jpeg', fileExtension = 'jpg') {
    const response = await this.client.post('/food/upload-url', {
      content_type: contentType,
      file_extension: fileExtension,
    });
    return response.data;
  }

  async saveMeal(mealData: any, options?: { imageUri?: string }) {
    const online = await this.isOnline();
    if (!online) {
      const queue = await this.getOfflineQueue();
      queue.push(
        this.buildQueueItem('saveMeal', {
          ...mealData,
          image_uri: options?.imageUri || null,
        })
      );
      await this.setOfflineQueue(queue);
      return { success: true, queued: true };
    }
    const payload = { ...mealData };
    if (options?.imageUri && !payload.image_url) {
      payload.image_url = await this.uploadMealImage(options.imageUri);
    }
    const response = await this.client.post('/food/log', payload, { skipRetry: true } as RequestConfig);
    return response.data;
  }

  async getMeals(startDate?: string, endDate?: string, options?: { limit?: number; cursor?: string }) {
    const params: Record<string, string | number | undefined> = {};
    const timezoneOffsetMinutes = new Date().getTimezoneOffset();
    if (startDate) params.startDate = startDate;
    if (endDate) params.endDate = endDate;
    if (options?.limit) params.limit = options.limit;
    if (options?.cursor) params.cursor = options.cursor;
    params.timezone_offset_minutes = timezoneOffsetMinutes;
    const response = await this.client.get('/food/meals', { params });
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
    options?: { mealWindow?: string; formattedAddress?: string }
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
      formatted_address: options?.formattedAddress,
      timezone_offset_minutes: timezoneOffsetMinutes,
    });
    return response.data;
  }

  async getFoodyFindsPhoto(
    photoReference: string,
    maxWidth = 600,
    options?: { signal?: AbortSignal }
  ) {
    const response = await this.client.get('/foody-finds/photo', {
      params: { photo_reference: photoReference, max_width: maxWidth },
      signal: options?.signal,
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
    const online = await this.isOnline();
    if (!online) {
      const cached = await this.readCache(DASHBOARD_CACHE_KEY, true);
      if (cached) {
        return cached;
      }
      return { success: false, offline: true };
    }
    const timezoneOffsetMinutes = new Date().getTimezoneOffset();
    const response = await this.client.get('/dashboard', {
      params: { timezone_offset_minutes: timezoneOffsetMinutes },
    });
    if (response.data?.success) {
      this.dashboardCache = { data: response.data, timestamp: Date.now() };
      await this.writeCache(DASHBOARD_CACHE_KEY, response.data);
    }
    return response.data;
  }

  async getWeeklyRecap(weekStart?: string, options?: { checkOnly?: boolean }) {
    const timezoneOffsetMinutes = new Date().getTimezoneOffset();
    const response = await this.client.get('/dashboard/weekly-recap', {
      params: {
        week_start: weekStart,
        timezone_offset_minutes: timezoneOffsetMinutes,
        check_only: options?.checkOnly ? 'true' : undefined,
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
    const online = await this.isOnline();
    const payload = { reported_weight_kg: weightKg };
    if (!online) {
      const queue = await this.getOfflineQueue();
      queue.push(this.buildQueueItem('reportWeight', payload));
      await this.setOfflineQueue(queue);
      return { success: true, queued: true };
    }
    const response = await this.client.post('/weight/feedback', payload, { skipRetry: true } as RequestConfig);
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

  async submitFeedback(data: { message: string; email?: string; type?: string }) {
    const response = await this.client.post('/user/feedback', data);
    return response.data;
  }
}

export const api = new ApiService();
