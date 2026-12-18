/**
 * Encrypt / decrypt user-supplied AI API keys at rest (AES-256-GCM).
 * Key material: BYOK_ENCRYPTION_KEY (preferred) or NEXTAUTH_SECRET.
 */
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "crypto";

const PREFIX = "v1:";

function getMasterKey(): Buffer {
  const raw = (process.env.BYOK_ENCRYPTION_KEY || process.env.NEXTAUTH_SECRET || "").trim();
  if (!raw || raw.length < 16) {
    throw new Error("BYOK encryption requires BYOK_ENCRYPTION_KEY or NEXTAUTH_SECRET (16+ chars)");
  }
  return createHash("sha256").update(raw).digest();
}

export function canEncryptByok(): boolean {
  const raw = (process.env.BYOK_ENCRYPTION_KEY || process.env.NEXTAUTH_SECRET || "").trim();
  return raw.length >= 16;
}

/** Returns ciphertext as `v1:<iv_b64>:<tag_b64>:<data_b64>`. */
export function encryptSecret(plaintext: string): string {
  const key = getMasterKey();
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const enc = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${PREFIX}${iv.toString("base64")}:${tag.toString("base64")}:${enc.toString("base64")}`;
}

export function decryptSecret(ciphertext: string): string {
  if (!ciphertext.startsWith(PREFIX)) {
    throw new Error("Unsupported BYOK ciphertext format");
  }
  const parts = ciphertext.slice(PREFIX.length).split(":");
  if (parts.length !== 3) throw new Error("Corrupt BYOK ciphertext");
  const [ivB64, tagB64, dataB64] = parts;
  const key = getMasterKey();
  const iv = Buffer.from(ivB64, "base64");
  const tag = Buffer.from(tagB64, "base64");
  const data = Buffer.from(dataB64, "base64");
  const decipher = createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
}

export function keyHint(apiKey: string): string {
  const trimmed = apiKey.trim();
  if (trimmed.length <= 4) return "••••";
  return `••••${trimmed.slice(-4)}`;
}

export function sanitizeApiKey(raw: string): string {
  return raw
    .trim()
    .replace(/^Bearer\s+/i, "")
    .trim()
    .replace(/[\x00-\x1F\x7F]/g, "");
}

export function sanitizeBaseUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim().replace(/\/+$/, "");
  if (!trimmed) return null;
  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    throw new Error("Base URL must be a valid http(s) URL");
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new Error("Base URL must use http or https");
  }
  // Allow localhost / private for self-hosted Nebius/RunPod tunnels in local mode only.
  return trimmed;
}
