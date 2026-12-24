import { apiClient } from './apiClient';
import { API_ENDPOINTS } from '@/constants';

// Auditeurs de l'application, en lecture seule (routes /admin/users du serveur).

export type UserSort = 'newest' | 'oldest' | 'name';

export interface ListedUser {
  id: string;
  name: string;
  email: string;
  photoUrl: string | null;
  city: string | null;
  /** null : la personne n'a pas donné sa date de naissance. */
  age: number | null;
  likedSongs: number;
  playlists: number;
  joinedAt: string;
}

export interface UserDetails extends ListedUser {
  genres: string[];
  playlistList: { id: string; name: string; songs: number; createdAt: string }[];
  listening: { count: number; seconds: number; lastAt: string | null };
  recent: { id: string; title: string; artist: string | null; at: string }[];
}

async function get<T>(url: string, params?: Record<string, string | number | undefined>): Promise<T> {
  const response = (await apiClient.get(url, { params })) as unknown as { status: string; data?: T };
  if (response.status !== 'success' || !response.data) throw new Error('Invalid response');
  return response.data;
}

export const userService = {
  list: (query: { search: string; page: number; sort: UserSort }) =>
    get<{ total: number; perPage: number; users: ListedUser[] }>(API_ENDPOINTS.USERS.LIST, { ...query, search: query.search || undefined }),
  details: (id: string) =>
    get<{ user: UserDetails }>(API_ENDPOINTS.USERS.DETAIL.replace(':id', encodeURIComponent(id))).then((d) => d.user),
};
