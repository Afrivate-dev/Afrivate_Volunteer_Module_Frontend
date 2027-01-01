/**
 * Normalize website for API storage: add https:// when the user omits a scheme.
 * Empty input stays empty; http:// and https:// are left unchanged.
 */
export function normalizeWebsiteForStorage(raw) {
  const s = String(raw ?? "").trim();
  if (!s) return "";
  const lower = s.toLowerCase();
  if (lower.startsWith("http://") || lower.startsWith("https://")) return s;
  return `https://${s}`;
}

export const WEBSITE_ERROR =
  "Enter a valid website address, for example https://yourwebsite.com, or leave it blank.";

/** Empty websites are allowed. Anything else must be an http(s) address with a dotted host. */
export function isValidWebsite(raw) {
  const s = String(raw ?? "").trim();
  if (!s) return true;
  if (/\s/.test(s)) return false;
  try {
    const url = new URL(normalizeWebsiteForStorage(s));
    if (url.protocol !== "http:" && url.protocol !== "https:") return false;
    const host = url.hostname;
    if (!host || !host.includes(".")) return false;
    if (host.startsWith(".") || host.endsWith(".")) return false;
    return true;
  } catch {
    return false;
  }
}
