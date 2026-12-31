"use client";

/**
 * Group write dialogs — shared by the groups list rows and the group
 * detail hub. Metadata editing is a partial PATCH (CohortPatchRequest:
 * name, dates, module, schedule, roster size, status — group_code,
 * audience and community are fixed keys and never move). Deleting is the
 * guarded hard delete: a 422 names the blockers verbatim (participants,
 * assignments, tablets) and nothing cascades.
 */
import { useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/communities/ConfirmDialog";
import { useCanWrite } from "@/lib/auth/session";
import { deleteCohort, patchCohort, type CohortPatch } from "@/lib/api";

export const inputCls =
  "mt-1.5 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm text-teal-dark transition-colors placeholder:text-muted/70 hover:border-primary/40 focus-visible:border-primary";

export const labelCls =
  "block text-xs font-medium text-muted-foreground";

const editButtonCls =
  "inline-flex items-center gap-2 rounded-lg border border-border bg-white px-4 py-2 text-sm font-medium text-teal transition-colors hover:border-teal hover:bg-mint-soft";

const errorCls = "whitespace-pre-wrap break-words text-xs font-medium text-warning";

/** The editable group shape both CohortListItem and CohortOut satisfy. */
export interface EditableGroupFields {
  group_code: string;
  cohort_name: string;
  start_date: string | null;
  target_module: string | null;
  meeting_schedule: string | null;
  roster_size: number;
  active: boolean;
}

const FIELD_LABEL: Record<string, string> = {
  cohort_name: "Name",
  start_date: "Start date",
  target_module: "Target module",
  meeting_schedule: "Meeting schedule",
  roster_size: "Roster size",
  active: "Status",
};

/** Partial metadata edit — only changed fields are sent (the server
 * rejects an empty patch with 422 "No editable fields supplied").
 * Mounted only while open, so a cancelled edit never leaks. */
export function GroupMetadataDialog({
  cohort,
  onClose,
  onSaved,
}: {
  cohort: EditableGroupFields;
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

  const patch: CohortPatch = {};
  if (name.trim() && name.trim() !== cohort.cohort_name)
    patch.cohort_name = name.trim();
  if (startDate !== (cohort.start_date ?? "")) patch.start_date = startDate || null;
  if (targetModule !== (cohort.target_module ?? ""))
    patch.target_module = targetModule || null;
  if (schedule !== (cohort.meeting_schedule ?? ""))
    patch.meeting_schedule = schedule || null;
  const parsedSize = Number.parseInt(rosterSize, 10);
  if (!Number.isNaN(parsedSize) && parsedSize !== cohort.roster_size)
    patch.roster_size = parsedSize;
  if (active !== cohort.active) patch.active = active;

  const hasChanges = Object.keys(patch).length > 0;

  const submit = async () => {
    if (!hasChanges) return;
    setBusy(true);
    setError(null);
    try {
      await patchCohort(cohort.group_code, patch);
      toast.success(`Group ${cohort.group_code} updated.`, {
        description: `${Object.keys(patch)
          .map((k) => FIELD_LABEL[k] ?? k)
          .join(", ")} changed.`,
      });
      onSaved();
    } catch (cause) {
      const message =
        cause instanceof Error
          ? (cause as { detail?: string | null }).detail ?? cause.message
          : "The request failed.";
      setError(message);
      toast.error(`Group ${cohort.group_code} was not updated`, {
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
      title={`Edit group ${cohort.group_code}`}
      body={
        <div className="space-y-3">
          <p className="text-sm leading-relaxed text-muted">
            Only schedule and roster metadata is editable. The group code,
            pathway and community anchor participant rosters and device
            links — they never move here.
          </p>
          <label className={labelCls}>
            Group name
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={inputCls}
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className={labelCls}>
              Start date
              <input
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                placeholder="YYYY-MM-DD"
                spellCheck={false}
                className={inputCls}
              />
            </label>
            <label className={labelCls}>
              Next module
              <input
                value={targetModule}
                onChange={(e) => setTargetModule(e.target.value)}
                placeholder="MIL03"
                spellCheck={false}
                className={inputCls}
              />
            </label>
          </div>
          <label className={labelCls}>
            Meeting schedule
            <input
              value={schedule}
              onChange={(e) => setSchedule(e.target.value)}
              placeholder="Fridays 11:00 · school compound"
              className={inputCls}
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className={labelCls}>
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
              Active group
            </label>
          </div>
          {error ? (
            <p role="alert" className={errorCls}>
              {error}
            </p>
          ) : null}
        </div>
      }
      confirmLabel={hasChanges ? "Save changes" : "No changes"}
      busy={busy}
      onConfirm={submit}
      onCancel={onClose}
    />
  );
}

/** Guarded delete — the 422 guard detail renders verbatim. */
export function GroupDeleteDialog({
  cohort,
  onClose,
  onDeleted,
}: {
  cohort: EditableGroupFields;
  onClose: () => void;
  onDeleted: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      await deleteCohort(cohort.group_code);
      toast.success(`Group ${cohort.group_code} deleted.`);
      onDeleted();
    } catch (cause) {
      const message =
        cause instanceof Error
          ? (cause as { detail?: string | null }).detail ?? cause.message
          : "The request failed.";
      setError(message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <ConfirmDialog
      open
      title={`Delete group ${cohort.group_code}?`}
      body={
        <div className="space-y-3">
          <p className="text-sm leading-relaxed text-muted">
            This permanently removes <strong>{cohort.cohort_name}</strong> from
            the roster. The server refuses while participants, facilitator
            assignments or tablets still reference the group — their codes
            will be listed below if so. Prefer unticking Active in Edit when a
            group finished its cycle; delete is for wrongly-created groups
            before delivery.
          </p>
          {error ? (
            <p role="alert" className={errorCls}>
              {error}
            </p>
          ) : null}
        </div>
      }
      confirmLabel={busy ? "Deleting…" : "Delete group"}
      busy={busy}
      focusCancel
      onConfirm={submit}
      onCancel={onClose}
    />
  );
}

/** Row actions for the groups list: edit metadata + guarded delete.
 * Hidden for read-only roles (the backend would refuse anyway). */
export function GroupRowActions({
  cohort,
  onRefresh,
}: {
  cohort: EditableGroupFields;
  onRefresh: () => void;
}) {
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const canWrite = useCanWrite();
  if (!canWrite) return null;

  return (
    <>
      <span className="flex flex-wrap items-center justify-end gap-3">
        <button type="button" className={editButtonCls} onClick={() => setEditOpen(true)}>
          Edit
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
        <GroupMetadataDialog
          cohort={cohort}
          onClose={() => setEditOpen(false)}
          onSaved={() => {
            setEditOpen(false);
            onRefresh();
          }}
        />
      ) : null}
      {deleteOpen ? (
        <GroupDeleteDialog
          cohort={cohort}
          onClose={() => setDeleteOpen(false)}
          onDeleted={() => {
            setDeleteOpen(false);
            onRefresh();
          }}
        />
      ) : null}
    </>
  );
}
