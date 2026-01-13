export type LeaderboardMode = 'weight' | 'streak';
export type WeightPeriod = 'M' | '6M' | 'Y' | 'All';
export type StreakPeriod = 'W' | 'M' | '6M' | 'Y';
export type LeaderboardPeriod = WeightPeriod | StreakPeriod;

export interface LeaderboardEntry {
  user_id: string;
  name: string;
  profile_picture_url?: string | null;
  rank: number;
  is_current_user?: boolean;
  // Weight mode fields
  starting_weight_kg?: number;
  current_weight_kg?: number;
  weight_change_kg?: number;
  progress_toward_goal?: number;
  goal?: 'lose_weight' | 'gain_weight' | 'maintain';
  // Streak mode fields
  current_streak?: number;
  longest_streak?: number;
  consistency_percentage?: number;
  active_days?: number;
  days_in_period?: number;
}

export interface ChartDataPoint {
  date: string;
  label: string;
  value: number;
}

export interface LeaderboardData {
  success: boolean;
  mode: LeaderboardMode;
  period: LeaderboardPeriod;
  user_rank: number;
  user_data: LeaderboardEntry;
  friends: LeaderboardEntry[];
  chart_data: ChartDataPoint[];
}

export interface Friend {
  id: string;
  name: string;
  profile_picture_url?: string | null;
  friends_since?: string;
}

export interface FriendsResponse {
  success: boolean;
  contacts_synced: boolean;
  friends_count: number;
  friends: Friend[];
}

export interface SyncContactsResponse {
  success: boolean;
  contacts_stored: number;
  friends_found: number;
  friends: Friend[];
}

export interface ProfilePictureUploadResponse {
  success: boolean;
  upload_url: string;
  file_url: string;
  key: string;
}
