// apps/api/test/crypto.spec.ts
import { describe, it, expect } from 'vitest';
import { encrypt, decrypt, hashToken } from '../src/common/crypto.js';

describe('Crypto Utilities', () => {
  it('should encrypt and decrypt a string with AES-256-GCM', () => {
    const secret = 'JBSWY3DPEHPK3PXP';
    const ciphertext = encrypt(secret);
    expect(ciphertext).not.toBe(secret);

    const decrypted = decrypt(ciphertext);
    expect(decrypted).toBe(secret);
  });

  it('should generate deterministic sha256 hashes of tokens', () => {
    const rawToken = 'my-secure-random-token';
    const hash1 = hashToken(rawToken);
    const hash2 = hashToken(rawToken);

    expect(hash1).toBe(hash2);
    expect(hash1).toHaveLength(64); // sha256 hex
  });
});

