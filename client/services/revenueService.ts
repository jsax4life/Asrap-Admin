import axios from 'axios';
import { apiClient } from './apiClient';
import { API_ENDPOINTS } from '@/constants';
import { CommunityApiUnavailableError, Loaded } from './communityService';

// Répartition des revenus des artistes (tableau « Comptage des streams et répartition »).
// Percentages are in basis points (65 % = 6500), amounts in whole FCFA.
// A 404 means the server does not have this module yet.

export type PlanId = 'student' | 'premium' | 'family';

export interface PlanRule {
  price: number;
  vat: boolean;
  distributorCommission: number;
}

export interface RevenueRules {
  artistShareBp: number;
  vatRateBp: number;
  payoutThreshold: number;
  payoutEveryMonths: number;
  packArtistShareBp: number;
  plans: Record<PlanId, PlanRule>;
  capPerUserSongDay: number | null;
  capPerUserDay: number | null;
  poolMode: 'global' | 'per_user' | null;
  gatewayFeeBp: number | null;
  vatOrder: 'vat_then_commission' | 'commission_then_vat' | null;
  proration: 'days' | 'full_month' | null;
  emptyPool: 'shared' | 'carry' | 'asrapa' | null;
}

export interface RulesState {
  rules: RevenueRules;
  saved: boolean;
  missingDecisions: string[];
}

export interface ListenCounts {
  total: number;
  valid: number;
  notVerified: number;
  free: number;
  overCap: number;
}

export interface RevenueSummary {
  payingSubscribers: number;
  subscriptionPool: number;
  carriedPoolIn: number;
  pool: number;
  listens: ListenCounts;
  streamValue: number | null;
  distributed: number;
  roundingToAsrapa: number;
  unassignedPerUser: number;
  carriedPoolOut: number;
  retainedByAsrapa: number;
  sharedCommonPot?: number;
  packSales: number;
  packsArtistTotal: number;
  packsDistributed: number;
  toPayTotal: number;
}

export interface ArtistStatementRow {
  artist: string;
  artistName: string;
  streams: number;
  earnedStreams: number;
  packTracks: number;
  earnedPacks: number;
  earned: number;
  carriedIn: number;
  due: number;
  toPay: number;
  carriedOut: number;
}

export interface RevenuePreview {
  month: string;
  isPayoutMonth: boolean;
  summary: RevenueSummary;
  statements: ArtistStatementRow[];
  rulesSaved: boolean;
  missingDecisions: string[];
  alreadyClosed: boolean;
}

export interface ClosedPeriod {
  month: string;
  status: 'closed' | 'paid';
  closedAt: string;
  summary: RevenueSummary;
}

export interface PeriodDetail {
  month: string;
  status: 'closed' | 'paid';
  rules: RevenueRules;
  summary: RevenueSummary;
  statements: ArtistStatementRow[];
}

type Envelope<T> = { status: string; message?: string; data?: T };

function errorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) return error.response?.data?.message || error.message || fallback;
  return error instanceof Error ? error.message : fallback;
}

const isNotFound = (error: unknown) => axios.isAxiosError(error) && error.response?.status === 404;

async function get<T>(url: string, params?: Record<string, string>): Promise<Loaded<T>> {
  try {
    const response = (await apiClient.get(url, { params })) as unknown as Envelope<T>;
    if (response.status !== 'success' || !response.data) throw new Error(response.message || 'Invalid response');
    return { data: response.data, unavailable: false };
  } catch (error) {
    if (isNotFound(error)) return { data: null, unavailable: true };
    throw new Error(errorMessage(error, 'Failed to load data'));
  }
}

async function write<T>(method: 'put' | 'post', url: string, body: unknown): Promise<T> {
  try {
    const response = (await apiClient[method](url, body)) as unknown as Envelope<T>;
    if (response.status !== 'success' || !response.data) throw new Error(response.message || 'Request failed');
    return response.data;
  } catch (error) {
    // A 404 on close can be a real answer from the module; only a missing route is "unavailable".
    if (isNotFound(error) && !(axios.isAxiosError(error) && error.response?.data?.message)) {
      throw new CommunityApiUnavailableError();
    }
    throw new Error(errorMessage(error, 'Request failed'));
  }
}

class RevenueService {
  getRules() {
    return get<RulesState>(API_ENDPOINTS.REVENUE.RULES);
  }

  saveRules(rules: RevenueRules) {
    return write<RulesState>('put', API_ENDPOINTS.REVENUE.RULES, rules);
  }

  preview(month: string) {
    return get<RevenuePreview>(API_ENDPOINTS.REVENUE.PREVIEW, { month });
  }

  async listPeriods() {
    const result = await get<{ periods: ClosedPeriod[] }>(API_ENDPOINTS.REVENUE.PERIODS);
    return { data: result.data?.periods ?? null, unavailable: result.unavailable };
  }

  getPeriod(month: string) {
    return get<PeriodDetail>(API_ENDPOINTS.REVENUE.PERIOD.replace(':month', month));
  }

  close(month: string) {
    return write<RevenuePreview>('post', API_ENDPOINTS.REVENUE.CLOSE.replace(':month', month), {});
  }
}

export const revenueService = new RevenueService();
