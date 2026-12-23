import { describe, expect, it } from 'vitest';
import { isQuietTime, isVersion } from './appUpdateService';

describe('annonce de mise à jour', () => {
  it('reconnaît un numéro de version', () => {
    for (const ok of ['1.0.5', ' 1.0.5 ', '2.0', '10.12.3']) expect(isVersion(ok)).toBe(true);
    for (const ko of ['', '1', '1.0.', 'v1.0.5', '6 (1.0.5)', '1.0.5 bis']) expect(isVersion(ko)).toBe(false);
  });

  it("respecte l'heure du Tchad", () => {
    expect(isQuietTime(new Date('2026-12-23T06:59:00Z'))).toBe(true);
    expect(isQuietTime(new Date('2026-12-23T07:00:00Z'))).toBe(false);
    expect(isQuietTime(new Date('2026-12-23T19:59:00Z'))).toBe(false);
    expect(isQuietTime(new Date('2026-12-23T20:00:00Z'))).toBe(true);
    expect(isQuietTime(new Date('2026-12-23T23:30:00Z'))).toBe(true);
  });
});
