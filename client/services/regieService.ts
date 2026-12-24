import axios from 'axios';
import { apiClient } from './apiClient';
import { API_ENDPOINTS } from '@/constants';
import { CommunityApiUnavailableError } from './communityService';

// AsraPa Régie : supports à louer, calendrier et campagnes. Serveur : services/regie.

export const SUPPORT_TYPES = ['panel_6x3', 'panel_4x3', 'presence_plus', 'news_board'] as const;
export type SupportType = (typeof SUPPORT_TYPES)[number];
export type Audience = 'artist' | 'advertiser';
export type CampaignStatus = 'requested' | 'reserved' | 'paid' | 'running' | 'ended' | 'cancelled';
export type CampaignStep = 'accept' | 'pay' | 'start' | 'end' | 'cancel';
export type Needs = Record<SupportType, number>;

/** Étape suivante proposée pour chaque état. */
export const NEXT_STEP: Partial<Record<CampaignStatus, CampaignStep>> = {
  requested: 'accept', reserved: 'pay', paid: 'start', running: 'end',
};
export const canCancel = (status: CampaignStatus) => ['requested', 'reserved', 'paid'].includes(status);
export const hasPosters = (needs: Needs) => SUPPORT_TYPES.some((type) => needs[type] > 0);

export interface RegiePack {
  id: string;
  audience: Audience;
  price: number;
  renewal: number | null;
  digital: { weeks: number; posts: number; videos: number };
  needs: Needs;
}

export interface RegieAd {
  id: string;
  title: string;
  placement: 'carousel' | 'banner';
  views: number;
  clicks: number;
}

export interface Campaign {
  _id: string;
  audience: Audience;
  clientName: string;
  phone?: string;
  subject?: string;
  pack: string;
  month: string;
  price: number;
  needs: Needs;
  digital: RegiePack['digital'];
  status: CampaignStatus;
  photos: string[];
  supports: { type: SupportType; name: string; place: string }[];
  ads: RegieAd[];
  createdAt: string;
  history: { at: string; action: string; note?: string }[];
}

export interface RegieOverview {
  /** Faux tant que le module est éteint : artistes et annonceurs ne voient rien. */
  enabled: boolean;
  packs: RegiePack[];
  rates: Record<SupportType, { artist: number; advertiser: number; renewal?: number }>;
  appRates: { carousel: number[]; banner: number[] };
  campaigns: Campaign[];
}

export interface Support {
  _id: string;
  type: SupportType;
  name: string;
  place: string;
  places: number;
  authorized: boolean;
  isActive: boolean;
  bookings: { id: string; month: string; label: string; campaign: string | null }[];
}
export type SupportForm = Pick<Support, 'type' | 'name' | 'place' | 'places' | 'authorized' | 'isActive'>;

export interface RegieCalendar {
  months: string[];
  supports: Support[];
}

/** Mois en cours (heure du Tchad) puis les suivants, au format AAAA-MM. */
export function nextMonths(count: number, now = new Date()): string[] {
  const chad = new Date(now.getTime() + 60 * 60 * 1000);
  return Array.from({ length: count }, (_, i) =>
    new Date(Date.UTC(chad.getUTCFullYear(), chad.getUTCMonth() + i, 1)).toISOString().slice(0, 7));
}

export const shiftMonth = (month: string, by: number) => {
  const [year, index] = month.split('-').map(Number);
  return new Date(Date.UTC(year, index - 1 + by, 1)).toISOString().slice(0, 7);
};

export const monthLabel = (month: string, locale: string) =>
  new Date(`${month}-15T12:00:00Z`).toLocaleDateString(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' });

/** Le message du serveur dit quoi faire (« il en faut 5, il en reste 4 ») : on le garde. */
async function call<T>(request: Promise<unknown>): Promise<T> {
  try {
    return ((await request) as { data: T }).data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const message = error.response?.data?.message;
      // Route absente : le serveur en ligne n'a pas encore ce module.
      if (error.response?.status === 404 && /on this server/i.test(message ?? '')) throw new CommunityApiUnavailableError();
      throw new Error(message || error.message);
    }
    throw error;
  }
}

const E = API_ENDPOINTS.REGIE;
const at = (url: string, id: string) => `${url}/${encodeURIComponent(id)}`;

export const regieService = {
  overview: () => call<RegieOverview>(apiClient.get(E.ROOT)),
  createCampaign: (body: { audience: Audience; clientName: string; phone: string; pack: string; month: string; subject: string }) =>
    call<{ campaign: Campaign }>(apiClient.post(E.CAMPAIGNS, body)),
  editCampaign: (id: string, body: { price?: number; month?: string }) =>
    call<{ campaign: Campaign }>(apiClient.patch(at(E.CAMPAIGNS, id), body)),
  step: (id: string, action: CampaignStep, note?: string) =>
    call<{ campaign: Campaign }>(apiClient.post(`${at(E.CAMPAIGNS, id)}/step`, { action, note })),
  addPhoto: (id: string, file: File) => {
    const data = new FormData();
    data.append('regiePhoto', file);
    return call<{ campaign: Campaign }>(
      apiClient.post(`${at(E.CAMPAIGNS, id)}/photos`, data, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 120000 }));
  },
  linkPromotions: (id: string, promotions: string[]) =>
    call<{ campaign: Campaign }>(apiClient.put(`${at(E.CAMPAIGNS, id)}/promotions`, { promotions })),
  calendar: (from: string) => call<RegieCalendar>(apiClient.get(E.CALENDAR, { params: { from } })),
  createSupport: (body: SupportForm) => call<{ support: Support }>(apiClient.post(E.SUPPORTS, body)),
  updateSupport: (id: string, body: Partial<SupportForm>) => call<{ support: Support }>(apiClient.patch(at(E.SUPPORTS, id), body)),
  removeSupport: (id: string) => call<null>(apiClient.delete(at(E.SUPPORTS, id))),
  book: (id: string, month: string, label: string) => call<unknown>(apiClient.post(`${at(E.SUPPORTS, id)}/bookings`, { month, label })),
  free: (bookingId: string) => call<null>(apiClient.delete(at(E.BOOKINGS, bookingId))),
};
