import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from './apiClient';
import { AdminLyrics, lineTime, lyricsLanguage, lyricsService } from './lyricsService';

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

  it('envoie le texte corrigé avec la version lue', async () => {
    const lyrics = { id: 'abc', updatedAt: '2026-12-26T10:00:00.000Z' } as AdminLyrics;
    await lyricsService.correct(lyrics, { lines: ['Un', 'Deux'] }, { failed: 'x', changed: 'y' });
    expect(apiClient.patch).toHaveBeenCalledWith('/admin/lyrics/abc', { lines: ['Un', 'Deux'], updatedAt: lyrics.updatedAt });
  });

  it('prévient quand les paroles ont changé entre-temps', async () => {
    vi.mocked(apiClient.patch).mockRejectedValueOnce({ isAxiosError: true, response: { status: 409, data: { message: 'changed' } } });
    await expect(
      lyricsService.correct({ id: 'abc' } as AdminLyrics, { plainText: 'Un' }, { failed: 'x', changed: 'y' })
    ).rejects.toThrow('y');
  });

  it('envoie la décision avec son motif', async () => {
    await lyricsService.decide('abc', 'rejected', ' Texte incomplet ', 'x');
    expect(apiClient.patch).toHaveBeenCalledWith('/admin/lyrics/abc/status', { status: 'rejected', comment: 'Texte incomplet' });
  });
});
