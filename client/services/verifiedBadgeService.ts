import { apiClient } from './apiClient';
import { API_ENDPOINTS } from '@/constants';
import { serverMessage } from './janvioseService';

const BASE = API_ENDPOINTS.VERIFIED_BADGES;

export type AccountKind = 'artist' | 'user';
export interface VerifiedAccount {
  kind: AccountKind;
  id: string;
  /** Gagné (10 000 abonnés, 1 an de formule Famille, La Janviose), donné par l'équipe, ou affiché le temps d'un test de La Janviose. */
  how: 'team' | 'followers' | 'family' | 'janviose' | 'trial';
  /** Nom contrôlé. */
  name: string;
  /** null : compte fermé. */
  currentName: string | null;
  /** Le badge s'affiche dans l'application. */
  valid: boolean;
  since: string;
}
export interface FoundAccount { kind: AccountKind; id: string; name: string; detail: string; createdAt: string | null }

async function data<T>(request: Promise<unknown>): Promise<T> {
  const response = (await request) as { data?: T };
  if (!response.data) throw new Error('empty response');
  return response.data;
}
const one = (kind: AccountKind, id: string) => `${BASE}/${kind}/${encodeURIComponent(id)}`;

export const verifiedBadgeService = {
  list: () => data<VerifiedAccount[]>(apiClient.get(BASE)),
  search: (kind: AccountKind, q: string) => data<FoundAccount[]>(apiClient.get(`${BASE}/search?${new URLSearchParams({ kind, q })}`)),
  give: (kind: AccountKind, id: string) => data<VerifiedAccount[]>(apiClient.put(one(kind, id), {})),
  remove: (kind: AccountKind, id: string) => data<VerifiedAccount[]>(apiClient.delete(one(kind, id))),
};
export { serverMessage };
