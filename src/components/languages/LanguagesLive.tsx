"use client";

/**
 * Language catalogue — LIVE body. The governed list of narration
 * languages (GET /admin/languages) with real per-language asset
 * coverage, plus ADMIN-only catalogue management: add a language,
 * edit label/status/notes, retire, and a guarded delete (the backend
 * names the blocker when assets still reference the language).
 * Read-only roles see the catalogue but no write surfaces.
 */
import { useState } from "react";
import { toast } from "sonner";
import { Badge, Button, Card, EmptyState } from "@/components/ui";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { DataSourceChip } from "@/components/data/data-source-chip";
import { StatRowSkeleton } from "@/components/data/skeleton";
import { LoadErrorBanner } from "@/components/administration/LoadErrorBanner";
import { useLiveResource } from "@/components/data/use-live-resource";
import { useCanWrite } from "@/lib/auth/session";
import {
  addLanguage,
  deleteLanguage,
  getLanguages,
  patchLanguage,
  type LanguageAssetCount,
} from "@/lib/api";
import { languageLabel } from "@/components/content/module-meta";

const inputCls =
  "mt-1.5 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm text-teal-dark transition-colors placeholder:text-muted/70 hover:border-primary/40 focus-visible:border-primary";

const CODE_PATTERN = /^[a-z0-9_-]{2,16}$/;

type Draft = { code: string; label: string; notes: string };

const emptyDraft = (): Draft => ({ code: "", label: "", notes: "" });

