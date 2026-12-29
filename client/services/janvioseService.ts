import axios from 'axios';
import { apiClient } from './apiClient';
import { API_ENDPOINTS } from '@/constants';

const BASE = API_ENDPOINTS.JANVIOSE;

export interface JanvioseCampaign {
  open: boolean;
  running: boolean;
  startsAt: string | null;
  /** Minuit après le dernier jour. */
  endsAt: string | null;
  friendsNeeded: number;
  maxRewards: number;
  maxData: number;
  rewardsGiven: number;
  dataGiven: number;
}
export interface JanvioseOverview {
  campaign: JanvioseCampaign;
  /** Un service de SMS est branché. */
  codesReady: boolean;
  totals: { sponsors: number; validated: number; pending: number; alerts: number };
}
export interface JanvioseSettings {
  firstDay: string;
  lastDay: string;
  friendsNeeded: number;
  maxRewards: number;
  maxData: number;
}
export interface JanvioseSponsor {
  id: string;
  code: string;
  /** null : le compte n'existe plus. */
  username: string | null;
  validated: number;
  reward: { rank: number; status: 'reserved' | 'credited' } | null;
  blockedAt: string | null;
  blockedReason: string | null;
}
export interface JanvioseFriend {
  id: string;
  username: string | null;
  status: 'pending' | 'validated';
  phoneVerified: boolean;
  reacted: boolean;
  dataGranted: boolean;
}
export interface JanvioseSponsorPage { items: JanvioseSponsor[]; page: number; pages: number; total: number }
export interface JanvioseAlert { kind: 'network' | 'speed'; count: number; sponsor: JanvioseSponsor }
export interface MoovList { day: string; count: number; phones: { phone: string; validatedAt: string }[] }

const HOUR = 60 * 60 * 1000;
/** Jour 'AAAA-MM-JJ' au Tchad (UTC+1 toute l'année), où que soit l'ordinateur. */
export const chadDay = (value: Date | string) => new Date(new Date(value).getTime() + HOUR).toISOString().slice(0, 10);

export function settingsOf(c: JanvioseCampaign): JanvioseSettings {
  return {
    firstDay: c.startsAt ? chadDay(c.startsAt) : '',
    lastDay: c.endsAt ? chadDay(new Date(new Date(c.endsAt).getTime() - 1)) : '',
    friendsNeeded: c.friendsNeeded, maxRewards: c.maxRewards, maxData: c.maxData,
  };
}

export type CampaignState = 'open' | 'scheduled' | 'ended' | 'closed';
export function campaignState(c: JanvioseCampaign, now = new Date()): CampaignState {
  if (c.endsAt && new Date(c.endsAt) <= now) return 'ended';
  if (!c.open) return 'closed';
  return c.running ? 'open' : 'scheduled';
}

/** Fichier lisible par Excel en français : point-virgule, une ligne par numéro. */
export const moovCsv = (list: MoovList, headers: [string, string]) =>
  [headers.join(';'), ...list.phones.map((p) => `${p.phone.replace(/\D/g, '')};${chadDay(p.validatedAt)}`)].join('\r\n');

/** Message du serveur (en français), sinon null. */
export function serverMessage(error: unknown): string | null {
  if (!axios.isAxiosError(error)) return null;
  const message = error.response?.data?.message;
  return [400, 409].includes(error.response?.status ?? 0) && typeof message === 'string' ? message : null;
}

async function data<T>(request: Promise<unknown>): Promise<T> {
  const response = (await request) as { data?: T };
  if (!response.data) throw new Error('empty response');
  return response.data;
}
const one = (id: string) => `${BASE}/sponsors/${encodeURIComponent(id)}`;

export const janvioseService = {
  overview: () => data<JanvioseOverview>(apiClient.get(BASE)),
  save: (settings: JanvioseSettings) => data<JanvioseOverview>(apiClient.patch(BASE, settings)),
  open: () => data<JanvioseOverview>(apiClient.post(`${BASE}/open`, {})),
  stop: () => data<JanvioseOverview>(apiClient.post(`${BASE}/stop`, {})),
  sponsors: (page: number, q: string, filter: string) =>
    data<JanvioseSponsorPage>(apiClient.get(`${BASE}/sponsors?${new URLSearchParams({ page: String(page), q, filter })}`)),
  sponsor: (id: string) => data<JanvioseSponsor & { friends: JanvioseFriend[] }>(apiClient.get(one(id))),
  block: (id: string, reason: string) => data<JanvioseSponsor & { friends: JanvioseFriend[] }>(apiClient.post(`${one(id)}/block`, { reason })),
  unblock: (id: string) => data<JanvioseSponsor & { friends: JanvioseFriend[] }>(apiClient.post(`${one(id)}/unblock`, {})),
  alerts: async () => (await data<{ items: JanvioseAlert[] }>(apiClient.get(`${BASE}/alerts`))).items,
  moov: (day: string) => data<MoovList>(apiClient.get(`${BASE}/moov?day=${day}`)),
};
