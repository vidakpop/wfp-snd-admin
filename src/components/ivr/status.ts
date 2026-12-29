import type { BadgeTone } from "@/components/ui";
import type {
  CampaignStatus,
  ConsentState,
  ExceptionSeverity,
} from "@/lib/demo/ivr";

/** Campaign status presentation (draft / testing / approved / paused). */
export const STATUS_META: Record<
  CampaignStatus,
  { label: string; tone: BadgeTone }
> = {
  draft: { label: "Draft", tone: "gray" },
  testing: { label: "Testing", tone: "sky" },
  approved: { label: "Approved", tone: "teal" },
  paused: { label: "Paused", tone: "amber" },
};

/** Consent-state presentation for IVR tables (brief §11 consent + link). */
export const CONSENT_META: Record<
  ConsentState,
  { label: string; chip: string }
> = {
  consented: {
    label: "Consented",
    chip: "bg-mint text-teal",
  },
  withdrawn: {
    label: "Withdrawn",
    chip: "bg-rose-soft text-rose",
  },
  none: {
    label: "No consent record",
    chip: "bg-offwhite text-muted border border-border",
  },
};

/** Exception severity presentation (brief §13 alert handling). */
export const SEVERITY_META: Record<
  ExceptionSeverity,
  { label: string; chip: string }
> = {
  critical: { label: "Critical", chip: "bg-rose-soft text-rose" },
  warning: { label: "Warning", chip: "bg-amber-soft text-amber" },
  info: { label: "Info", chip: "bg-sky-soft text-sky" },
};
