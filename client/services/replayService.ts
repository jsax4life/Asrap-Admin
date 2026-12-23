import axios, { AxiosRequestConfig } from 'axios';
import { apiClient } from './apiClient';
import { API_ENDPOINTS } from '@/constants';
import { CommunityApiUnavailableError, Loaded } from './communityService';

// Replay Radio : émissions des radios partenaires (routes /admin/replay et /radio du serveur).
// Days are 'AAAA-MM-JJ' strings in Chad time. A 404 without message means the module is off.

export type EpisodeStatus = 'pending' | 'published' | 'rejected' | 'deleted';
export type DeleteReason = 'expired' | 'partnership_ended' | 'rejected';

export interface ComplianceDay {
  day: string;
  programs: number;
  met: boolean;
}

export interface Compliance {
  month: string;
  days: ComplianceDay[];
  daysElapsed: number;
  daysMet: number;
  programsPublished: number;
  target: number;
}

export interface RadioAccount {
  id: string;
  email: string;
  isActive: boolean;
  mustChangePassword: boolean;
  lastLoginAt?: string | null;
}

export interface RadioStation {
  _id: string;
  name: string;
  logoUrl: string | null;
  status: 'active' | 'inactive';
  partnershipStart: string;
  partnershipEnd: string | null;
  account: RadioAccount | null;
}

export interface RadioEpisode {
  id: string;
  programId: string;
  title: string;
  broadcastDay: string;
  expiresOn: string;
  durationSeconds: number;
  status: EpisodeStatus;
  rejectReason: string | null;
  uploadedAt: string;
  deleteReason: DeleteReason | null;
}

export interface QueueEpisode extends RadioEpisode {
  description: string;
  stationName: string | null;
  programName: string | null;
  audioUrl: string | null;
}

export interface StationCompliance {
  stationId: string;
  name: string;
  status: 'active' | 'inactive';
  compliance: Compliance;
}

export interface StorageReport {
  month: string;
  bytesFreed: number;
  byReason: Record<DeleteReason, { episodes: number; bytes: number }>;
}

export interface DeactivateResult {
  deleted: number;
  bytesFreed: number;
  failures: { episodeId: string; error: string }[];
  accountsDisabled: number;
}

export interface RadioProgram {
  _id: string;
  name: string;
  description: string;
  usualDays: number[];
}

export interface RadioDashboard {
  station: { id: string; name: string; logoUrl: string | null };
  month: string;
  pending: number;
  episodes: RadioEpisode[];
  compliance: Compliance;
}

export interface NewEpisode {
  programId?: string;
  newProgram?: { name: string; description?: string; usualDays?: number[] };
  title: string;
  description?: string;
  broadcastDay: string;
  durationSeconds: number;
  audioKey: string;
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
    if (isNotFound(error) && errorMessage(error, '') === 'Replay Radio non disponible.') return { data: null, unavailable: true };
    throw new Error(errorMessage(error, 'Failed to load data'));
  }
}

async function post<T>(url: string, body: unknown, config?: AxiosRequestConfig): Promise<T> {
  try {
    const response = (await apiClient.post(url, body, config)) as unknown as Envelope<T>;
    if (response.status !== 'success' || !response.data) throw new Error(response.message || 'Request failed');
    return response.data;
  } catch (error) {
    if (isNotFound(error) && errorMessage(error, '') === 'Replay Radio non disponible.') throw new CommunityApiUnavailableError();
    throw new Error(errorMessage(error, 'Request failed'));
  }
}

const R = API_ENDPOINTS.REPLAY;
const withId = (path: string, id: string) => path.replace(':id', encodeURIComponent(id));

const PART_RETRY_MS = [1000, 3000, 8000];

