import { describe, expect, it } from 'vitest';
import { emailsOf, fetchArtistContacts, numbersOf, tableOf } from './artistContacts';

const artists = Array.from({ length: 45 }, (_, i) => ({
  _id: String(i), stageName: `Artiste ${i}`, email: `artiste${i}@exemple.test`, whatsappNumber: i % 10 === 0 ? `+2356612${String(i).padStart(4, '0')}` : null,
}));

describe('contacts des artistes', () => {
  it('lit toutes les pages, une à la fois', async () => {
    let running = 0;
    const progress: number[] = [];
    const list = async ({ page = 1, limit = 10 }) => {
      running += 1;
      expect(running).toBe(1);
      await Promise.resolve();
      running -= 1;
      return { data: artists.slice((page - 1) * limit, page * limit), totalPages: Math.ceil(45 / limit), totalResults: 45 } as never;
    };
    const contacts = await fetchArtistContacts(list, (loaded) => progress.push(loaded));
    expect(contacts).toHaveLength(45);
    expect(progress).toEqual([20, 40, 45]);
    expect(numbersOf(contacts)).toHaveLength(5);
  });

  it('retire les doublons et les vides', () => {
    const contacts = [
      { _id: '1', stageName: 'A', fullName: '', email: 'A@exemple.test ', whatsappNumber: '+23566123456' },
      { _id: '2', stageName: 'B', fullName: '', email: 'a@exemple.test', whatsappNumber: '+23566123456' },
      { _id: '3', stageName: 'C', fullName: '', email: '', whatsappNumber: '' },
    ];
    expect(emailsOf(contacts)).toEqual(['a@exemple.test']);
    expect(numbersOf(contacts)).toEqual(['+23566123456']);
  });

  it('prépare un tableau à coller dans Excel', () => {
    const table = tableOf([
      { _id: '1', stageName: 'Nom\tde\nscène', fullName: 'Nom', email: 'a@exemple.test', whatsappNumber: '+23566123456' },
      { _id: '2', stageName: '=1+1', fullName: '', email: 'b@exemple.test', whatsappNumber: null },
    ], ['Artiste', 'Nom', 'E-mail', 'WhatsApp']);
    expect(table.split('\n').map((line) => line.split('\t'))).toEqual([
      ['Artiste', 'Nom', 'E-mail', 'WhatsApp'],
      ['Nom de scène', 'Nom', 'a@exemple.test', '+23566123456'],
      ["'=1+1", '', 'b@exemple.test', ''],
    ]);
  });
});
