import { MenuItem, UserRole, SubscriptionPlan } from "@/types";
import {
  Home,
  BarChart3,
  Upload,
  Music2,
  Users,
  Megaphone,
  Banknote,
  UserCircle,
  HelpCircle,
  LogOut,
  Settings,
  Shield,
  TrendingUp,
  FileText,
  Calendar,
  UserPlus,
  CreditCard,
  ClipboardList,
  Headphones,
  Mic2,
  Building2,
  Tags,
  Clapperboard,
  ShieldCheck,
  Sparkles,
  Award,
  Wallet,
  ShoppingBag,
  Store,
  Signpost,
  PieChart,
  Radio,
  Podcast,
  Smartphone,
  Gift,
  BadgeCheck,
  History,
} from "lucide-react";

export const APP_NAME = "Asrapa";
export const APP_NAME_FULL = "Asrapa";

// API Configuration
// In production: use https://api.asrapa.com
// In development: use http://localhost:4000
const getApiBaseUrl = () => {
  if (import.meta.env.VITE_API_BASE_URL) {
    return import.meta.env.VITE_API_BASE_URL;
  }

  // Check if we're in production or development
  const isProduction =
    window.location.hostname !== "localhost" &&
    window.location.hostname !== "127.0.0.1";

  if (isProduction) {
    return "https://api.asrapa.com/api/v1";
  }

  return "http://localhost:4000/api/v1";
};

export const API_BASE_URL = getApiBaseUrl();

// Authentication
export const AUTH_TOKEN_KEY = "asra_auth_token";
export const REFRESH_TOKEN_KEY = "asra_refresh_token";

// User Roles
export const USER_ROLES: Record<UserRole, string> = {
  super_admin: "Super administrateur",
  admin: "Administrateur",
  moderator: "Modérateur",
  analyst: "Analyste",
  payment_agent: "Agent de paiement",
  radio_partner: "Radio partenaire",
};

