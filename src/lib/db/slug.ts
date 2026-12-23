import { randomBytes } from "node:crypto";

const ALPHABET = "0123456789abcdefghjkmnpqrstvwxyz"; // URL-safe, avoids confusing i/l/o/u

/**
 * Generates a short, cryptographically random, URL-safe public report slug
 * (10 chars → >1e15 possibilities, zero extra dependencies).
 */
export function generateReportSlug(length = 10): string {
  const bytes = randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i++) {
    const b = bytes[i] ?? 0;
    out += ALPHABET[b % ALPHABET.length];
  }
  return out;
}

export function getCanonicalAppUrl(): string {
  const raw = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (raw && (raw.startsWith("http://") || raw.startsWith("https://"))) {
    return raw.replace(/\/+$/, "");
  }
  return "http://localhost:3000";
}
