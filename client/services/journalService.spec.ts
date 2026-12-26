import { describe, expect, it } from 'vitest';
import { deviceKind, journalTime } from './journalService';

describe('journal des créations', () => {
  it("affiche l'heure de N'Djamena, à la seconde près", () => {
    expect(journalTime('2026-12-25T02:00:17Z', 'fr')).toBe('25/12/2026 03:00:17');
    expect(journalTime('2026-12-31T23:30:00Z', 'fr')).toBe('01/01/2027 00:30:00');
  });

  it("distingue l'application, le navigateur et un robot", () => {
    expect(deviceKind('Dart/3.9 (dart:io)')).toBe('app');
    expect(deviceKind('Mozilla/5.0 (Linux; Android 15) Chrome/140 Mobile Safari/537.36')).toBe('browser');
    expect(deviceKind('Mozilla/5.0 HeadlessChrome/140')).toBe('other');
    expect(deviceKind('python-requests/2.32')).toBe('other');
  });
});