export function LanguagesLive() {
  const canWrite = useCanWrite();
  const resource = useLiveResource<LanguageAssetCount[]>(getLanguages);
  const languages = resource.data;

  const [addOpen, setAddOpen] = useState(false);
  const [draft, setDraft] = useState<Draft>(emptyDraft());
  const [addBusy, setAddBusy] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  const [editRow, setEditRow] = useState<LanguageAssetCount | null>(null);
  const [editLabel, setEditLabel] = useState("");
  const [editNotes, setEditNotes] = useState("");
  const [editBusy, setEditBusy] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  const [deleteRow, setDeleteRow] = useState<LanguageAssetCount | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const submitAdd = async () => {
    setAddError(null);
    if (!CODE_PATTERN.test(draft.code)) {
      setAddError("Code: lowercase letters, digits, hyphens or underscores (2–16).");
      return;
    }
    if (!draft.label.trim()) {
      setAddError("Label is required.");
      return;
    }
    setAddBusy(true);
    try {
      const created = await addLanguage({
        code: draft.code.trim(),
        label: draft.label.trim(),
        notes: draft.notes.trim() || undefined,
      });
      toast.success(`Language ${created.label} added to the catalogue.`);
      setAddOpen(false);
      setDraft(emptyDraft());
      resource.retry();
    } catch (cause) {
      const message =
        cause instanceof Error
          ? (cause as { detail?: string | null }).detail ?? cause.message
          : "The request failed.";
      setAddError(message);
    } finally {
      setAddBusy(false);
    }
  };

  const submitEdit = async () => {
    if (!editRow) return;
    setEditError(null);
    if (!editLabel.trim()) {
      setEditError("Label is required.");
      return;
    }
    setEditBusy(true);
    try {
      await patchLanguage(editRow.language, {
        label: editLabel.trim(),
        notes: editNotes.trim(),
      });
      toast.success(`Language ${editRow.language} updated.`);
      setEditRow(null);
      resource.retry();
    } catch (cause) {
      const message =
        cause instanceof Error
          ? (cause as { detail?: string | null }).detail ?? cause.message
          : "The request failed.";
      setEditError(message);
    } finally {
      setEditBusy(false);
    }
  };

  const toggleStatus = async (row: LanguageAssetCount) => {
    const next = row.status === "active" ? "retired" : "active";
    try {
      await patchLanguage(row.language, { status: next });
      toast.success(
        next === "retired"
          ? `Language ${row.language} retired — new assets can no longer target it.`
          : `Language ${row.language} reactivated.`,
      );
      resource.retry();
    } catch (cause) {
      const message =
        cause instanceof Error
          ? (cause as { detail?: string | null }).detail ?? cause.message
          : "The request failed.";
      toast.error(message);
    }
  };

  const submitDelete = async () => {
    if (!deleteRow) return;
    setDeleteBusy(true);
    setDeleteError(null);
    try {
      await deleteLanguage(deleteRow.language);
      toast.success(`Language ${deleteRow.language} removed from the catalogue.`);
      setDeleteRow(null);
      resource.retry();
    } catch (cause) {
      const message =
        cause instanceof Error
          ? (cause as { detail?: string | null }).detail ?? cause.message
          : "The request failed.";
      setDeleteError(message);
    } finally {
      setDeleteBusy(false);
    }
  };

  return (
    <>
      <div className="mb-3 flex items-center justify-between">
        <p className="text-xs text-muted-foreground">
          The catalogue governs which narration languages exist; asset
          counts are live from the registry.
        </p>
        <div className="flex items-center gap-3">
          {resource.phase === "loading" && languages === null ? (
            <DataSourceChip source="connecting" />
          ) : languages !== null ? (
            <DataSourceChip source="live" />
          ) : null}
          {canWrite ? (
            <Button onClick={() => { setDraft(emptyDraft()); setAddError(null); setAddOpen(true); }}>
              Add language
            </Button>
          ) : null}
        </div>
      </div>

      {resource.phase === "error" && resource.error !== null ? (
        <LoadErrorBanner
          label="The language catalogue"
          error={resource.error}
          onRetry={resource.retry}
        />
      ) : languages === null ? (
        <StatRowSkeleton count={3} />
      ) : languages.length === 0 ? (
        <Card>
          <EmptyState
            title="No languages in the catalogue"
            description="Add the programme's narration languages here — coverage counts appear as soon as assets are registered against them."
          />
        </Card>
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full text-left">
            <caption className="sr-only">Narration language catalogue</caption>
            <thead className="table-head">
              <tr>
                <th scope="col" className="px-5 py-2.5 text-xs font-semibold uppercase tracking-wide">Language</th>
                <th scope="col" className="px-5 py-2.5 text-xs font-semibold uppercase tracking-wide">Status</th>
                <th scope="col" className="px-5 py-2.5 text-xs font-semibold uppercase tracking-wide">Registered assets</th>
                <th scope="col" className="px-5 py-2.5 text-xs font-semibold uppercase tracking-wide">Notes</th>
                <th scope="col" className="px-5 py-2.5 text-xs font-semibold uppercase tracking-wide">Updated</th>
                {canWrite ? (
                  <th scope="col" className="px-5 py-2.5 text-right text-xs font-semibold uppercase tracking-wide">Actions</th>
                ) : null}
              </tr>
            </thead>
            <tbody>
              {languages.map((row) => (
                <tr key={row.language} className="table-row">
                  <td className="px-5 py-3">
                    <p className="text-sm font-medium text-teal-dark">
                      {languageLabel(row.language) !== row.language
                        ? languageLabel(row.language)
                        : row.label}
                    </p>
                    <p className="font-mono text-xs text-muted">{row.language}</p>
                  </td>
                  <td className="px-5 py-3">
                    <Badge tone={row.status === "active" ? "mint" : "gray"}>
                      {row.status === "active" ? "Active" : "Retired"}
                    </Badge>
                  </td>
                  <td className="px-5 py-3 text-sm tabular-nums text-muted">
                    {row.asset_count} {row.asset_count === 1 ? "asset" : "assets"}
                  </td>
                  <td className="max-w-[22rem] px-5 py-3 text-xs leading-relaxed text-muted">
                    {row.notes || "—"}
                  </td>
                  <td className="px-5 py-3 text-xs text-muted">
                    {row.updated_at_utc
                      ? new Date(row.updated_at_utc).toLocaleDateString("en-GB", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })
                      : "—"}
                  </td>
                  {canWrite ? (
                    <td className="px-5 py-3">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="secondary"
                          className="h-8 px-2.5 text-xs"
                          onClick={() => {
                            setEditRow(row);
                            setEditLabel(
                              languageLabel(row.language) !== row.language
                                ? languageLabel(row.language)
                                : row.label,
                            );
                            setEditNotes(row.notes);
                            setEditError(null);
                          }}
                        >
                          Edit
                        </Button>
                        <Button
                          variant="secondary"
                          className="h-8 px-2.5 text-xs"
                          onClick={() => void toggleStatus(row)}
                        >
                          {row.status === "active" ? "Retire" : "Reactivate"}
                        </Button>
                        <Button
                          variant="secondary"
                          className="h-8 px-2.5 text-xs text-rose"
                          onClick={() => {
                            setDeleteRow(row);
                            setDeleteError(null);
                          }}
                        >
                          Delete
                        </Button>
                      </div>
                    </td>
                  ) : null}
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {/* Add language */}
      <ConfirmDialog
        open={addOpen}
        title="Add language"
        description="Catalogue codes are stable — assets and reports reference them."
        confirmLabel="Add language"
        busy={addBusy}
        onConfirm={() => void submitAdd()}
        onCancel={() => setAddOpen(false)}
      >
        <div className="mt-4 space-y-3">
          <label className="block text-xs font-medium text-muted-foreground">
            Code
            <input
              value={draft.code}
              onChange={(e) => setDraft({ ...draft, code: e.target.value.toLowerCase() })}
              placeholder="samburu"
              spellCheck={false}
              className={inputCls}
            />
          </label>
          <label className="block text-xs font-medium text-muted-foreground">
            Label
            <input
              value={draft.label}
              onChange={(e) => setDraft({ ...draft, label: e.target.value })}
              placeholder="Samburu"
              className={inputCls}
            />
          </label>
          <label className="block text-xs font-medium text-muted-foreground">
            Notes (optional)
            <textarea
              value={draft.notes}
              onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
              rows={2}
              placeholder="Where and how this language is used…"
              className={inputCls}
            />
          </label>
          {addError ? (
            <p role="alert" className="rounded-lg border border-rose/40 bg-rose-soft px-3 py-2 text-xs font-medium text-rose">
              {addError}
            </p>
          ) : null}
        </div>
      </ConfirmDialog>

      {/* Edit label/notes */}
      <ConfirmDialog
        open={editRow !== null}
        title={editRow ? `Edit ${editRow.language}` : ""}
        description="The code is permanent — only the label and notes change."
        confirmLabel="Save changes"
        busy={editBusy}
        onConfirm={() => void submitEdit()}
        onCancel={() => setEditRow(null)}
      >
        <div className="mt-4 space-y-3">
          <label className="block text-xs font-medium text-muted-foreground">
            Label
            <input
              value={editLabel}
              onChange={(e) => setEditLabel(e.target.value)}
              className={inputCls}
            />
          </label>
          <label className="block text-xs font-medium text-muted-foreground">
            Notes
            <textarea
              value={editNotes}
              onChange={(e) => setEditNotes(e.target.value)}
              rows={2}
              className={inputCls}
            />
          </label>
          {editError ? (
            <p role="alert" className="rounded-lg border border-rose/40 bg-rose-soft px-3 py-2 text-xs font-medium text-rose">
              {editError}
            </p>
          ) : null}
        </div>
      </ConfirmDialog>

      {/* Delete (guarded) */}
      <ConfirmDialog
        open={deleteRow !== null}
        title={deleteRow ? `Remove ${deleteRow.language} from the catalogue?` : ""}
        description="This cannot be undone. The deletion is recorded in the audit log."
        confirmLabel={deleteRow ? `Delete ${deleteRow.language}` : "Delete"}
        focusCancel
        busy={deleteBusy}
        onConfirm={() => void submitDelete()}
        onCancel={() => setDeleteRow(null)}
      >
        {deleteError ? (
          <p role="alert" className="mt-3 whitespace-pre-wrap break-words rounded-lg border border-rose/40 bg-rose-soft px-3 py-2 text-xs font-medium text-rose">
            {deleteError}
          </p>
        ) : null}
      </ConfirmDialog>
    </>
  );
}
