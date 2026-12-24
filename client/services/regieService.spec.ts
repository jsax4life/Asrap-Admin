import { describe, expect, it } from 'vitest';
import { canCancel, hasPosters, monthLabel, NEXT_STEP, nextMonths, shiftMonth } from './regieService';

describe('AsraPa Régie', () => {
  it('mois au Tchad, même la nuit du changement d’année', () => {
    expect(nextMonths(2, new Date('2026-12-31T22:59:00Z'))).toEqual(['2026-12', '2027-01']);
    expect(nextMonths(2, new Date('2026-12-31T23:01:00Z'))).toEqual(['2027-01', '2027-02']);
    expect(shiftMonth('2027-01', -6)).toBe('2026-07');
    expect(monthLabel('2027-01', 'fr-FR')).toBe('janvier 2027');
  });
  it('étapes : une suite, et plus d’annulation une fois les affiches posées', () => {
    expect(NEXT_STEP.requested).toBe('accept');
    expect(NEXT_STEP.ended).toBeUndefined();
    expect(['requested', 'paid', 'running', 'ended'].map((s) => canCancel(s as never))).toEqual([true, true, false, false]);
  });
  it('photo de pose demandée seulement s’il y a des affiches', () => {
    const none = { panel_6x3: 0, panel_4x3: 0, presence_plus: 0, news_board: 0 };
    expect(hasPosters(none)).toBe(false);
    expect(hasPosters({ ...none, news_board: 5 })).toBe(true);
  });
});
