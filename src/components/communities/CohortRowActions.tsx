"use client";

/**
 * Cohort row actions — live cohort management where cohorts are shown
 * (the community detail cohorts table). Metadata editing is a partial
 * PATCH (CohortPatchRequest only: name, dates, module, schedule, roster
 * size, active — group_code/audience/community are fixed and never
 * editable here). Deleting is the guarded hard delete: a 422 names the
 * blockers verbatim (participants, assignments, tablets) and nothing
 * cascades.
 */
import { useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/communities/ConfirmDialog";
import { useAdminMutation } from "@/components/data/use-admin-mutation";
import {
  deleteCohort,
  patchCohort,
  type CohortOut,
  type CohortPatch,
} from "@/lib/api";

const inputCls =
  "mt-1.5 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm text-teal-dark transition-colors placeholder:text-muted/70 hover:border-primary/40 focus-visible:border-primary";

const editButtonCls =
  "inline-flex items-center gap-2 rounded-lg border border-border bg-white px-4 py-2 text-sm font-medium text-teal transition-colors hover:border-teal hover:bg-mint-soft";

/** Human labels for the toast's changed-field list. */
const FIELD_LABEL: Record<string, string> = {
  cohort_name: "Name",
  start_date: "Start date",
  target_module: "Target module",
  meeting_schedule: "Meeting schedule",
  roster_size: "Roster size",
  active: "Status",
};

const changedList = (patch: CohortPatch): string =>
  Object.keys(patch)
    .map((k) => FIELD_LABEL[k] ?? k)
    .join(", ");

export function CohortRowActions({
  cohort,
  onRefresh,
}: {
  cohort: CohortOut;
  /** Reload the community detail so the table reflects the write. */
  onRefresh: () => void;
}) {
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  /** Write surfaces are hidden for read-only roles — the backend would
   * refuse the action anyway. */
  const canWrite = useCanWrite();
  if (!canWrite) return null;

  return (
    <>
      <span className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          className={editButtonCls}
          onClick={() => setEditOpen(true)}
        >
          Edit metadata
        </button>
        <button
          type="button"
          className="text-sm font-medium text-rose hover:underline"
          onClick={() => setDeleteOpen(true)}
        >
          Delete
        </button>
      </span>

      {editOpen ? (
        <CohortMetadataDialog
          cohort={cohort}
          onClose={() => setEditOpen(false)}
          onSaved={() => {
            setEditOpen(false);
            onRefresh();
          }}
        />
      ) : null}

      <CohortDeleteDialog
        open={deleteOpen}
        cohort={cohort}
        onClose={() => setDeleteOpen(false)}
        onDeleted={() => {
          setDeleteOpen(false);
          onRefresh();
        }}
      />
    </>
  );
}

/** Partial metadata edit — only changed fields are sent (the server
 * rejects an empty patch with 422 "No editable fields supplied").
 * Mounted only while open, so the form seeds from the current cohort
 * on every open and a cancelled edit never leaks into the next one. */
function CohortMetadataDialog({
  cohort,
  onClose,
  onSaved,
}: {
  cohort: CohortOut;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(cohort.cohort_name);
  const [startDate, setStartDate] = useState(cohort.start_date ?? "");
  const [targetModule, setTargetModule] = useState(cohort.target_module ?? "");
  const [schedule, setSchedule] = useState(cohort.meeting_schedule ?? "");
  const [rosterSize, setRosterSize] = useState(String(cohort.roster_size));
  const [active, setActive] = useState(cohort.active);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /** Changed fields only — audience/community/code are never sent. */
  const buildPatch = (): CohortPatch => {
    const patch: CohortPatch = {};
    if (name.trim() !== cohort.cohort_name && name.trim()) {
      patch.cohort_name = name.trim();
    }
    if (startDate !== (cohort.start_date ?? "")) patch.start_date = startDate || null;
    if (targetModule !== (cohort.target_module ?? "")) {
      patch.target_module = targetModule || null;
    }
    if (schedule !== (cohort.meeting_schedule ?? "")) {
      patch.meeting_schedule = schedule || null;
    }
    const parsedSize = Number.parseInt(rosterSize, 10);
    if (!Number.isNaN(parsedSize) && parsedSize !== cohort.roster_size) {
      patch.roster_size = parsedSize;
    }
    if (active !== cohort.active) patch.active = active;
    return patch;
  };

  const patch = buildPatch();
  const hasChanges = Object.keys(patch).length > 0;

  const submit = async () => {
    if (!hasChanges) return;
    setBusy(true);
    setError(null);
    try {
      await patchCohort(cohort.group_code, patch);
      toast.success(`Cohort ${cohort.group_code} updated.`, {
        description: `${changedList(patch)} changed.`,
      });
      onSaved();
    } catch (cause) {
      const message =
        cause instanceof Error
          ? (cause as { detail?: string | null }).detail ?? cause.message
          : "The request failed.";
      setError(message);
      toast.error(`Cohort ${cohort.group_code} was not updated`, {
        description: message,
        duration: 8000,
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <ConfirmDialog
      open
      title={`Edit cohort metadata — ${cohort.group_code}`}
      body={
        <div className="space-y-3">
          <p className="text-sm leading-relaxed text-muted">
            Only schedule and roster metadata is editable. The group code,
            audience and community anchor participant rosters and device
            links — they never move here.
          </p>
          <label className="block text-xs font-medium text-muted-foreground">
            Cohort name
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={inputCls}
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs font-medium text-muted-foreground">
              Start date
              <input
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                placeholder="YYYY-MM-DD"
                spellCheck={false}
                className={inputCls}
              />
            </label>
            <label className="block text-xs font-medium text-muted-foreground">
              Target module
              <input
                value={targetModule}
                onChange={(e) => setTargetModule(e.target.value)}
                placeholder="MIL01"
                spellCheck={false}
                className={inputCls}
              />
            </label>
          </div>
          <label className="block text-xs font-medium text-muted-foreground">
            Meeting schedule
            <input
              value={schedule}
              onChange={(e) => setSchedule(e.target.value)}
              placeholder="Fridays 11:00 · school compound"
              className={inputCls}
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs font-medium text-muted-foreground">
              Roster size
              <input
                type="number"
                min={0}
                value={rosterSize}
                onChange={(e) => setRosterSize(e.target.value)}
                className={inputCls}
              />
            </label>
            <label className="mt-6 flex items-center gap-2 text-xs font-medium text-muted-foreground">
              <input
                type="checkbox"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
                className="h-4 w-4 rounded border-border"
              />
              Active cohort
            </label>
          </div>
          {error ? (
            <p
              role="alert"
              className="whitespace-pre-wrap break-words text-xs font-medium text-warning"
            >
              {error}
            </p>
          ) : null}
        </div>
      }
      confirmLabel="Save changes"
      busy={busy}
      onConfirm={submit}
      onCancel={onClose}
    />
  );
}

/** Guarded cohort delete — the 422 guard detail renders verbatim. */
function CohortDeleteDialog({
  open,
  cohort,
  onClose,
  onDeleted,
}: {
  open: boolean;
  cohort: CohortOut;
  onClose: () => void;
  onDeleted: () => void;
}) {
  const deletion = useAdminMutation(() => deleteCohort(cohort.group_code), {
    successMessage: `Cohort ${cohort.group_code} deleted.`,
    onDone: onDeleted,
  });

  return (
    <ConfirmDialog
      open={open}
      title={`Delete cohort ${cohort.group_code}?`}
      body={
        <div className="space-y-2">
          <p className="leading-relaxed">
            This permanently removes {cohort.cohort_name} ({cohort.group_code})
            — roster row, schedule and metadata. Participants, facilitator
            assignments or tablets still referencing it will block the
            delete, and nothing is ever cascaded.
          </p>
          {deletion.error ? (
            <p
              role="alert"
              className="whitespace-pre-wrap break-words rounded-lg border border-rose/40 bg-rose-soft px-3 py-2 text-xs font-medium leading-relaxed text-rose"
            >
              {deletion.error}
            </p>
          ) : null}
        </div>
      }
      confirmLabel={`Delete ${cohort.group_code}`}
      focusCancel
      busy={deletion.busy}
      onConfirm={() => void deletion.run()}
      onCancel={() => {
        deletion.clear();
        onClose();
      }}
    />
  );
}
import { useCanWrite } from "@/lib/auth/session";