// Menu Items Configuration
export const MENU_ITEMS: MenuItem[] = [
  {
    id: "dashboard",
    label: "Tableau de bord",
    icon: "Home",
    path: "/dashboard",
    roles: ["super_admin", "admin", "moderator", "analyst"],
  },
  {
    id: "analytics",
    label: "Analytique",
    icon: "BarChart3",
    path: "/analytics",
    roles: ["super_admin", "admin", "analyst"],
  },
  {
    id: "music-upload",
    label: "Approbation des téléversements",
    icon: "Upload",
    path: "/music-upload",
    roles: ["super_admin", "admin", "moderator"],
  },
  {
    id: "lyrics",
    label: "Paroles des chansons",
    icon: "FileText",
    path: "/lyrics",
    roles: ["super_admin", "admin", "moderator"],
  },
  {
    id: "genre-management",
    label: "Gestion des genres",
    icon: "Tags",
    path: "/genre-management",
    roles: ["super_admin", "admin", "moderator"],
  },
  {
    id: "playlist-management",
    label: "Gestion des playlists AsraPa",
    icon: "Music2",
    path: "/playlist-management",
    roles: ["super_admin", "admin", "moderator"],
  },
  {
    id: "artist-management",
    label: "Gestion des artistes/utilisateurs",
    icon: "Users",
    path: "/artist-management",
    roles: ["super_admin", "admin", "moderator"],
  },
  {
    id: "promotion",
    label: "Promotion",
    icon: "Megaphone",
    path: "/promotion",
    roles: ["super_admin", "admin"],
  },
  {
    id: "payments",
    label: "Paiements",
    icon: "Banknote",
    path: "/payments",
    roles: ["super_admin", "admin"],
  },
  {
    id: "admin-users",
    label: "Utilisateurs admin",
    icon: "UserCircle",
    path: "/admin-users",
    roles: ["super_admin"],
  },
  {
    id: "moderation",
    label: "Modération",
    icon: "ShieldCheck",
    path: "/moderation",
    roles: ["super_admin", "admin", "moderator"],
    section: "new",
  },
  {
    id: "shorts-community",
    label: "Vibes et communauté",
    icon: "Clapperboard",
    path: "/shorts-community",
    roles: ["super_admin", "admin", "moderator", "analyst"],
    section: "new",
  },
  {
    id: "studio-ia",
    label: "Studio IA",
    icon: "Sparkles",
    path: "/studio-ia",
    roles: ["super_admin", "admin"],
    section: "new",
  },
  {
    id: "awards",
    label: "AsraPa Legend",
    icon: "Award",
    path: "/awards",
    roles: ["super_admin", "admin"],
    section: "new",
  },
  {
    id: "regie",
    label: "AsraPa Régie",
    icon: "Signpost",
    path: "/regie",
    roles: ["super_admin", "admin"],
    section: "new",
  },
  {
    id: "prepaid",
    label: "AsraPa prépayée",
    icon: "Wallet",
    path: "/prepaid",
    roles: ["super_admin", "admin"],
    section: "new",
  },
  {
    id: "shop",
    label: "Boutique",
    icon: "ShoppingBag",
    path: "/shop",
    roles: ["super_admin", "admin"],
    section: "new",
  },
  {
    id: "revenue",
    label: "Répartition des revenus",
    icon: "PieChart",
    path: "/revenue",
    roles: ["super_admin", "admin"],
    section: "new",
  },
  {
    id: "replay",
    label: "Replay Radio",
    icon: "Radio",
    path: "/replay",
    roles: ["super_admin", "admin", "moderator"],
    section: "new",
  },
  {
    id: "podcasts",
    label: "Podcasts et sketchs",
    icon: "Podcast",
    path: "/podcasts",
    roles: ["super_admin", "admin", "moderator"],
    section: "new",
  },
  {
    id: "resellers",
    label: "Revendeurs",
    icon: "Store",
    path: "/resellers",
    roles: ["super_admin"],
    section: "new",
  },
  {
    id: "verified",
    label: "Badge vérifié",
    icon: "BadgeCheck",
    path: "/verified",
    roles: ["super_admin", "admin"],
    section: "new",
  },
  {
    id: "janviose",
    label: "La Janviose",
    icon: "Gift",
    path: "/janviose",
    roles: ["super_admin", "admin"],
    section: "new",
  },
  {
    id: "app-update",
    label: "Annonce de mise à jour",
    icon: "Smartphone",
    path: "/app-update",
    roles: ["super_admin"],
    section: "new",
  },
  {
    id: "journal",
    label: "Journal des créations",
    icon: "History",
    path: "/journal",
    roles: ["super_admin"],
    section: "new",
  },
];

// Agent App Menu Items
export const AGENT_MENU_ITEMS: MenuItem[] = [
  {
    id: "agent-dashboard",
    label: "Tableau de bord",
    icon: "Home",
    path: "/agent/dashboard",
    roles: ["payment_agent"],
  },
  {
    id: "agent-onboarding",
    label: "Intégrer des clients",
    icon: "UserPlus",
    path: "/agent/onboarding",
    roles: ["payment_agent"],
  },
  {
    id: "agent-clients",
    label: "Mes clients",
    icon: "Users",
    path: "/agent/clients",
    roles: ["payment_agent"],
  },
  {
    id: "agent-subscriptions",
    label: "Abonnements",
    icon: "CreditCard",
    path: "/agent/subscriptions",
    roles: ["payment_agent"],
  },
  {
    id: "agent-transactions",
    label: "Transactions",
    icon: "Banknote",
    path: "/agent/transactions",
    roles: ["payment_agent"],
  },
];

export const AGENT_ACCOUNT_MENU_ITEMS: MenuItem[] = [
  {
    id: "agent-help",
    label: "Aide et assistance",
    icon: "HelpCircle",
    path: "/agent/help",
    roles: ["payment_agent"],
  },
  {
    id: "agent-logout",
    label: "Se déconnecter",
    icon: "LogOut",
    path: "/logout",
    roles: ["payment_agent"],
  },
];

// Subscription plans available for agents to sell
export const SUBSCRIPTION_PLANS: Record<
  SubscriptionPlan,
  { label: string; price: number; clientTypes: string[] }
