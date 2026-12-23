import axios from 'axios';
import { apiClient } from './apiClient';
import { API_ENDPOINTS } from '@/constants';
import { CommunityApiUnavailableError, Loaded } from './communityService';

// Podcasts et sketchs : écoute avant publication, signalements, émissions (routes /admin/podcasts du serveur).

export type ReportReason = 'inappropriate' | 'violence' | 'harassment' | 'copyright' | 'spam' | 'other';

export interface PodcastCategory {
  slug: string;
  name: string;
}

export interface PodcastShow {
  id: string;
  kind: 'podcast' | 'sketch';
  title: string;
  description: string;
  category: PodcastCategory;
  language: PodcastCategory;
  coverUrl: string | null;
  creator: { id: string; name: string } | null;
  status: 'active' | 'hidden';
}

export interface ListedShow extends PodcastShow {
  ownerActive: boolean;
  episodes: number;
  plays: number;
}

export interface PodcastEpisode {
  id: string;
  title: string;
  description: string;
  durationSeconds: number;
  /** accepted : accepté par l'équipe, paraît dès que le créateur a payé. */
  status: 'pending' | 'accepted' | 'published' | 'rejected';
  createdAt: string;
  publishedAt: string | null;
  plays: number;
  audioUrl: string | null;
  show: PodcastShow;
}

/** Paiement confirmé par l'intégrateur mobile money, demandé et sans réponse, ou pas encore fait. */
export type EpisodePayment = { status: 'received'; reference: string; amount: number } | { status: 'processing' | 'due' };

export interface PendingEpisode extends PodcastEpisode {
  payment: EpisodePayment;
}

export interface ReportedEpisode extends PodcastEpisode {
  reports: { count: number; reasons: ReportReason[]; lastAt: string };
}

export interface ShowFilters {
  status?: 'active' | 'hidden';
  category?: string;
  page?: number;
}

export const SHOWS_PER_PAGE = 20;
export const MODULE_OFF = 'Podcasts non disponibles.';

type Envelope<T> = { status: string; message?: string; data?: T };

const isModuleOff = (error: unknown) =>
  axios.isAxiosError(error) && error.response?.status === 404 && error.response.data?.message === MODULE_OFF;

function errorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) return error.response?.data?.message || error.message || fallback;
  return error instanceof Error ? error.message : fallback;
}

async function get<T>(url: string, params?: Record<string, string | number | undefined>): Promise<Loaded<T>> {
  try {
    const response = (await apiClient.get(url, { params })) as unknown as Envelope<T>;
    if (response.status !== 'success' || !response.data) throw new Error(response.message || 'Invalid response');
    return { data: response.data, unavailable: false };
  } catch (error) {
    if (isModuleOff(error)) return { data: null, unavailable: true };
    throw new Error(errorMessage(error, 'Failed to load data'));
  }
}

async function send<T>(method: 'post' | 'patch', url: string, body: unknown): Promise<T> {
  try {
    const response = (await apiClient[method](url, body)) as unknown as Envelope<T>;
    if (response.status !== 'success' || !response.data) throw new Error(response.message || 'Request failed');
    return response.data;
  } catch (error) {
    if (isModuleOff(error)) throw new CommunityApiUnavailableError();
    throw new Error(errorMessage(error, 'Request failed'));
  }
}

const P = API_ENDPOINTS.PODCASTS;
const withId = (path: string, id: string) => path.replace(':id', encodeURIComponent(id));

export const podcastService = {
  moderationQueue: () => get<{ episodes: PendingEpisode[] }>(P.MODERATION),
  approve: (id: string) => send<{ episode: PodcastEpisode }>('post', withId(P.APPROVE, id), {}),
  /** Secours : l'équipe a vu le paiement chez l'intégrateur, mais il n'est pas arrivé ici. */
  confirmPayment: (id: string, reference: string) => send<{ payment: EpisodePayment }>('post', withId(P.PAYMENT, id), { reference }),
  /** Refuse un épisode en attente ou pas encore payé, ou retire un épisode publié. Le créateur voit le motif. */
  reject: (id: string, reason: string) => send<{ episode: PodcastEpisode }>('post', withId(P.REJECT, id), { reason }),
  reports: () => get<{ episodes: ReportedEpisode[] }>(P.REPORTS),
  keep: (id: string) => send<{ reportsClosed: number }>('post', withId(P.KEEP, id), {}),
  shows: ({ status, category, page = 1 }: ShowFilters = {}) =>
    get<{ total: number; categories: PodcastCategory[]; shows: ListedShow[] }>(P.SHOWS, {
      status: status || undefined, category: category || undefined, page, limit: SHOWS_PER_PAGE,
    }),
  updateShow: (id: string, change: { status?: 'active' | 'hidden'; category?: string }) =>
    send<{ show: PodcastShow }>('patch', withId(P.SHOW, id), change),
};
