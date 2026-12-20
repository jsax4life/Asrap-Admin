import axios from 'axios';
import { apiClient } from './apiClient';
import { API_ENDPOINTS } from '@/constants';

export const SUPPORT_STATUSES = ['open', 'in_progress', 'resolved', 'closed'] as const;
export type SupportStatus = (typeof SUPPORT_STATUSES)[number];

export interface SupportReply {
  _id: string;
  message: string;
  adminName?: string;
  delivery: 'sending' | 'sent' | 'failed';
  createdAt: string;
}

export interface SupportRequest {
  _id: string;
  ticketId: string;
  username?: string;
  userEmail: string;
  phoneNumber?: string;
  category?: string;
  subject: string;
  message: string;
  status: SupportStatus;
  createdAt: string;
  replies?: SupportReply[];
}

interface ListResponse {
  totalPages?: number;
  data?: { requests?: SupportRequest[] };
}
interface DetailResponse {
  data?: { request?: SupportRequest };
}

const PAGE_SIZE = 100;
const MAX_PAGES = 20;

const isPending = (request: SupportRequest) => request.status === 'open' || request.status === 'in_progress';

export type SupportTab = 'all' | 'pending' | 'answered';

export function filterRequests(requests: SupportRequest[], tab: SupportTab, query: string): SupportRequest[] {
  const search = query.trim().toLowerCase();
  return requests.filter((request) => {
    if (tab === 'pending' && !isPending(request)) return false;
    if (tab === 'answered' && isPending(request)) return false;
    if (!search) return true;
    return [request.ticketId, request.username, request.userEmail, request.phoneNumber, request.subject, request.message].some((value) =>
      value?.toLowerCase().includes(search)
    );
  });
}

export function replyLink(request: SupportRequest, greeting: string): string {
  const subject = encodeURIComponent(`Re: ${request.subject} [${request.ticketId}]`);
  const address = encodeURIComponent(request.userEmail).replace('%40', '@');
  return `mailto:${address}?subject=${subject}&body=${encodeURIComponent(`${greeting}\n\n`)}`;
}

function toError(error: unknown, fallback: string): Error {
  const message = axios.isAxiosError(error) ? error.response?.data?.message : undefined;
  return new Error(message || fallback);
}

export const MAX_REPLY_LENGTH = 5000;

// L'identifiant interne (_id) fonctionne avec toutes les versions du serveur.
const detailUrl = (id: string) => API_ENDPOINTS.SUPPORT.DETAIL.replace(':ticketId', encodeURIComponent(id));

export const supportService = {
  /** Toutes les demandes, des plus récentes aux plus anciennes (une page à la fois). */
  async list(fallback: string): Promise<SupportRequest[]> {
    try {
      const requests: SupportRequest[] = [];
      for (let page = 1; page <= MAX_PAGES; page += 1) {
        const response = (await apiClient.get(API_ENDPOINTS.SUPPORT.LIST, {
          params: { page, limit: PAGE_SIZE },
        })) as unknown as ListResponse;
        requests.push(...(response.data?.requests ?? []));
        if (page >= (response.totalPages ?? 1)) break;
      }
      return requests;
    } catch (error) {
      throw toError(error, fallback);
    }
  },

  async get(id: string, fallback: string): Promise<SupportRequest> {
    try {
      const response = (await apiClient.get(detailUrl(id))) as unknown as DetailResponse;
      if (!response.data?.request) throw new Error(fallback);
      return response.data.request;
    } catch (error) {
      throw toError(error, fallback);
    }
  },

  /** Le serveur envoie l'e-mail lui-même : on lui laisse plus de temps. */
  async reply(id: string, message: string, fallback: string): Promise<SupportRequest> {
    try {
      const url = API_ENDPOINTS.SUPPORT.REPLIES.replace(':ticketId', encodeURIComponent(id));
      const response = (await apiClient.post(url, { message }, { timeout: 45000 })) as unknown as DetailResponse;
      if (!response.data?.request) throw new Error(fallback);
      return response.data.request;
    } catch {
      throw new Error(fallback);
    }
  },

  async setStatus(id: string, status: SupportStatus, fallback: string): Promise<SupportRequest> {
    try {
      const response = (await apiClient.patch(detailUrl(id), { status })) as unknown as DetailResponse;
      if (!response.data?.request) throw new Error(fallback);
      return response.data.request;
    } catch (error) {
      throw toError(error, fallback);
    }
  },
};
