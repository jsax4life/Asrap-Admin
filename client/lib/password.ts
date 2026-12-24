const PASSWORD_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';

/** Server rule for admin accounts: 8+ characters with a lower case, an upper case, a digit and a sign. */
export function isStrongPassword(value: string): boolean {
  return value.length >= 8 && [/[a-z]/, /[A-Z]/, /\d/, /[@$!%*?&]/].every((rule) => rule.test(value)) && /^[A-Za-z\d@$!%*?&]/.test(value);
}

/** Generate a secure temporary password (min 12 chars, no ambiguous characters), accepted by the server rule. */
export function generateTemporaryPassword(length = 12): string {
  const array = new Uint8Array(length);
  for (;;) {
    crypto.getRandomValues(array);
    const chars = Array.from(array, (byte) => PASSWORD_CHARS[byte % PASSWORD_CHARS.length]);
    chars[1 + (array[0] % (length - 1))] = '@$!%*?&'[array[1] % 7];
    const password = chars.join('');
    if (isStrongPassword(password)) return password;
  }
}
