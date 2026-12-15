import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

const MESSAGE_PREFIX = "enc:v1:";

function encryptionKey() {
  const encoded = process.env.MESSAGE_ENCRYPTION_KEY?.trim();
  if (!encoded) {
    const error = new Error("MESSAGE_ENCRYPTION_KEY is not configured.");
    error.code = "MESSAGE_KEY_MISSING";
    throw error;
  }

  const key = Buffer.from(encoded, "base64");
  if (key.length !== 32 || key.toString("base64") !== encoded) {
    const error = new Error("MESSAGE_ENCRYPTION_KEY must be a base64-encoded 32-byte key.");
    error.code = "MESSAGE_KEY_INVALID";
    throw error;
  }
  return key;
}

export function isMessageEncryptionConfigured() {
  try {
    encryptionKey();
    return true;
  } catch {
    return false;
  }
}

function messageAad(senderId, receiverId) {
  return Buffer.from(`matrimony-message:v1:${senderId}:${receiverId}`, "utf8");
}

export function encryptStoredMessage(plaintext, senderId, receiverId) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  cipher.setAAD(messageAad(senderId, receiverId));
  const ciphertext = Buffer.concat([
    cipher.update(String(plaintext), "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return `${MESSAGE_PREFIX}${iv.toString("base64")}.${tag.toString("base64")}.${ciphertext.toString("base64")}`;
}

export function decryptStoredMessage(storedMessage, senderId, receiverId) {
  const value = String(storedMessage ?? "");
  // Preserve and display messages written before storage encryption was enabled.
  if (!value.startsWith(MESSAGE_PREFIX)) return value;

  const [encodedIv, encodedTag, encodedCiphertext, extra] = value.slice(MESSAGE_PREFIX.length).split(".");
  if (!encodedIv || !encodedTag || !encodedCiphertext || extra !== undefined) {
    const error = new Error("Stored encrypted message has an invalid format.");
    error.code = "MESSAGE_CIPHERTEXT_INVALID";
    throw error;
  }

  const iv = Buffer.from(encodedIv, "base64");
  const tag = Buffer.from(encodedTag, "base64");
  const ciphertext = Buffer.from(encodedCiphertext, "base64");
  if (iv.length !== 12 || tag.length !== 16) {
    const error = new Error("Stored encrypted message has invalid cryptographic parameters.");
    error.code = "MESSAGE_CIPHERTEXT_INVALID";
    throw error;
  }

  const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), iv);
  decipher.setAAD(messageAad(senderId, receiverId));
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString("utf8");
}
