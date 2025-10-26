import sodium from 'libsodium-wrappers-sumo';

// Ensure libsodium is ready
export async function ready() {
  await sodium.ready;
  return sodium;
}

// Derive a key from passphrase and salt
export async function deriveKey(passphrase, salt = null) {
  const s = await ready();

  if (typeof passphrase !== 'string' || passphrase.trim() === '') {
    throw new Error('Passphrase must be a non-empty string.');
  }

  // Normalize salt types
  if (!salt) {
    const saltLength = s.crypto_pwhash_SALTBYTES || 16;
    salt = s.randombytes_buf(saltLength);
  } else if (typeof salt === 'string') {
    salt = s.from_base64(salt, s.base64_variants.ORIGINAL);
  } else if (Array.isArray(salt)) {
    salt = Uint8Array.from(salt);
  } else if (!(salt instanceof Uint8Array)) {
    throw new Error('Invalid salt type');
  }

  const passphraseBytes = new TextEncoder().encode(passphrase);

  const key = s.crypto_pwhash(
    s.crypto_aead_xchacha20poly1305_ietf_KEYBYTES,
    passphraseBytes,
    salt,
    s.crypto_pwhash_OPSLIMIT_INTERACTIVE,
    s.crypto_pwhash_MEMLIMIT_INTERACTIVE,
    s.crypto_pwhash_ALG_ARGON2ID13
  );

  return { key, salt };
}

// Convert Uint8Array to Base64
export async function toBase64(u8) {
  await ready();
  return sodium.to_base64(u8, sodium.base64_variants.ORIGINAL);
}

// Convert Base64 to Uint8Array
export async function fromBase64(str) {
  await ready();
  return sodium.from_base64(str, sodium.base64_variants.ORIGINAL);
}

// Encrypt plaintext (JSON or string)
export async function encryptBlob(key, plaintext) {
  const s = await ready();
  const nonce = s.randombytes_buf(s.crypto_aead_xchacha20poly1305_ietf_NPUBBYTES);

  const pt = typeof plaintext === 'string'
    ? new TextEncoder().encode(plaintext)
    : new TextEncoder().encode(JSON.stringify(plaintext));

  const ct = s.crypto_aead_xchacha20poly1305_ietf_encrypt(pt, null, null, nonce, key);

  return { ct, nonce };
}

// Decrypt ciphertext
export async function decryptBlob(key, ct, nonce) {
  const s = await ready();
  try {
    const pt = s.crypto_aead_xchacha20poly1305_ietf_decrypt(null, ct, null, nonce, key);
    const txt = new TextDecoder().decode(pt);
    try {
      return JSON.parse(txt);
    } catch {
      return txt;
    }
  } catch (e) {
    console.error('Decryption failed:', e);
    throw new Error('Decryption failed');
  }
}
