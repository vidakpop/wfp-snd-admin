"use client";

/**
 * Archive action for the community detail header. Archive — never delete:
 * a community with reporting history keeps every cohort, assignment and
 * metric (admin brief §03). Confirmation is always required.
 */
import { useState } from "react";
import { ConfirmDialog } from "@/components/communities/ConfirmDialog";

export function ArchiveCommunityButton({
  communityId,
  displayName,
  cohortCount,
  deviceCount,
  status,
}: {
  communityId: string;
  displayName: string;
  cohortCount: number;
  deviceCount: number;
  status: "active" | "archived";
}) {
  const [open, setOpen] = useState(false);
  const [archived, setArchived] = useState(false);
  /** Write surfaces are hidden for read-only roles — the backend would
   * refuse the action anyway. The archived status chip stays visible to
   * everyone; only the Archive action is gated. */
  const canWrite = useCanWrite();

  if (status === "archived" || archived) {
    return (
      <span className="inline-flex items-center rounded-lg border border-border bg-offwhite px-4 py-2 text-sm text-muted">
        Archived — history preserved
      </span>
    );
  }

  if (!canWrite) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 rounded-lg border border-border bg-white px-4 py-2 text-sm font-medium text-rose transition-colors hover:border-rose hover:bg-rose-soft"
      >
        Archive community
      </button>
      <ConfirmDialog
        open={open}
        title={`Archive ${displayName}?`}
        body={
          <>
            <p>
              {communityId} has {cohortCount} cohort
              {cohortCount === 1 ? "" : "s"} and {deviceCount} assigned device
              {deviceCount === 1 ? "" : "s"} with reporting history.
            </p>
            <p className="mt-2">
              Archiving preserves every cohort, assignment and synced metric —
              communities with programme history are never deleted. Archived
              communities cannot receive new cohorts or device assignments.
            </p>
          </>
        }
        confirmLabel="Archive community"
        focusCancel
        onConfirm={() => {
          setArchived(true);
          setOpen(false);
        }}
        onCancel={() => setOpen(false)}
      />
    </>
  );
}
import { useCanWrite } from "@/lib/auth/session";
