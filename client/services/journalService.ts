import { apiClient } from './apiClient';
import { API_ENDPOINTS } from '@/constants';

export const JOURNAL_KINDS = ['artists', 'listeners', 'songs', 'albums', 'team'] as const;
export type JournalKind = (typeof JOURNAL_KINDS)[number];

export interface JournalEntry {
  id: string;
  at: string;
  name: string | null;
  email: string | null;
  author: { type: 'self' | 'agent' | 'artist' | 'admin' | 'unknown'; name: string | null };
  /** Google, Facebook… ; null : inscription par e-mail. */
  method: string | null;
  ip: string | null;
  device: string | null;
  deactivated: boolean;
}

export interface JournalPage {
  items: JournalEntry[];
  page: number;
  pages: number;
  total: number;
}

/** Heure du Tchad, à la seconde près, où que soit l'ordinateur. */
export const journalTime = (value: string, language: string) =>
  new Date(value).toLocaleString(language === 'en' ? 'en-GB' : 'fr-FR', {
    timeZone: 'Africa/Ndjamena', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit',
  });

export function deviceKind(device: string): 'app' | 'browser' | 'other' {
  if (/dart|okhttp|cfnetwork/i.test(device)) return 'app';
  return /mozilla/i.test(device) && !/headless|bot|crawl/i.test(device) ? 'browser' : 'other';
}

export async function loadJournal(kind: JournalKind, page: number): Promise<JournalPage> {
  const response = (await apiClient.get(`${API_ENDPOINTS.JOURNAL}?kind=${kind}&page=${page}`)) as unknown as { data?: JournalPage };
  if (!response.data?.items) throw new Error('empty response');
  return response.data;
}
