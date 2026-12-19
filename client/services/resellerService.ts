import axios from 'axios';
import i18n from '@/lib/i18n';
import { apiClient } from './apiClient';
import { CommunityApiUnavailableError } from './communityService';

// Revendeurs (solde prépayé, recharges, musique sur carte, candidatures d'artistes). Super admin only.
// The /admin/resellers/* routes answer 404 without a `reason` while the module is off on the server.

export type ResellerStatus = 'active' | 'suspended';
export type PaymentMethod = 'cash' | 'mobile_money' | 'bank_transfer';
export type MovementType = 'top_up' | 'adjustment' | 'code_issue' | 'code_refund' | 'code_late_sale' | 'pack_sale';
export type ApplicationStatus = 'received' | 'in_progress' | 'accepted' | 'declined';

export interface Reseller {
  id: string;
  name: string;
  email: string;
  phoneNumber?: string;
  isActive: boolean;
  balance: number;
  status: ResellerStatus;
}

export interface ResellerDetail extends Reseller {
  month: { subscriptionsSold: number; packsSold: number; revenue: number; commission: number; codesInStock: number };
}

export interface Movement {
  _id: string;
  type: MovementType;
  amount: number;
  balanceAfter: number;
  paymentMethod: PaymentMethod | null;
  reference: string | null;
  note: string | null;
  createdBy: { firstName?: string; lastName?: string } | null;
  createdAt: string;
}

export interface CardSaleArtist {
  id: string;
  name: string;
  allowed: boolean;
}

export interface CardSaleSong {
  id: string;
  title: string;
  artist: string;
  allowed: boolean;
}

export interface CardSales {
  withdrawn: { artists: CardSaleArtist[]; songs: CardSaleSong[] };
  found: { artists: CardSaleArtist[]; songs: CardSaleSong[] };
}

export interface ArtistApplication {
  _id: string;
  name: string;
  contact: string;
  linkOrSample: string | null;
  status: ApplicationStatus;
  agentId: { firstName?: string; lastName?: string } | null;
  createdAt: string;
}

export interface Page<T> {
  data: T[];
  totalResults: number;
  totalPages: number;
  currentPage: number;
}

const BASE = '/admin/resellers';
// Reseller accounts are payment agents: these routes exist already, even while the reseller module is off.
const ACCOUNTS = '/admin/agents';

/** The account routes answer in English. */
const accountError = (message: string) => {
  if (/email already exists/i.test(message)) return i18n.t('resellers:create.errors.email');
  if (/phone number already exists/i.test(message)) return i18n.t('resellers:create.errors.phone');
  if (/validation failed/i.test(message)) return i18n.t('resellers:create.errors.invalid');
  return message;
};

async function callAccount(request: () => Promise<unknown>) {
  try {
    return await call(request);
  } catch (error) {
    if (error instanceof Error && !(error instanceof CommunityApiUnavailableError)) throw new Error(accountError(error.message));
    throw error;
  }
}

async function call<T>(request: () => Promise<unknown>): Promise<T> {
  try {
    return (await request()) as T;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const body = error.response?.data;
      if (error.response?.status === 404 && !body?.reason) throw new CommunityApiUnavailableError();
      throw new Error(body?.message || error.message);
    }
    throw error;
  }
}

class ResellerService {
  list(page: number) {
    return call<Page<Reseller>>(() => apiClient.get(BASE, { params: { page, limit: 20 } }));
  }

  create(body: { firstName: string; lastName: string; email: string; phoneNumber: string; temporaryPassword: string }) {
    return callAccount(() => apiClient.post(ACCOUNTS, { ...body, role: 'payment_agent', department: 'field_agents' }));
  }

  resetPassword(id: string, temporaryPassword: string) {
    return callAccount(() => apiClient.post(`${ACCOUNTS}/${id}/reset-password`, { temporaryPassword }));
  }

  async get(id: string) {
    return (await call<{ data: ResellerDetail }>(() => apiClient.get(`${BASE}/${id}`))).data;
  }

  ledger(id: string, page: number) {
    return call<Page<Movement>>(() => apiClient.get(`${BASE}/${id}/ledger`, { params: { page, limit: 10 } }));
  }

  /** `requestId` must stay the same when the same top-up is sent again: the server credits it once. */
  topUp(id: string, body: { amount: number; paymentMethod: PaymentMethod; reference: string; requestId: string }) {
    return call(() => apiClient.post(`${BASE}/${id}/top-ups`, body));
  }

  adjust(id: string, body: { amount: number; reason: string; requestId: string }) {
    return call(() => apiClient.post(`${BASE}/${id}/adjustments`, body));
  }

  setStatus(id: string, status: ResellerStatus) {
    return call(() => apiClient.patch(`${BASE}/${id}/status`, { status }));
  }

  async cardSales(search: string) {
    return (await call<{ data: CardSales }>(() => apiClient.get(`${BASE}/card-sales`, { params: { search } }))).data;
  }

  setCardSale(target: { artistId: string } | { songIds: string[] }, allowed: boolean) {
    return call(() => apiClient.patch(`${BASE}/card-sales`, { ...target, allowed }));
  }

  applications(page: number) {
    return call<Page<ArtistApplication>>(() => apiClient.get(`${BASE}/artist-applications`, { params: { page, limit: 20 } }));
  }

  setApplicationStatus(id: string, status: ApplicationStatus) {
    return call(() => apiClient.patch(`${BASE}/artist-applications/${id}`, { status }));
  }
}

export const resellerService = new ResellerService();
