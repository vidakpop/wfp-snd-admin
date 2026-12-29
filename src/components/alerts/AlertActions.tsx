"use client";

/**
 * Acknowledge / resolve actions with a resolution note. Demo data is
 * read-only: actions are recorded in this browser session only and are
 * clearly labelled as such; the audit trail persists once the backend
 * ships. Closing requires a documented outcome (walkthrough: "close alert
 * only after reason resolved or documented").
 */
import { useState } from "react";
import { Button } from "@/components/ui";
import { AlertHistory } from "./AlertHistory";
import { StatusBadge } from "./badges";
import type { AlertHistoryEntry, AlertStatus } from "@/lib/demo/alerts";

const ACTOR = "Admin (portal)";

export function AlertActions({
  alertId,
  initialStatus,
}: {
  alertId: string;
  initialStatus: AlertStatus;
}) {
  const [status, setStatus] = useState<AlertStatus>(initialStatus);
  const [entries, setEntries] = useState<AlertHistoryEntry[]>([]);
  const [note, setNote] = useState("");

  const noteId = `resolution-note-${alertId}`;
  const canAcknowledge = status === "open";
  const canResolve = status !== "resolved" && note.trim().length > 0;
  const locked = status === "resolved";

  const acknowledge = () => {
    if (!canAcknowledge) return;
    setStatus("acknowledged");
    setEntries((prev) => [
      ...prev,
      {
        at: new Date().toISOString(),
        actor: ACTOR,
        action: "acknowledged",
        note: note.trim() || undefined,
      },
    ]);
    setNote("");
  };

  const saveAndResolve = () => {
    if (!canResolve) return;
    const next: AlertHistoryEntry[] = [...entries];
    if (note.trim()) {
      next.push({
        at: new Date().toISOString(),
        actor: ACTOR,
        action: "note",
        note: note.trim(),
      });
    }
    next.push({
      at: new Date().toISOString(),
      actor: ACTOR,
      action: "resolved",
      note: "Closed from the portal — outcome and evidence recorded in the resolution note.",
    });
    setEntries(next);
    setStatus("resolved");
    setNote("");
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-medium uppercase tracking-wide text-muted">
          Session status
        </p>
        <StatusBadge status={status} />
      </div>

      <div>
        <label htmlFor={noteId} className="text-xs font-medium text-muted">
          Resolution note
        </label>
        <textarea
          id={noteId}
          rows={3}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Enter field verification or next action…"
          disabled={locked}
          className="mt-1 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm text-teal-dark placeholder:text-muted/70 disabled:cursor-not-allowed disabled:bg-offwhite"
        />
        <p className="mt-1 text-xs text-muted">
          Record outcome and evidence; close the alert only after the reason
          is resolved or documented.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button variant="secondary" onClick={acknowledge} disabled={!canAcknowledge}>
          Acknowledge alert
        </Button>
        <Button variant="primary" onClick={saveAndResolve} disabled={!canResolve}>
          Save / resolve
        </Button>
        {locked ? (
          <p className="text-xs text-muted">
            Resolved — the demo locks further actions; the audit trail keeps
            the recorded evidence.
          </p>
        ) : (
          <p className="text-xs text-muted">
            Demo data — actions apply in this browser session only.
          </p>
        )}
      </div>

      {entries.length > 0 ? (
        <div className="mt-2 border-t border-border/70 pt-3">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">
            This session
          </p>
          <AlertHistory entries={entries} />
        </div>
      ) : null}
    </div>
  );
}
