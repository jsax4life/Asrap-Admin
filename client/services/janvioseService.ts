import axios from 'axios';
import { apiClient } from './apiClient';
import { API_ENDPOINTS } from '@/constants';

const BASE = API_ENDPOINTS.JANVIOSE;

export type Range = [number, number];
export interface JanvioseCampaign {
  open: boolean;
  running: boolean;
  startsAt: string | null;
  /** Minuit après le dernier jour. */
  endsAt: string | null;
  friendsNeeded: number;
  maxRewards: number;
  maxWeeks: number;
  rewardsGiven: number;
  weeksGiven: number;
}
export interface JanvioseOverview {
  campaign: JanvioseCampaign;
  /** Un service de SMS est branché. */
  codesReady: boolean;
  integrityReady: boolean;
  /** Part des artistes payée par AsraPa pour un cadeau, en FCFA : [tous moins de 26 ans, tous 26 ans ou plus]. */
  cost: { month: Range; week: Range };
  totals: { sponsors: number; validated: number; pending: number; alerts: number };
}
export interface JanvioseSettings {
  firstDay: string;
  lastDay: string;
  friendsNeeded: number;
  maxRewards: number;
  maxWeeks: number;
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
  /** null : pas validé, ou plus de semaine à donner. */
  week: 'reserved' | 'credited' | null;
}
export interface JanvioseSponsorPage { items: JanvioseSponsor[]; page: number; pages: number; total: number }
export interface JanvioseAlert { kind: 'network' | 'speed'; count: number; sponsor: JanvioseSponsor }

/** Mode test : quelques comptes choisis, dans des tables à part. */
export interface TrialFriend {
  id: string;
  username: string | null;
  sponsor: string | null;
  status: 'pending' | 'validated';
  phoneVerified: boolean;
  reacted: boolean;
  week: boolean;
  /** Code à taper dans l'application : aucun SMS ne part pendant un test. */
  code: string | null;
}
export interface JanvioseTrial {
  running: boolean;
  endsAt: string | null;
  friendsNeeded: number;
  maxTesters: number;
  testers: { id: string; username: string; joined: boolean; validated: number; won: boolean }[];
  friends: TrialFriend[];
}

const HOUR = 60 * 60 * 1000;
/** Jour 'AAAA-MM-JJ' au Tchad (UTC+1 toute l'année), où que soit l'ordinateur. */
export const chadDay = (value: Date | string) => new Date(new Date(value).getTime() + HOUR).toISOString().slice(0, 10);

export function settingsOf(c: JanvioseCampaign): JanvioseSettings {
  return {
    firstDay: c.startsAt ? chadDay(c.startsAt) : '',
    lastDay: c.endsAt ? chadDay(new Date(new Date(c.endsAt).getTime() - 1)) : '',
    friendsNeeded: c.friendsNeeded, maxRewards: c.maxRewards, maxWeeks: c.maxWeeks,
  };
}

export type CampaignState = 'open' | 'scheduled' | 'ended' | 'closed';
export function campaignState(c: JanvioseCampaign, now = new Date()): CampaignState {
  if (c.endsAt && new Date(c.endsAt) <= now) return 'ended';
  if (!c.open) return 'closed';
  return c.running ? 'open' : 'scheduled';
}

/** Coût de ces cadeaux pour AsraPa, en FCFA entiers : [au moins, au plus]. */
export const giftCost = (cost: JanvioseOverview['cost'], months: number, weeks: number): Range =>
  [0, 1].map((i) => Math.round(cost.month[i] * months + cost.week[i] * weeks)) as Range;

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
const TRIAL = `${BASE}/trial`;
const tester = (id: string) => `${TRIAL}/testers/${encodeURIComponent(id)}`;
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
  trial: () => data<JanvioseTrial>(apiClient.get(TRIAL)),
  addTester: (id: string) => data<JanvioseTrial>(apiClient.put(tester(id), {})),
  removeTester: (id: string) => data<JanvioseTrial>(apiClient.delete(tester(id))),
  startTrial: (friendsNeeded: number) => data<JanvioseTrial>(apiClient.post(`${TRIAL}/start`, { friendsNeeded })),
  stopTrial: () => data<JanvioseTrial>(apiClient.post(`${TRIAL}/stop`, {})),
  alerts: async () => (await data<{ items: JanvioseAlert[] }>(apiClient.get(`${BASE}/alerts`))).items,
};
