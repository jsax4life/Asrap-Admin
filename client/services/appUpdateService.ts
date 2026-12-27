import axios from 'axios';
import { apiClient } from './apiClient';
import { API_ENDPOINTS } from '@/constants';

export type NoticeStatus = 'pending' | 'done' | 'stopped';

export interface AppUpdateNotice {
  _id: string;
  version: string;
  message: string;
  status: NoticeStatus;
  sent: number;
  failed: number;
  createdAt: string;
  finishedAt: string | null;
}

export interface AppUpdateOverview {
  /** Notifications allumées sur le serveur. */
  enabled: boolean;
  /** Téléphones Android qui ont accepté les notifications. */
  phones: number;
  notices: AppUpdateNotice[];
}

export interface AppUpdatePhone {
  id: string;
  /** null : le compte n'existe plus. */
  name: string | null;
  lastSeenAt: string;
}

export interface AppUpdatePhones {
  items: AppUpdatePhone[];
  page: number;
  pages: number;
  total: number;
}

export const MAX_MESSAGE = 150;

export const isVersion = (value: string) => /^\d{1,3}(\.\d{1,3}){1,3}$/.test(value.trim());

/** Le serveur n'envoie rien de 21 h à 8 h, heure du Tchad (UTC+1 toute l'année). */
export function isQuietTime(now = new Date()): boolean {
  const hour = (now.getUTCHours() + 1) % 24;
  return hour >= 21 || hour < 8;
}

/** Message du serveur (en français), sinon null. */
export function serverMessage(error: unknown): string | null {
  if (!axios.isAxiosError(error)) return null;
  const status = error.response?.status;
  const message = error.response?.data?.message;
  return (status === 400 || status === 409) && typeof message === 'string' ? message : null;
}

export const appUpdateService = {
  async overview(): Promise<AppUpdateOverview> {
    const response = (await apiClient.get(API_ENDPOINTS.APP_UPDATES.LIST)) as unknown as { data?: AppUpdateOverview };
    if (!response.data?.notices) throw new Error('empty response');
    return response.data;
  },
  async phones(page: number): Promise<AppUpdatePhones> {
    const response = (await apiClient.get(`${API_ENDPOINTS.APP_UPDATES.PHONES}?page=${page}`)) as unknown as { data?: AppUpdatePhones };
    if (!response.data?.items) throw new Error('empty response');
    return response.data;
  },
  async create(version: string, message: string): Promise<void> {
    await apiClient.post(API_ENDPOINTS.APP_UPDATES.LIST, { version: version.trim(), message: message.trim() });
  },
  async stop(id: string): Promise<void> {
    await apiClient.post(API_ENDPOINTS.APP_UPDATES.STOP.replace(':noticeId', encodeURIComponent(id)), {});
  },
};
