/**
 * Release policy side card — surfaced from the walkthrough developer notes
 * and admin brief §05 so the operating rules are visible next to the data.
 */
import { Card, CardHeader } from "@/components/ui";

const RULES = [
  "Stable language IDs: display labels and locales can change without rewriting history.",
  "Only approved language versions can be included in releases.",
  "Read-aloud uses approved pre-recorded narration attached per screen key — no online or on-device text-to-speech dependency.",
  "Explicitly approved fallback only: an English fallback is flagged, never silent, and missing audio blocks publishing.",
];

export function ReleasePolicyCard() {
  return (
    <Card>
      <CardHeader
        title="Release policy"
        description="Language package gates (admin brief §05)."
      />
      <ul className="space-y-2.5 px-5 py-4">
        {RULES.map((rule) => (
          <li key={rule} className="flex gap-2 text-xs text-muted">
            <span aria-hidden className="mt-0.5 text-teal">•</span>
            <span>{rule}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
