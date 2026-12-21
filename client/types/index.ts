// Core types for Asrapa Music Admin Dashboard

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  avatar?: string;
  isActive: boolean;
  createdAt: string;
  lastLogin?: string;
  firstName?: string;
  lastName?: string;
  department?: string;
  permissions?: string[];
  isEmailVerified?: boolean;
  lastLoginAt?: string;
  phoneNumber?: string;
  passwordChangedAt?: string;
  updatedAt?: string;
  loginAttempts?: number;
  fullName?: string;
  isLocked?: boolean;
  /** Set when admin creates account with a temporary password; agent must change on first login */
  mustChangePassword?: boolean;
}

export interface Artist {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  monthlyListeners: number;
  totalStreams: number;
  isVerified: boolean;
  isActive: boolean;
  createdAt: string;
}

export interface Song {
  id: string;
  title: string;
  artist: Artist;
  album?: string;
  duration: number;
  genre: string;
  streams: number;
  isActive: boolean;
  createdAt: string;
  coverArt?: string;
}

export interface Album {
  id: string;
  title: string;
  artist: Artist;
  songs: Song[];
  coverArt?: string;
  releaseDate: string;
  totalStreams: number;
  isActive: boolean;
}

export interface DashboardMetrics {
  totalRevenue: number;
  totalArtists: number;
  totalAlbums: number;
  totalSongs: number;
  totalDownloads: number;
  activeUsers: number;
  newUserSignups: number;
  totalStreams: number;
}

export interface MenuItem {
  id: string;
  label: string;
  icon: string;
  path: string;
  roles: UserRole[];
  section?: 'new';
  children?: MenuItem[];
}

export interface ApiResponse<T> {
  data: T;
  message: string;
  success: boolean;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

/** Payload when super_admin creates a payment agent account */
export interface CreateAgentAccountRequest {
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  temporaryPassword: string;
  role: 'payment_agent';
  department?: string;
}

// API Response for login
export interface AdminData {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  department: string;
  permissions: string[];
  isEmailVerified: boolean;
  lastLoginAt: string;
  mustChangePassword?: boolean;
}

export interface AdminLoginData {
  admin: AdminData;
  accessToken: string;
  refreshToken?: string;
  tokenType: string;
  expiresIn: string;
}

export interface AdminLoginResponse {
  status: string;
  message: string;
  timestamp: string;
  data: AdminLoginData;
}

export interface AdminProfileData {
  profilePicture: {
    url: string | null;
    public_id: string | null;
  };
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  role: string;
  permissions: string[];
  department: string;
  isActive: boolean;
  isEmailVerified: boolean;
  passwordChangedAt: string;
  createdAt: string;
  updatedAt: string;
  lastLoginAt: string;
  loginAttempts: number;
  fullName: string;
  isLocked: boolean;
  id: string;
  mustChangePassword?: boolean;
}

export interface AdminProfileResponse {
  status: string;
  message: string;
  timestamp: string;
  data: AdminProfileData;
}

// Frontend Login Response (transformed from API)
export interface LoginResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}

export interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshTokenValue: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

export interface ThemeState {
  theme: 'light' | 'dark';
  systemTheme: boolean;
}

export type UserRole = 'super_admin' | 'admin' | 'moderator' | 'analyst' | 'payment_agent' | 'radio_partner';

export type ClientType = 'user' | 'artist' | 'advertiser';

export type SubscriptionPlan = 'free' | 'premium' | 'family' | 'artist_pro' | 'advertiser_starter' | 'advertiser_pro';

export interface AgentClient {
  id: string;
  name: string;
  email: string;
  phone: string;
  clientType: ClientType;
  subscriptionPlan?: SubscriptionPlan;
  subscriptionStatus: 'active' | 'pending' | 'expired' | 'none';
  onboardedAt: string;
  lastActivityAt?: string;
}

export interface AgentTransaction {
  id: string;
  transactionId: string;
  clientName: string;
  clientType: ClientType;
  plan: SubscriptionPlan;
  amount: number;
  paymentMethod: 'cash' | 'mobile_money' | 'bank_transfer' | 'card';
  status: 'completed' | 'pending' | 'failed';
  createdAt: string;
}

export interface AgentDashboardStats {
  totalClients: number;
  onboardedToday: number;
  activeSubscriptions: number;
  monthlyCommission: number;
  pendingOnboardings: number;
  usersOnboarded: number;
  artistsOnboarded: number;
  advertisersOnboarded: number;
}

export interface OnboardingFormData {
  fullName: string;
  email: string;
  phone: string;
  dateOfBirth?: string;
  location?: string;
  clientType: ClientType;
  subscriptionPlan?: SubscriptionPlan;
  paymentMethod?: 'cash' | 'mobile_money' | 'bank_transfer' | 'card';
  notes?: string;
  // Artist-specific
  stageName?: string;
  genre?: string;
  // Advertiser-specific
  companyName?: string;
  businessType?: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  timestamp: string;
  isRead: boolean;
}

export interface SearchFilters {
  query?: string;
  role?: UserRole;
  status?: 'active' | 'inactive';
  dateFrom?: string;
  dateTo?: string;
}

export interface TableColumn<T> {
  key: keyof T;
  label: string;
  sortable?: boolean;
  render?: (value: any, item: T) => React.ReactNode;
}

export interface SortConfig {
  key: string;
  direction: 'asc' | 'desc';
}
