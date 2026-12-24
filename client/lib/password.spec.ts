import { describe, expect, it } from 'vitest';
import { generateTemporaryPassword, isStrongPassword } from './password';

describe('temporary password', () => {
  it('always meets the server rule', () => {
    for (let i = 0; i < 500; i += 1) {
      const password = generateTemporaryPassword();
      expect(password).toHaveLength(12);
      expect(isStrongPassword(password)).toBe(true);
    }
  });

  it('refuses weak passwords', () => {
    ['', 'Court1!', 'motdepasse1!', 'MOTDEPASSE1!', 'MotDePasse!', 'MotDePasse1'].forEach((p) => expect(isStrongPassword(p)).toBe(false));
  });
});
