const { hashPassword, verifyPassword, validatePasswordStrength } = require('../src/utils/password');

describe('Password Utility', () => {
  it('should hash and verify passwords using scrypt', async () => {
    const password = 'SuperSecret123!';
    const hash = await hashPassword(password);
    expect(hash).toMatch(/^scrypt\$N=16384,r=8,p=1\$[0-9a-f]{32}\$[0-9a-f]{128}$/);

    const isMatch = await verifyPassword(password, hash);
    expect(isMatch).toBe(true);

    const wrongMatch = await verifyPassword('WrongPassword123!', hash);
    expect(wrongMatch).toBe(false);
  });

  it('should reject invalid or legacy hash formats gracefully', async () => {
    expect(await verifyPassword('test', 'plaintext_password')).toBe(false);
    expect(await verifyPassword('test', 'local-dev-hash')).toBe(false);
    expect(await verifyPassword('', '')).toBe(false);
    expect(await verifyPassword(null, null)).toBe(false);
  });

  it('should validate password complexity correctly', () => {
    const weak = validatePasswordStrength('short');
    expect(weak.valid).toBe(false);
    expect(weak.errors.length).toBeGreaterThan(0);

    const noNum = validatePasswordStrength('ValidLettersOnly!');
    expect(noNum.valid).toBe(false);

    const valid = validatePasswordStrength('StrongP@ssw0rd2026');
    expect(valid.valid).toBe(true);
    expect(valid.errors.length).toBe(0);
  });
});
