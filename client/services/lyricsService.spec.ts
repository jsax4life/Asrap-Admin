import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from './apiClient';
import { lineTime, lyricsLanguage, lyricsService } from './lyricsService';

vi.mock('./apiClient', () => ({ apiClient: { get: vi.fn(), patch: vi.fn() } }));

describe('validation des paroles', () => {
  beforeEach(() => vi.clearAllMocks());

  it('nomme les langues du Tchad et affiche les temps', () => {
    expect(lyricsLanguage('sba', 'fr')).toBe('Ngambay');
    expect(lyricsLanguage('shu', 'en')).toBe('Chadian Arabic');
    expect(lyricsLanguage('xyz', 'fr')).toBe('XYZ');
    expect(lineTime(83500)).toBe('1:23');
  });

  it('demande la bonne page et le bon état', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({ pagination: { totalPages: 3, totalItems: 41 }, data: { lyrics: [] } } as never);
    expect(await lyricsService.list({ status: 'pending', page: 2 }, 'x')).toEqual({ lyrics: [], totalPages: 3, totalItems: 41 });
    expect(apiClient.get).toHaveBeenCalledWith('/admin/lyrics', { params: { limit: 20, status: 'pending', page: 2 } });
  });

  it('envoie la décision avec son motif', async () => {
    await lyricsService.decide('abc', 'rejected', ' Texte incomplet ', 'x');
    expect(apiClient.patch).toHaveBeenCalledWith('/admin/lyrics/abc/status', { status: 'rejected', comment: 'Texte incomplet' });
  });
});
