import { Card, CardHeader } from "@/components/ui";

/**
 * Tablet help button contract + governance notes (design walkthrough,
 * "Support contacts and escalation" developer notes). Static content —
 * no interactivity, so this stays a Server Component.
 */

const NOTES = [
  {
    label: "Cached on tablets",
    text: "Number, role and operating hours are cached locally on the tablet at the last approved roster/config sync — the help screen opens with no internet.",
  },
  {
    label: "No implied calling",
    text: "The tablet shows the helpline number with a speaker icon; it never places a call unless calling hardware is approved for the device.",
  },
  {
    label: "Internal staff only",
    text: "Directory edits and the support queue are limited to authorised internal staff; numbers are stored masked and shown as +254 7XX XXX XXX.",
  },
] as const;

export function HelpContractCard() {
  return (
    <Card>
      <CardHeader
        title="Tablet help button contract"
        description="Published contacts reach tablets with the next approved roster/config sync — never live."
      />
      <div className="grid gap-4 px-5 py-4 sm:grid-cols-3">
        {NOTES.map((note) => (
          <div key={note.label}>
            <p className="text-xs font-semibold uppercase tracking-wide text-teal">
              {note.label}
            </p>
            <p className="mt-1 text-xs leading-5 text-muted">{note.text}</p>
          </div>
        ))}
      </div>
    </Card>
  );
}
