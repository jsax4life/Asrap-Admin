import axios from 'axios';
import { apiClient } from './apiClient';
import { API_ENDPOINTS } from '@/constants';

// Page Paiements (routes /admin/accounting) : encaissé, reversé par l'intégrateur, versé aux artistes, vendu par les agents.

export type EntryType = 'listener' | 'artist' | 'podcast';

export interface Payout {
  id: string;
  amount: number;
  reference: string;
  /** Jour au Tchad, AAAA-MM-JJ. */
  receivedOn: string;
  note: string;
  cancelled: boolean;
}

export interface AccountingMonth {
  month: string;
  types: { type: EntryType; count: number; amount: number; fees: number }[];
  collected: number;
  fees: number;
  paidOut: number;
  /** Depuis le début, pas seulement ce mois. */
  balance: { collected: number; received: number; remaining: number };
  payouts: Payout[];
  /** Demandes sans réponse de l'intégrateur depuis plus d'une heure. */
  uncertain: number;
}

export interface AccountingEntry {
  id: string;
  at: string;
  type: EntryType;
  plan: string;
  amount: number;
  fee: number;
  currency: string;
  reference: string;
  operator: string | null;
  phoneLast4: string | null;
  /** Confirmé à la main par l'équipe, sans réponse automatique de l'intégrateur. */
  byTeam: boolean;
  artist: string | null;
}

export interface EntryPage {
  total: number;
  perPage: number;
  entries: AccountingEntry[];
}

export interface AccountingYear {
  year: number;
  years: number[];
  /** Mobile money et agents, de janvier à décembre. */
  months: number[];
  subscriptions: number;
  fromArtists: number;
  fromAgents: number;
  paidToArtists: number;
}

export interface ArtistPayoutLine {
  id: string;
  at: string;
  reference: string;
  artist: string | null;
  amount: number;
  operator: string | null;
}

export interface AgentPayment {
  id: string;
  at: string;
  reference: string;
  plan: string;
  method: string;
  amount: number;
  payer: string;
  agent: string | null;
  status: 'completed' | 'pending' | 'failed';
}

type Paged = { total: number; perPage: number };
type ListQuery = { page?: number; search?: string };
/** Une recherche vide n'est pas envoyée. */
const query = <T extends ListQuery>(params: T) => ({ params: { ...params, search: params.search || undefined } });

type Envelope<T> = { status: string; message?: string; data?: T };

async function call<T>(request: Promise<unknown>): Promise<T> {
  try {
    const response = (await request) as Envelope<T>;
    if (response.status !== 'success' || !response.data) throw new Error(response.message || 'Invalid response');
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error)) throw new Error(error.response?.data?.message || error.message);
    throw error;
  }
}

const A = API_ENDPOINTS.ACCOUNTING;

export const accountingService = {
  month: (month: string) => call<AccountingMonth>(apiClient.get(A.OVERVIEW, { params: { month } })),
  year: (year: number) => call<AccountingYear>(apiClient.get(A.YEAR, { params: { year } })),
  /** Sans mois : tous les paiements, du plus récent au plus ancien. */
  entries: (params: ListQuery & { month?: string; type?: EntryType; all?: true }) => call<EntryPage>(apiClient.get(A.ENTRIES, query(params))),
  artistPayouts: (params: ListQuery) => call<Paged & { payouts: ArtistPayoutLine[] }>(apiClient.get(A.ARTIST_PAYOUTS, query(params))),
  agentPayments: (params: ListQuery) => call<Paged & { payments: AgentPayment[] }>(apiClient.get(A.AGENT_PAYMENTS, query(params))),
  addPayout: (payout: { amount: number; reference: string; receivedOn: string; note: string }) =>
    call<{ payout: Payout }>(apiClient.post(A.PAYOUTS, payout)),
  cancelPayout: (id: string) => call<{ payout: Payout }>(apiClient.post(A.CANCEL_PAYOUT.replace(':id', encodeURIComponent(id)), {})),
};

/** Mois et jour en cours au Tchad (UTC+1). */
export const chadDay = (now = new Date()) => new Date(now.getTime() + 3600000).toISOString().slice(0, 10);

/** Fichier pour Excel (point-virgule). Un texte qui commence par = + - @ serait lu comme une formule : il est neutralisé. */
export function toCsv(rows: (string | number)[][]): string {
  const cell = (v: string | number) => {
    if (typeof v === 'number') return String(v);
    const safe = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
    return /[";\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  };
  return `\uFEFF${rows.map((r) => r.map(cell).join(';')).join('\r\n')}`;
}