/** One part of the file. A network cut or a busy server is retried; a real refusal (4xx) stops at once. */
async function sendPart(params: { audioKey: string; uploadId: string; part: number }, body: Blob, onLoaded: (bytes: number) => void): Promise<string> {
  for (let attempt = 0; ; attempt += 1) {
    try {
      const response = (await apiClient.post(`${R.RADIO_UPLOADS}/part`, body, {
        params,
        headers: { 'Content-Type': 'application/octet-stream' },
        timeout: 10 * 60 * 1000,
        onUploadProgress: (e) => onLoaded(e.loaded),
      })) as unknown as Envelope<{ etag: string }>;
      return response.data!.etag;
    } catch (error) {
      const status = axios.isAxiosError(error) ? error.response?.status : undefined;
      const temporary = status === undefined || (status >= 502 && status <= 504);
      if (!temporary) throw new Error(errorMessage(error, "Le fichier n'a pas pu être envoyé."));
      if (attempt >= PART_RETRY_MS.length) throw new Error("Le fichier n'a pas pu être envoyé. Vérifiez la connexion et réessayez.");
      await new Promise((resolve) => setTimeout(resolve, PART_RETRY_MS[attempt]));
    }
  }
}

class ReplayService {
  // Équipe AsraPa
  moderationQueue() {
    return get<{ episodes: QueueEpisode[] }>(R.MODERATION);
  }

  approve(id: string) {
    return post<{ episode: RadioEpisode }>(withId(R.APPROVE, id), {});
  }

  reject(id: string, reason: string) {
    return post<{ episode: RadioEpisode }>(withId(R.REJECT, id), { reason });
  }

  listStations() {
    return get<{ stations: RadioStation[] }>(R.STATIONS);
  }

  createStation(body: { name: string; logoUrl?: string; partnershipStart?: string }) {
    return post<{ station: RadioStation }>(R.STATIONS, body);
  }

  createAccount(stationId: string, body: { email: string; phoneNumber: string; temporaryPassword: string }) {
    return post<{ account: { id: string; email: string } }>(withId(R.STATION_ACCOUNT, stationId), body);
  }

  deactivate(stationId: string) {
    return post<DeactivateResult>(withId(R.STATION_DEACTIVATE, stationId), {});
  }

  reactivate(stationId: string) {
    return post<{ station: RadioStation }>(withId(R.STATION_REACTIVATE, stationId), {});
  }

  compliance(month: string) {
    return get<{ stations: StationCompliance[] }>(R.REPORT_COMPLIANCE, { month });
  }

  storage(month: string) {
    return get<StorageReport>(R.REPORT_STORAGE, { month });
  }

  // Espace radio partenaire
  dashboard(month: string) {
    return get<RadioDashboard>(R.RADIO_DASHBOARD, { month });
  }

  programs() {
    return get<{ programs: RadioProgram[] }>(R.RADIO_PROGRAMS);
  }

  /**
   * Sends the file through the server in parts (5 MB): after a network cut only the lost part is sent again.
   * Returns the key to submit with the episode.
   */
  async uploadAudio(file: File, contentType: string, onProgress: (percent: number) => void) {
    const { audioKey, uploadId, partBytes } = await post<{ audioKey: string; uploadId: string; partBytes: number }>(R.RADIO_UPLOADS, {
      contentType,
      sizeBytes: file.size,
    });
    onProgress(0);
    const etags: string[] = [];
    for (let start = 0; start < file.size; start += partBytes) {
      const body = file.slice(start, start + partBytes);
      etags.push(
        await sendPart({ audioKey, uploadId, part: etags.length + 1 }, body, (loaded) =>
          onProgress(Math.min(99, Math.floor(((start + Math.min(loaded, body.size)) / file.size) * 100)))
        )
      );
    }
    await post(`${R.RADIO_UPLOADS}/finish`, { audioKey, uploadId, etags }, { timeout: 60 * 1000 }); // a long file takes a while to assemble
    return audioKey;
  }

  submitEpisode(body: NewEpisode) {
    return post<{ episode: RadioEpisode }>(R.RADIO_EPISODES, body);
  }
}

export const replayService = new ReplayService();
