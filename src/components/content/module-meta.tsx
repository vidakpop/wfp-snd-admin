/**
 * Shared presentation helpers for the LIVE content-registry views
 * (/content, /content/[moduleId], /content/publish, /languages):
 * audience + status labels (never raw enums in user-facing copy), the
 * publishable lock badge, the server's publish preconditions as honest
 * blockers, and sparse-asset formatting.
 *
 * Nothing here fabricates or hardcodes module state: the MIL06 governance
 * gate is only ever surfaced from the server's own 422 detail by the
 * calling components, this file has no per-module logic at all.
 */
import { Badge } from "@/components/ui";
import type { BadgeTone } from "@/components/ui";
import { LockIcon } from "@/components/content/icons";
import type { AudienceTrack, ModuleStatus } from "@/lib/api";

/* ------------------------------------------------------ audience labels -- */

/** Registry audience tracks → programme vocabulary (never raw enums). */
const AUDIENCE_LABEL: Record<AudienceTrack, string> = {
  MIL: "Mothers-in-law",
  HUSBAND: "Husbands",
  PBW: "Pregnant & breastfeeding women",
};

export const audienceLabel = (track: AudienceTrack): string =>
  AUDIENCE_LABEL[track] ?? track;

/** Course-library tabs. All plus one per audience track (?audience=). */
export const AUDIENCE_TABS: ReadonlyArray<{
  value: AudienceTrack | null;
  label: string;
}> = [
  { value: null, label: "All" },
  { value: "MIL", label: "Mothers-in-law" },
  { value: "HUSBAND", label: "Husbands" },
  { value: "PBW", label: "Pregnant & breastfeeding women" },
];

/** ?audience= value → track (null = All tab); unknown values show All. */
export function parseAudienceTrack(
  value: string | undefined,
): AudienceTrack | null {
  return value === "MIL" || value === "HUSBAND" || value === "PBW"
    ? value
    : null;
}

/* ------------------------------------------------------- status badges -- */

/**
 * Registry status → label + tone: draft neutral gray, review amber,
 * published mint, retired muted (admin brief §06 review vocabulary).
 */
export function moduleStatusMeta(status: ModuleStatus): {
  label: string;
  tone: BadgeTone;
} {
  switch (status) {
    case "draft":
      return { label: "Draft", tone: "gray" };
    case "review":
      return { label: "In review", tone: "amber" };
    case "published":
      return { label: "Published", tone: "mint" };
    case "retired":
      return { label: "Retired", tone: "gray" };
  }
}

export function ModuleStatusBadge({ status }: { status: ModuleStatus }) {
  const meta = moduleStatusMeta(status);
  return <Badge tone={meta.tone}>{meta.label}</Badge>;
}

/**
 * The registry's publishable flag, "cleared for publishing" after
 * programme sign-off. false is not an error state, it is the gate the
 * server enforces on every publish attempt.
 */
export function PublishableBadge({ publishable }: { publishable: boolean }) {
  return (
    <span
      title={
        publishable
          ? "Cleared for publishing, programme sign-off is recorded in the registry"
          : "Not cleared for publishing yet, the registry gates publishing on programme sign-off"
      }
    >
      <Badge tone={publishable ? "mint" : "gray"}>
        {!publishable ? (
          <LockIcon className="me-1 inline h-3 w-3 align-[-1.5px]" />
        ) : null}
        {publishable ? "Publishable" : "Not publishable"}
      </Badge>
    </span>
  );
}

/* ---------------------------------------------------- publish gate math -- */

export interface PublishPreconditions {
  status: ModuleStatus;
  publishable: boolean;
  assetCount: number;
}

/**
 * The server's publish preconditions (POST /publish requires status
 * "review" + publishable + at least one registered asset) as honest UI
 * reasons, a blocked publish button always says which precondition is
 * missing, in the server's own vocabulary. (Rows already in review never
 * carry the status blocker.)
 */
export function publishBlockers(m: PublishPreconditions): string[] {
  const blockers: string[] = [];
  if (m.status !== "review") {
    blockers.push(
      `a move to In review (current status: “${moduleStatusMeta(m.status).label}”)`,
    );
  }
  if (!m.publishable) {
    blockers.push("programme sign-off (publishable)");
  }
  if (m.assetCount < 1) {
    blockers.push("at least one registered asset");
  }
  return blockers;
}

/* --------------------------------------------------- language + assets -- */

/** Registry language code → human label; unknown codes stay as-is. */
export function languageLabel(code: string): string {
  switch (code) {
    case "samburu":
      return "Samburu";
    case "sw":
      return "Swahili";
    case "en":
      return "English";
    default:
      return code.replace(/_/g, " ");
  }
}

/** size_bytes → "12.4 MB"; missing values render "-", never a zero. */
export function formatAssetSize(sizeBytes: number | null): string {
  if (sizeBytes === null) return "-";
  if (sizeBytes < 1024) return `${sizeBytes} B`;
  const kb = sizeBytes / 1024;
  if (kb < 1024) return `${kb < 10 ? kb.toFixed(1) : Math.round(kb)} kB`;
  const mb = kb / 1024;
  if (mb < 1024) return `${mb < 10 ? mb.toFixed(1) : Math.round(mb)} MB`;
  const gb = mb / 1024;
  return `${gb < 10 ? gb.toFixed(1) : Math.round(gb)} GB`;
}

/** duration_sec → "2 m 14 s"; missing values render "-". */
export function formatAssetDuration(durationSec: number | null): string {
  if (durationSec === null) return "-";
  if (durationSec < 60) return `${durationSec} s`;
  const minutes = Math.floor(durationSec / 60);
  const seconds = durationSec % 60;
  return seconds > 0 ? `${minutes} m ${seconds} s` : `${minutes} m`;
}

/** sha256 short form for table cells, the full digest stays on hover. */
export const shortSha = (sha: string): string => sha.slice(0, 12);
