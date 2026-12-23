import crypto from "crypto";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12;
const AUTH_TAG_LENGTH = 16;

function getMasterSecret(): string {
  const secret = process.env.APP_SECRET;
  if (secret && secret.length >= 16) {
    return secret;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("APP_SECRET must be set to at least 16 characters in production.");
  }
  return "dev-fallback-amigo-secreto-secret-key-do-not-use-in-prod";
}

function deriveKey(purpose: string): Buffer {
  return crypto
    .createHmac("sha256", getMasterSecret())
    .update(`amigo-secreto:v2:${purpose}`)
    .digest();
}

export interface MatchPayload {
  targetId: string;
  drawVersion: number;
}

/**
 * Encrypts who a participant drew using AES-256-GCM with Associated Authenticated Data (AAD)
 * bound to (eventId, participantId). Even with direct database access, matches are opaque
 * and cannot be swapped between rows.
 */
export function encryptMatch(
  eventId: string,
  participantId: string,
  payload: MatchPayload
): string {
  const key = deriveKey("match-encryption");
  const iv = crypto.randomBytes(IV_LENGTH);
  const aad = Buffer.from(`${eventId}:${participantId}`, "utf8");
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv, {
    authTagLength: AUTH_TAG_LENGTH,
  });
  cipher.setAAD(aad);

  const plaintext = Buffer.from(JSON.stringify(payload), "utf8");
  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return `v2.${iv.toString("base64url")}.${authTag.toString("base64url")}.${encrypted.toString("base64url")}`;
}

export function decryptMatch(
  eventId: string,
  participantId: string,
  ciphertext: string
): MatchPayload | null {
  if (!ciphertext || !ciphertext.startsWith("v2.")) {
    return null;
  }
  try {
    const [, ivB64, tagB64, dataB64] = ciphertext.split(".");
    if (!ivB64 || !tagB64 || !dataB64) return null;

    const key = deriveKey("match-encryption");
    const iv = Buffer.from(ivB64, "base64url");
    const authTag = Buffer.from(tagB64, "base64url");
    const data = Buffer.from(dataB64, "base64url");
    const aad = Buffer.from(`${eventId}:${participantId}`, "utf8");

    const decipher = crypto.createDecipheriv(ALGORITHM, key, iv, {
      authTagLength: AUTH_TAG_LENGTH,
    });
    decipher.setAAD(aad);
    decipher.setAuthTag(authTag);

    const decrypted = Buffer.concat([decipher.update(data), decipher.final()]);
    const parsed = JSON.parse(decrypted.toString("utf8")) as MatchPayload;
    if (typeof parsed.targetId !== "string" || typeof parsed.drawVersion !== "number") {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

/**
 * Blinded HMAC identifier for an anonymous chat pair so the database never links giverId <-> receiverId.
 */
export function computePairHash(
  eventId: string,
  drawVersion: number,
  giverId: string,
  receiverId: string
): string {
  const key = deriveKey("anonymous-chat-pair");
  return crypto
    .createHmac("sha256", key)
    .update(`${eventId}:${drawVersion}:${giverId}:${receiverId}`)
    .digest("hex");
}

export function encryptMessage(pairHash: string, body: string): string {
  const key = deriveKey("anonymous-chat-body");
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv, {
    authTagLength: AUTH_TAG_LENGTH,
  });
  cipher.setAAD(Buffer.from(pairHash, "utf8"));

  const encrypted = Buffer.concat([
    cipher.update(Buffer.from(body, "utf8")),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();

  return `m2.${iv.toString("base64url")}.${authTag.toString("base64url")}.${encrypted.toString("base64url")}`;
}

export function decryptMessage(pairHash: string, ciphertext: string): string {
  if (!ciphertext || !ciphertext.startsWith("m2.")) {
    return "";
  }
  try {
    const [, ivB64, tagB64, dataB64] = ciphertext.split(".");
    if (!ivB64 || !tagB64 || !dataB64) return "";

    const key = deriveKey("anonymous-chat-body");
    const decipher = crypto.createDecipheriv(
      ALGORITHM,
      key,
      Buffer.from(ivB64, "base64url"),
      { authTagLength: AUTH_TAG_LENGTH }
    );
    decipher.setAAD(Buffer.from(pairHash, "utf8"));
    decipher.setAuthTag(Buffer.from(tagB64, "base64url"));

    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(dataB64, "base64url")),
      decipher.final(),
    ]);
    return decrypted.toString("utf8");
  } catch {
    return "";
  }
}

export function normalizeDigits(value: string): string {
  return value.replace(/\D/g, "");
}

export function hashCpf(cpf: string): { hash: string; last4: string } {
  const digits = normalizeDigits(cpf);
  if (digits.length < 4) {
    return { hash: "", last4: "" };
  }
  const key = deriveKey("cpf-lookup");
  const hash = crypto.createHmac("sha256", key).update(digits).digest("hex");
  return { hash, last4: digits.slice(-4) };
}

export function generateMagicToken(): string {
  return crypto.randomBytes(20).toString("base64url");
}

export function generatePin(): string {
  return String(crypto.randomInt(100000, 1000000));
}

export function generateEventSlug(title: string): string {
  const cleaned = title
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 16);
  const suffix = crypto.randomInt(1000, 9999);
  return `${cleaned || "AMIGO"}-${suffix}`;
}
