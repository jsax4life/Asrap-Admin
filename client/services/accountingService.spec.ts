import { describe, expect, it } from 'vitest';
import fr from '@/locales/fr/payments.json';
import en from '@/locales/en/payments.json';
import { chadDay, toCsv } from './accountingService';

const keys = (o: object, at = ''): string[] =>
  Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? keys(v, `${at}${k}.`) : [`${at}${k}`]));

describe('comptabilité mobile money', () => {
  it('fait un fichier lisible par Excel, sans formule cachée dans un nom', () => {
    expect(toCsv([['Nom', 'Montant'], ['Un; "deux"', 10000], ['=1+1', -5]])).toBe('\uFEFFNom;Montant\r\n"Un; ""deux""";10000\r\n\'=1+1;-5');
  });

  it('change de jour à minuit au Tchad', () => {
    expect(chadDay(new Date('2026-12-31T22:59:00Z'))).toBe('2026-12-31');
    expect(chadDay(new Date('2026-12-31T23:00:00Z'))).toBe('2027-01-01');
  });

  it('a les mêmes textes en français et en anglais', () => expect(keys(en)).toEqual(keys(fr)));
});
