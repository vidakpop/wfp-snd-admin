/**
 * Code standards — the platform's uniform identifier conventions.
 *
 * Codes are stable forever (sessions, attendance and devices reference
 * them), so these helpers only ever SUGGEST: they prefill create dialogs
 * with the next code in the standard sequence, and the user can still
 * edit before saving. The conventions:
 *
 *   Community    COM-XXXX       (from the display name, 4 uppercase chars)
 *   Group        GRP-<COMM>-<PATHWAY>-NN   (community suffix + MIL/HUSB/PBW + sequence)
 *   Participant  <GROUP-CODE>-PNN          (group prefix + roster sequence)
 *   Facilitator  FAC-NNN        (global sequence)
 */

const ALNUM = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "");

/** COM-XXXX from the community's display name (editable suggestion). */
export function suggestCommunityCode(displayName: string): string {
  const parts = displayName
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9 ]/g, "")
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "";
  if (parts.length === 1) return `COM-${parts[0].slice(0, 4)}`;
  return `COM-${parts[0].slice(0, 2)}${parts[1].slice(0, 2)}`;
}

const PATHWAY_TAG: Record<string, string> = {
  MIL: "MIL",
  HUSBAND: "HUSB",
  PBW: "PBW",
};

/**
 * GRP-<COMM>-<PATHWAY>-NN — the next sequence for that community+pathway,
 * derived from the codes that already exist.
 */
export function suggestGroupCode(
  communityCode: string,
  pathway: "MIL" | "HUSBAND" | "PBW",
  existingGroupCodes: readonly string[],
): string {
  const comm = ALNUM(communityCode.replace(/^COM-/, ""));
  const tag = PATHWAY_TAG[pathway] ?? pathway;
  if (!comm || !tag) return "";
  const prefix = `GRP-${comm}-${tag}-`;
  const used = existingGroupCodes
    .filter((c) => c.startsWith(prefix))
    .map((c) => Number.parseInt(c.slice(prefix.length), 10))
    .filter((n) => !Number.isNaN(n));
  const next = (used.length > 0 ? Math.max(...used) : 0) + 1;
  return `${prefix}${String(next).padStart(2, "0")}`;
}

/** <GROUP-CODE>-PNN — the next roster sequence in that group. */
export function suggestParticipantCode(
  groupCode: string,
  existingCodes: readonly string[],
): string {
  if (!groupCode) return "";
  const prefix = `${groupCode}-P`;
  const used = existingCodes
    .filter((c) => c.startsWith(prefix))
    .map((c) => Number.parseInt(c.slice(prefix.length), 10))
    .filter((n) => !Number.isNaN(n));
  const next = (used.length > 0 ? Math.max(...used) : 0) + 1;
  return `${prefix}${String(next).padStart(2, "0")}`;
}

/** FAC-NNN — the next facilitator in the global sequence. */
export function suggestFacilitatorCode(
  existingCodes: readonly string[],
): string {
  const used = existingCodes
    .filter((c) => /^FAC-\d+$/.test(c))
    .map((c) => Number.parseInt(c.slice(4), 10))
    .filter((n) => !Number.isNaN(n));
  const next = (used.length > 0 ? Math.max(...used) : 0) + 1;
  return `FAC-${String(next).padStart(3, "0")}`;
}