> = {
  free: { label: "Gratuit", price: 0, clientTypes: ["user"] },
  premium: { label: "Premium (Auditeur)", price: 3000, clientTypes: ["user"] },
  family: { label: "Formule Famille", price: 5000, clientTypes: ["user"] },
  artist_pro: { label: "Artiste Pro", price: 5000, clientTypes: ["artist"] },
  advertiser_starter: {
    label: "Annonceur Starter",
    price: 10000,
    clientTypes: ["advertiser"],
  },
  advertiser_pro: {
    label: "Annonceur Pro",
    price: 25000,
    clientTypes: ["advertiser"],
  },
};

export const ACCOUNT_MENU_ITEMS: MenuItem[] = [
  {
    id: "settings",
    label: "Paramètres",
    icon: "Settings",
    path: "/settings",
    roles: ["super_admin", "admin", "moderator", "analyst"],
  },
  {
    id: "help-support",
    label: "Aide et assistance",
    icon: "HelpCircle",
    path: "/help-support",
    roles: ["super_admin", "admin", "moderator", "analyst"],
  },
  {
    id: "logout",
    label: "Se déconnecter",
    icon: "LogOut",
    path: "/logout",
    roles: ["super_admin", "admin", "moderator", "analyst"],
  },
];

// Icon mapping for dynamic icon rendering
export const ICON_MAP = {
  Home,
  BarChart3,
  Upload,
  Music2,
  Users,
  Megaphone,
  Banknote,
  UserCircle,
  HelpCircle,
  LogOut,
  Settings,
  Shield,
  TrendingUp,
  FileText,
  Calendar,
  UserPlus,
  CreditCard,
  ClipboardList,
  Headphones,
  Mic2,
  Building2,
  Tags,
  Clapperboard,
  ShieldCheck,
  Sparkles,
  Award,
  Wallet,
  ShoppingBag,
  Store,
  Signpost,
  PieChart,
  Radio,
  Podcast,
  Smartphone,
  Gift,
  BadgeCheck,
  History,
};

// Table pagination
export const DEFAULT_PAGE_SIZE = 10;
export const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

// Date formats
export const DATE_FORMATS = {
  display: "MMM dd, yyyy",
  api: "yyyy-MM-dd",
  datetime: "MMM dd, yyyy HH:mm",
};

// File upload limits
export const UPLOAD_LIMITS = {
  maxFileSize: 50 * 1024 * 1024, // 50MB
  allowedAudioTypes: ["audio/mpeg", "audio/wav", "audio/flac", "audio/mp4"],
  allowedImageTypes: ["image/jpeg", "image/png", "image/webp"],
};

// Notification types
export const NOTIFICATION_TYPES = {
  SUCCESS: "success",
  ERROR: "error",
  WARNING: "warning",
  INFO: "info",
} as const;

