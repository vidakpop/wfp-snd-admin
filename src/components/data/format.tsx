/**
 * Live-value formatting helpers. Live payloads are sparse (null = the
 * backend has no value) and every missing value renders as "-", never
 * a fabricated or zero stand-in. Timestamps are UTC (that is what the
 * API returns); formatting is locale-independent so SSR output matches
 * hydration exactly.
 */

/** "-" for any missing value, the single rule for sparse live fields. */
export function orDash(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === "") return "-";
  return String(value);
}

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
] as const;

/** Splits "2026-12-27T05:42:00Z" or "2026-12-27" into parts (UTC, always). */
function parseIso(
  iso: string,
): { year: string; month: string; day: string; time: string | null } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}:\d{2}))?/.exec(iso);
  if (!match) return null;
  const [, year, month, day, time] = match;
  return { year, month, day, time: time ?? null };
}

/** "2026-12-27T05:42:00Z" → "27 Dec 2026". */
export function formatUtcDate(iso: string | null): string {
  if (!iso) return "-";
  const parts = parseIso(iso);
  if (!parts) return iso;
  return `${Number(parts.day)} ${MONTHS[Number(parts.month) - 1]} ${parts.year}`;
}

/** "2026-12-27T05:42:00Z" → "27 Dec 2026, 05:42 UTC"; date-only → date. */
export function formatUtcDateTime(iso: string | null): string {
  if (!iso) return "-";
  const parts = parseIso(iso);
  if (!parts) return iso;
  const date = formatUtcDate(iso);
  return parts.time ? `${date}, ${parts.time} UTC` : date;
}

/**
 * "2026-12-27T05:42:00Z" → "27 Dec 2026, 08:42 EAT". East Africa Time,
 * the project's operating zone (administration page: audit timestamps and
 * activity stamps are shown as the staff on the ground read them). EAT is
 * a fixed UTC+3 offset with no daylight saving, so the conversion is pure
 * date arithmetic, deterministic across server and client, no locale.
 */
export function formatEatDateTime(iso: string | null): string {
  if (!iso) return "-";
  const utc = new Date(iso);
  if (Number.isNaN(utc.getTime())) return iso;
  const eat = new Date(utc.getTime() + 3 * 60 * 60 * 1000);
  const hh = String(eat.getUTCHours()).padStart(2, "0");
  const mm = String(eat.getUTCMinutes()).padStart(2, "0");
  return `${eat.getUTCDate()} ${MONTHS[eat.getUTCMonth()]} ${eat.getUTCFullYear()}, ${hh}:${mm} EAT`;
}

const AUDIENCE_NAME: Record<string, string> = {
  MIL: "Mothers-in-law",
  HUSBAND: "Husbands",
  PBW: "Pregnant and breastfeeding women",
};

/** "HUSBAND" → "Husbands"; unknown codes pass through unchanged. */
export function audienceName(code: string | null | undefined): string {
  return code ? (AUDIENCE_NAME[code.toUpperCase()] ?? code) : "-";
}

const LANGUAGE_NAME: Record<string, string> = {
  sw: "Swahili",
  en: "English",
  saq: "Samburu",
};

/** "sw" → "Swahili"; full names are capitalised as they are. */
export function languageName(code: string): string {
  return LANGUAGE_NAME[code.toLowerCase()] ?? titleCase(code);
}

/** "on_leave" → "On leave"; single words capitalised. */
export function titleCase(value: string): string {
  return value
    .split(/[_\s]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}
