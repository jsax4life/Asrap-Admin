import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import frCommon from '@/locales/fr/common.json';
import frAuth from '@/locales/fr/auth.json';
import frSettings from '@/locales/fr/settings.json';
import frDashboard from '@/locales/fr/dashboard.json';
import frAnalytics from '@/locales/fr/analytics.json';
import frGenres from '@/locales/fr/genres.json';
import frPayments from '@/locales/fr/payments.json';
import frPromotion from '@/locales/fr/promotion.json';
import frArtists from '@/locales/fr/artists.json';
import frAdmin from '@/locales/fr/admin.json';
import frAgent from '@/locales/fr/agent.json';
import frMusicUpload from '@/locales/fr/musicUpload.json';
import frPlaylist from '@/locales/fr/playlist.json';
import frSupport from '@/locales/fr/support.json';
import frCommunity from '@/locales/fr/community.json';
import frAwards from '@/locales/fr/awards.json';
import frPrepaid from '@/locales/fr/prepaid.json';
import frShop from '@/locales/fr/shop.json';
import frResellers from '@/locales/fr/resellers.json';
import frRevenue from '@/locales/fr/revenue.json';
import frReplay from '@/locales/fr/replay.json';
import frPodcasts from '@/locales/fr/podcasts.json';
import frRegie from '@/locales/fr/regie.json';
import frLyrics from '@/locales/fr/lyrics.json';
import frAppUpdate from '@/locales/fr/appUpdate.json';
import frJanviose from '@/locales/fr/janviose.json';
import frVerified from '@/locales/fr/verified.json';
import frJournal from '@/locales/fr/journal.json';

import enCommon from '@/locales/en/common.json';
import enAuth from '@/locales/en/auth.json';
import enSettings from '@/locales/en/settings.json';
import enDashboard from '@/locales/en/dashboard.json';
import enAnalytics from '@/locales/en/analytics.json';
import enGenres from '@/locales/en/genres.json';
import enPayments from '@/locales/en/payments.json';
import enPromotion from '@/locales/en/promotion.json';
import enArtists from '@/locales/en/artists.json';
import enAdmin from '@/locales/en/admin.json';
import enAgent from '@/locales/en/agent.json';
import enMusicUpload from '@/locales/en/musicUpload.json';
import enPlaylist from '@/locales/en/playlist.json';
import enSupport from '@/locales/en/support.json';
import enCommunity from '@/locales/en/community.json';
import enAwards from '@/locales/en/awards.json';
import enPrepaid from '@/locales/en/prepaid.json';
import enShop from '@/locales/en/shop.json';
import enResellers from '@/locales/en/resellers.json';
import enRevenue from '@/locales/en/revenue.json';
import enReplay from '@/locales/en/replay.json';
import enPodcasts from '@/locales/en/podcasts.json';
import enRegie from '@/locales/en/regie.json';
import enLyrics from '@/locales/en/lyrics.json';
import enAppUpdate from '@/locales/en/appUpdate.json';
import enJanviose from '@/locales/en/janviose.json';
import enVerified from '@/locales/en/verified.json';
import enJournal from '@/locales/en/journal.json';

export const LANGUAGE_STORAGE_KEY = 'asra_admin_language';

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    fallbackLng: 'fr',
    supportedLngs: ['fr', 'en'],
    ns: [
      'common', 'auth', 'settings', 'dashboard', 'analytics', 'genres',
      'payments', 'promotion', 'artists', 'admin', 'agent', 'musicUpload', 'lyrics',
      'playlist', 'support', 'community', 'awards', 'prepaid', 'shop', 'resellers', 'revenue', 'podcasts', 'appUpdate', 'journal', 'regie', 'janviose', 'verified',
    ],
    defaultNS: 'common',
    resources: {
      fr: {
        common: frCommon,
        auth: frAuth,
        settings: frSettings,
        dashboard: frDashboard,
        analytics: frAnalytics,
        genres: frGenres,
        payments: frPayments,
        promotion: frPromotion,
        artists: frArtists,
        admin: frAdmin,
        agent: frAgent,
        musicUpload: frMusicUpload,
        lyrics: frLyrics,
        playlist: frPlaylist,
        support: frSupport,
        community: frCommunity,
        awards: frAwards,
        regie: frRegie,
        prepaid: frPrepaid,
        shop: frShop,
        resellers: frResellers,
        revenue: frRevenue,
        replay: frReplay,
        podcasts: frPodcasts,
        appUpdate: frAppUpdate,
        janviose: frJanviose,
        verified: frVerified,
        journal: frJournal,
      },
      en: {
        common: enCommon,
        auth: enAuth,
        settings: enSettings,
        dashboard: enDashboard,
        analytics: enAnalytics,
        genres: enGenres,
        payments: enPayments,
        promotion: enPromotion,
        artists: enArtists,
        admin: enAdmin,
        agent: enAgent,
        musicUpload: enMusicUpload,
        lyrics: enLyrics,
        playlist: enPlaylist,
        support: enSupport,
        community: enCommunity,
        awards: enAwards,
        regie: enRegie,
        prepaid: enPrepaid,
        shop: enShop,
        resellers: enResellers,
        revenue: enRevenue,
        replay: enReplay,
        podcasts: enPodcasts,
        appUpdate: enAppUpdate,
        janviose: enJanviose,
        verified: enVerified,
        journal: enJournal,
      },
    },
    detection: {
      order: ['localStorage', 'navigator'],
      lookupLocalStorage: LANGUAGE_STORAGE_KEY,
      caches: ['localStorage'],
    },
    interpolation: {
      escapeValue: false,
    },
  });

export default i18n;
