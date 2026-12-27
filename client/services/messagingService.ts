import axios from 'axios';
import { apiClient } from './apiClient';
import { API_ENDPOINTS } from '@/constants';

/** Modération › Messagerie : chiffres, fermeture générale, personnes coupées, message signalé et ce qui l'entoure. */
export interface MessagingOverview {
  enabled: boolean;
  open: boolean;
  testAccounts: string[];
  stats: { today: number; lastWeek: number; writers: number; conversations: number; pending: number; reports: number };
  muted: { userId: string; username: string; by: string; since: string }[];
}

export interface ReadMessage {
  id: string;
  from: string;
  text: string;
  link: 'song' | 'vibe' | null;
  createdAt: string;
  reported: boolean;
}

export interface TestConversation {
  id: string;
  people: string[];
  status: 'pending' | 'accepted' | 'declined';
  lastAt: string;
}

const { MESSAGING, MESSAGING_MUTES, MESSAGING_REPORT, MESSAGING_CONVERSATIONS } = API_ENDPOINTS.MODERATION;

async function ask<T>(request: Promise<unknown>): Promise<T> {
  try {
    return ((await request) as { data: T }).data;
  } catch (error) {
    if (axios.isAxiosError(error)) throw new Error(error.response?.data?.message || error.message);
    throw error;
  }
}

export const messagingService = {
  /** `null` : le serveur n'a pas encore la messagerie. */
  async overview(): Promise<MessagingOverview | null> {
    try {
      return ((await apiClient.get(MESSAGING)) as unknown as { data: MessagingOverview }).data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        if (error.response?.status === 404) return null;
        throw new Error(error.response?.data?.message || error.message);
      }
      throw error;
    }
  },
  setOpen: (open: boolean) => ask<MessagingOverview>(apiClient.patch(MESSAGING, { open })),
  mute: (username: string) => ask<MessagingOverview>(apiClient.post(MESSAGING_MUTES, { username })),
  unmute: (userId: string) => ask<MessagingOverview>(apiClient.delete(`${MESSAGING_MUTES}/${encodeURIComponent(userId)}`)),
  around: async (messageId: string) =>
    (await ask<{ messages: ReadMessage[] }>(apiClient.get(MESSAGING_REPORT.replace(':messageId', encodeURIComponent(messageId))))).messages,
  testConversations: async () =>
    (await ask<{ conversations: TestConversation[] }>(apiClient.get(MESSAGING_CONVERSATIONS))).conversations,
  testConversation: (id: string, before?: string) =>
    ask<{ id: string; people: string[]; messages: ReadMessage[]; hasMore: boolean }>(
      apiClient.get(`${MESSAGING_CONVERSATIONS}/${encodeURIComponent(id)}`, { params: before ? { before } : undefined })
    ),
};
