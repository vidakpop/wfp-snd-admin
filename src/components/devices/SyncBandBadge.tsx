import { Badge } from "@/components/ui";
import { bandLabel, type DeviceSyncBand } from "@/lib/demo/devices";

/**
 * Staleness badge for a device's last successful sync (ticket WFP-40):
 * Active ≤ 7 d → mint, Expected 8-28 d → amber, Stale > 28 d and
 * never-connected → rose. Bands come from syncBand() in @/lib/api.
 */
const TONES: Record<DeviceSyncBand, "mint" | "amber" | "rose"> = {
  active: "mint",
  expected: "amber",
  stale: "rose",
  never: "rose",
};

export function SyncBandBadge({ band }: { band: DeviceSyncBand }) {
  return <Badge tone={TONES[band]}>{bandLabel(band)}</Badge>;
}