// API endpoints
export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: "/admin/auth/login",
    REGISTER_ADMIN: "/admin/auth/register",
    LOGOUT: "/admin/auth/logout",
    REFRESH: "/admin/auth/refresh",
    PROFILE: "/admin/auth/me",
    UPDATE_PROFILE: "/admin/auth/me",
    UPLOAD_AVATAR: "/admin/auth/me/avatar",
    CHANGE_PASSWORD: "/admin/auth/change-password",
  },
  USERS: {
    LIST: "/admin/users",
    DETAIL: "/admin/users/:id",
  },
  ARTISTS: {
    LIST: "/artists",
    CREATE: "/artists",
    UPDATE: "/artists/:id",
    DELETE: "/artists/:id",
  },
  SONGS: {
    LIST: "/songs",
    CREATE: "/songs",
    UPDATE: "/songs/:id",
    DELETE: "/songs/:id",
    UPLOAD: "/songs/upload",
  },
  DASHBOARD: {
    METRICS: "/dashboard/metrics",
    TOP_ARTISTS: "/dashboard/top-artists",
    TOP_SONGS: "/dashboard/top-songs",
  },
  ANALYTICS: {
    OVERVIEW: "/analytics/overview",
    REVENUE: "/analytics/revenue",
    USERS: "/analytics/users",
    STREAMS: "/analytics/streams",
  },
  AGENT: {
    DASHBOARD: "/agent/dashboard",
    CLIENTS: "/agent/clients",
    ONBOARD: "/agent/clients/onboard",
    SUBSCRIPTIONS: "/agent/subscriptions",
    TRANSACTIONS: "/agent/transactions",
    CREATE_ACCOUNT: "/admin/agents",
  },
  ADMIN: {
    ADMINS: "/admin/management/admins",
  },
  GENRES: {
    LIST: "/genres",
    ADMIN_LIST: "/admin/genres",
    ADMIN_CREATE: "/admin/genres",
    ADMIN_UPDATE: "/admin/genres/:genreId",
    ADMIN_DELETE: "/admin/genres/:genreId",
  },
  PLAYLISTS: {
    LIST: "/admin/playlists",
    DETAIL: "/admin/playlists/:playlistId",
    CREATE: "/admin/playlists",
    UPDATE: "/admin/playlists/:playlistId",
    DELETE: "/admin/playlists/:playlistId",
    ADD_SONGS: "/admin/playlists/:playlistId/songs",
    REMOVE_SONG: "/admin/playlists/:playlistId/songs/:songId",
  },
  LYRICS: {
    LIST: "/admin/lyrics",
    DETAIL: "/admin/lyrics/:lyricsId",
    STATUS: "/admin/lyrics/:lyricsId/status",
  },
  SUPPORT: {
    LIST: "/admin/support/requests",
    DETAIL: "/admin/support/requests/:ticketId",
    REPLIES: "/admin/support/requests/:ticketId/replies",
  },
  PROMOTIONS: {
    LIST: "/admin/promotions",
    DETAIL: "/admin/promotions/:promotionId",
  },
  REGIE: {
    ROOT: "/admin/regie",
    CAMPAIGNS: "/admin/regie/campaigns",
    CALENDAR: "/admin/regie/calendar",
    SUPPORTS: "/admin/regie/supports",
    BOOKINGS: "/admin/regie/bookings",
  },
  APP_UPDATES: {
    LIST: "/admin/app-updates",
    STOP: "/admin/app-updates/:noticeId/stop",
    PHONES: "/admin/app-updates/phones",
  },
  JANVIOSE: "/admin/janviose",
  VERIFIED_BADGES: "/admin/verified-badges",
  JOURNAL: "/admin/journal",
  LANDING_STATS: "/settings/landing-stats",
  MODERATION: {
    QUEUE: "/admin/moderation/:queue",
    DECIDE: "/admin/moderation/items/:itemId/decision",
    LOG: "/admin/moderation/log",
    MESSAGING: "/admin/moderation/messaging",
    MESSAGING_MUTES: "/admin/moderation/messaging/mutes",
    MESSAGING_REPORT: "/admin/moderation/messaging/reports/:messageId",
    MESSAGING_CONVERSATIONS: "/admin/moderation/messaging/conversations",
  },
  COMMUNITY: {
    STATS: "/admin/community/stats",
    CHALLENGES: "/admin/community/challenges",
    FEATURE_CHALLENGE: "/admin/community/challenges/:challengeId/feature",
    TOP_SOUNDS: "/admin/community/top-sounds",
    CREATORS: "/admin/community/creators",
    FEATURE_CREATOR: "/admin/community/creators/:userId/feature",
  },
  AWARDS: {
    ELIGIBLE: "/admin/awards/eligible",
    DECIDE: "/admin/awards/eligible/:certificationId/decision",
    VOTE: "/admin/awards/eligible/:certificationId/vote",
    DECIDED: "/admin/awards/decided",
    PROGRAM: "/admin/awards/program",
    PAID: "/admin/awards/payouts/:certificationId/paid",
    SETTINGS: "/admin/awards/settings",
    PUBLISH_THRESHOLDS: "/admin/awards/settings/publish",
    FUND: "/admin/awards/fund",
  },
  PREPAID: {
    OVERVIEW: "/admin/card/overview",
    ALERTS: "/admin/card/alerts",
    REQUESTS: "/admin/card/requests",
    REQUEST: "/admin/card/requests/:id",
    REQUEST_REVIEW: "/admin/card/requests/:id/review",
    REQUEST_APPROVE: "/admin/card/requests/:id/approve",
    REQUEST_REJECT: "/admin/card/requests/:id/reject",
    CARDS: "/admin/card/cards",
    CARD: "/admin/card/cards/:id",
    CARD_LEDGER: "/admin/card/cards/:id/ledger",
    CARD_BLOCK: "/admin/card/cards/:id/block",
    CARD_UNBLOCK: "/admin/card/cards/:id/unblock",
    CARD_PIN_RESET: "/admin/card/cards/:id/pin-reset",
    TOPUP_CREDIT: "/admin/card/topups/:id/credit",
    PAYMENT_REFUND: "/admin/card/payments/:id/refund",
    LEDGER_REVERSE: "/admin/card/ledger/:id/reverse",
    BATCHES: "/admin/card/batches",
    BATCH_ACTION: "/admin/card/batches/:id/:action",
    SETTINGS: "/admin/card/settings",
  },
  PODCASTS: {
    MODERATION: "/admin/podcasts/moderation",
    APPROVE: "/admin/podcasts/episodes/:id/approve",
    REJECT: "/admin/podcasts/episodes/:id/reject",
    REPORTS: "/admin/podcasts/reports",
    KEEP: "/admin/podcasts/episodes/:id/keep",
    SHOWS: "/admin/podcasts/shows",
    SHOW: "/admin/podcasts/shows/:id",
    PAYMENT: "/admin/podcasts/episodes/:id/payment",
  },
  ACCOUNTING: {
    OVERVIEW: "/admin/accounting",
    YEAR: "/admin/accounting/year",
    ENTRIES: "/admin/accounting/entries",
    ARTIST_PAYOUTS: "/admin/accounting/artist-payouts",
    AGENT_PAYMENTS: "/admin/accounting/agent-payments",
    PAYOUTS: "/admin/accounting/payouts",
    CANCEL_PAYOUT: "/admin/accounting/payouts/:id/cancel",
  },
  REPLAY: {
    MODERATION: "/admin/replay/moderation",
    APPROVE: "/admin/replay/episodes/:id/approve",
    REJECT: "/admin/replay/episodes/:id/reject",
    STATIONS: "/admin/replay/stations",
    STATION_ACCOUNT: "/admin/replay/stations/:id/account",
    STATION_DEACTIVATE: "/admin/replay/stations/:id/deactivate",
    STATION_REACTIVATE: "/admin/replay/stations/:id/reactivate",
    REPORT_COMPLIANCE: "/admin/replay/reports/compliance",
    REPORT_STORAGE: "/admin/replay/reports/storage",
    RADIO_DASHBOARD: "/radio/dashboard",
    RADIO_PROGRAMS: "/radio/programs",
    RADIO_UPLOADS: "/radio/uploads",
    RADIO_EPISODES: "/radio/episodes",
  },
  REVENUE: {
    RULES: "/admin/revenue/rules",
    PREVIEW: "/admin/revenue/preview",
    PERIODS: "/admin/revenue/periods",
    PERIOD: "/admin/revenue/periods/:month",
    CLOSE: "/admin/revenue/periods/:month/close",
  },
  SHOP: {
    OVERVIEW: "/admin/shop/overview",
    PRODUCTS: "/admin/shop/products",
    PRODUCT: "/admin/shop/products/:id",
    PRODUCT_REVIEW: "/admin/shop/products/:id/review",
    PRODUCT_ARCHIVE: "/admin/shop/products/:id/archive",
    PRODUCT_PHOTOS: "/admin/shop/products/:id/photos",
    PRODUCT_RECEIVE_STOCK: "/admin/shop/products/:id/receive-stock",
    ORDERS: "/admin/shop/orders",
    ORDER_STATUS: "/admin/shop/orders/:id/status",
    ORDER_TRANSFER: "/admin/shop/orders/:id/transfer",
    PAYOUTS: "/admin/shop/payouts",
    PAYOUT_ACTION: "/admin/shop/payouts/:id/:action",
    PAYOUT_LINE_PAID: "/admin/shop/payouts/:id/lines/:artist/paid",
    PAYOUT_ACCOUNTS: "/admin/shop/payout-accounts",
    SETTINGS: "/admin/shop/settings",
  },
  STUDIO_IA: {
    STATS: "/admin/studio-ia/stats",
    SETTINGS: "/admin/studio-ia/settings",
    GENERATIONS: "/admin/studio-ia/generations",
  },
} as const;

// Theme configuration
export const THEME_CONFIG = {
  defaultTheme: "dark",
  storageKey: "asra_theme",
} as const;
