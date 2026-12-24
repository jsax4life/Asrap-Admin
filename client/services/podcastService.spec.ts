import { AxiosError, AxiosHeaders, AxiosResponse } from 'axios';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import fr from '@/locales/fr/podcasts.json';
import en from '@/locales/en/podcasts.json';
import { CommunityApiUnavailableError } from './communityService';

const api = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), patch: vi.fn() }));
vi.mock('./apiClient', () => ({ apiClient: api }));
vi.mock('@/constants', () => ({
  API_ENDPOINTS: { PODCASTS: { MODERATION: '/m', APPROVE: '/e/:id/approve', REJECT: '/e/:id/reject', REPORTS: '/r', KEEP: '/e/:id/keep', SHOWS: '/s', SHOW: '/s/:id', PAYMENT: '/e/:id/payment' }, ACCOUNTING: {} },
}));
import { MODULE_OFF, podcastService } from './podcastService';

const refusal = (status: number, message: string) => {
  const config = { headers: new AxiosHeaders() };
  return new AxiosError('x', undefined, config, null, { status, data: { message }, statusText: '', headers: {}, config } as AxiosResponse);
};
const keys = (o: object, at = ''): string[] =>
  Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' && !Array.isArray(v) ? keys(v, `${at}${k}.`) : [`${at}${k}`]));

describe('podcasts de l’administration', () => {
  beforeEach(() => Object.values(api).forEach((f) => f.mockReset()));

  it('dit que le module est éteint, sans le confondre avec un épisode introuvable', async () => {
    api.get.mockRejectedValue(refusal(404, MODULE_OFF));
    expect(await podcastService.moderationQueue()).toEqual({ data: null, unavailable: true });
    api.post.mockRejectedValue(refusal(404, MODULE_OFF));
    await expect(podcastService.approve('1')).rejects.toBeInstanceOf(CommunityApiUnavailableError);
    api.post.mockRejectedValue(refusal(404, 'Épisode introuvable.'));
    await expect(podcastService.approve('1')).rejects.toThrow('Épisode introuvable.');
  });

  it('envoie le motif, et les filtres seulement s’ils sont choisis', async () => {
    api.post.mockResolvedValue({ status: 'success', data: { episode: {} } });
    await podcastService.reject('a/b', 'Son coupé');
    expect(api.post).toHaveBeenCalledWith('/e/a%2Fb/reject', { reason: 'Son coupé' });
    api.get.mockResolvedValue({ status: 'success', data: { total: 0, categories: [], shows: [] } });
    await podcastService.shows({ category: '', page: 2 });
    expect(api.get).toHaveBeenCalledWith('/s', { params: { status: undefined, category: undefined, page: 2, limit: 20 } });
  });

  it('a les mêmes textes en français et en anglais', () => expect(keys(en)).toEqual(keys(fr)));
});
