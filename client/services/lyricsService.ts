import axios from 'axios';
import { apiClient } from './apiClient';
import { API_ENDPOINTS } from '@/constants';

export const LYRICS_STATUSES = ['pending', 'approved', 'rejected'] as const;
export type LyricsStatus = (typeof LYRICS_STATUSES)[number];

export interface AdminLyrics {
  id: string;
  songId: string;
  language: string;
  plainText: string;
  isSynced: boolean;
  status: LyricsStatus;
  comment?: string;
  updatedAt: string;
  lines: { id: string; text: string; startTimeMs: number; endTimeMs: number }[];
  /** Absent si la chanson a été supprimée. */
  song?: {
    id: string;
    title: string;
    artistName: string;
    duration: number;
    coverPhotoUrl?: string;
    /** Seulement dans le détail. */
    songUrlPresigned?: string | null;
  } | null;
}

interface ListResponse {
  pagination?: { totalPages?: number; totalItems?: number };
  data?: { lyrics?: AdminLyrics[] };
}
interface DetailResponse {
  data?: { lyrics?: AdminLyrics };
}

/** Même liste que dans l'application et le site artiste (codes officiels ISO 639) : nom anglais, nom français. */
const LANGUAGE_NAMES: Record<string, [string, string]> = {
  fr: ['French', 'Français'],
  shu: ['Chadian Arabic', 'Arabe tchadien'],
  ar: ['Arabic', 'Arabe'],
  sba: ['Ngambay', 'Ngambay'],
  mwm: ['Sara (Sar)', 'Sara (sar)'],
  myb: ['Sara (Mbay)', 'Sara (mbay)'],
  nmc: ['Sara (Ngam)', 'Sara (ngam)'],
  gvl: ['Gulay', 'Goulay'],
  bjv: ['Bedjond', 'Bedjond'],
  dzg: ['Gorane (Dazaga)', 'Gorane (dazaga)'],
  tuq: ['Teda (Tedaga)', 'Toubou (tédaga)'],
  kbl: ['Kanembu', 'Kanembou'],
  zag: ['Zaghawa', 'Zaghawa'],
  mde: ['Maba (Ouaddai)', 'Maba (Ouaddaï)'],
  mne: ['Naba (Bilala, Kuka)', 'Naba (bilala, kouka)'],
  daa: ['Dangaleat (Hadjarai)', 'Dangaléat (Hadjaraï)'],
  mua: ['Mundang', 'Moundang'],
  tui: ['Tupuri', 'Toupouri'],
  mcn: ['Massa', 'Massa'],
  mse: ['Musey', 'Moussey'],
  mpg: ['Marba', 'Marba'],
  bdm: ['Buduma', 'Boudouma'],
  ff: ['Fula', 'Peul (foulfouldé)'],
  ha: ['Hausa', 'Haoussa'],
  en: ['English', 'Anglais'],
  es: ['Spanish', 'Espagnol'],
  und: ['Language not specified', 'Langue non précisée'],
};

export const lyricsLanguage = (code: string, locale: string): string =>
  LANGUAGE_NAMES[code]?.[locale.startsWith('en') ? 0 : 1] ?? code.toUpperCase();

/** 83 500 ms -> 1:23 */
export const lineTime = (ms: number): string => {
  const seconds = Math.floor(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
};

function toError(error: unknown, fallback: string): Error {
  const message = axios.isAxiosError(error) ? error.response?.data?.message : undefined;
  return new Error(message || fallback);
}

const detailUrl = (id: string) => API_ENDPOINTS.LYRICS.DETAIL.replace(':lyricsId', encodeURIComponent(id));

export const lyricsService = {
  async list(params: { status: LyricsStatus | 'all'; page?: number; songId?: string }, fallback: string) {
    try {
      const response = (await apiClient.get(API_ENDPOINTS.LYRICS.LIST, {
        params: { limit: 20, ...params },
      })) as unknown as ListResponse;
      return {
        lyrics: response.data?.lyrics ?? [],
        totalPages: response.pagination?.totalPages ?? 1,
        totalItems: response.pagination?.totalItems ?? 0,
      };
    } catch (error) {
      throw toError(error, fallback);
    }
  },

  async get(id: string, fallback: string): Promise<AdminLyrics> {
    try {
      const response = (await apiClient.get(detailUrl(id))) as unknown as DetailResponse;
      if (!response.data?.lyrics) throw new Error(fallback);
      return response.data.lyrics;
    } catch (error) {
      throw toError(error, fallback);
    }
  },

  /** Corrige le texte ; les temps et l'état ne changent pas. Refusé si l'artiste a envoyé une nouvelle version entre-temps. */
  async correct(
    lyrics: AdminLyrics,
    text: { plainText: string } | { lines: string[] },
    messages: { failed: string; changed: string }
  ): Promise<void> {
    try {
      await apiClient.patch(detailUrl(lyrics.id), { ...text, updatedAt: lyrics.updatedAt });
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 409) throw new Error(messages.changed);
      throw toError(error, messages.failed);
    }
  },

  /** L'artiste lit le motif d'un refus dans son application. */
  async decide(id: string, status: 'approved' | 'rejected', comment: string, fallback: string): Promise<void> {
    try {
      const url = API_ENDPOINTS.LYRICS.STATUS.replace(':lyricsId', encodeURIComponent(id));
      await apiClient.patch(url, { status, comment: comment.trim() || undefined });
    } catch (error) {
      throw toError(error, fallback);
    }
  },
};
