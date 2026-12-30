"use client";

/**
 * Support directory — LIVE body. The offline help directory the tablet
 * surfaces for help and referrals: institutional service numbers
 * (CHP, clinic, safeguarding, SND office), global or community-scoped.
 * ADMIN-only add/edit/retire/delete; read-only roles see the directory.
 * Phone is shown in full — these are official service numbers the
 * tablet dials, not participant records.
 */
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Badge, Button, Card, EmptyState } from "@/components/ui";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { DataSourceChip } from "@/components/data/data-source-chip";
import { StatRowSkeleton } from "@/components/data/skeleton";
import { LoadErrorBanner } from "@/components/administration/LoadErrorBanner";
import { useLiveResource } from "@/components/data/use-live-resource";
import { useCanWrite } from "@/lib/auth/session";
import {
  addSupportContact,
  deleteSupportContact,
  getCommunities,
  getSupportContacts,
  patchSupportContact,
  type CommunityOut,
  type SupportContactOut,
} from "@/lib/api";

const inputCls =
  "mt-1.5 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm text-teal-dark transition-colors placeholder:text-muted/70 hover:border-primary/40 focus-visible:border-primary";

const ID_PATTERN = /^[A-Z0-9-]{3,16}$/;

type Draft = {
  contact_id: string;
  role: string;
  scope_type: "global" | "community";
  community_code: string;
  phone: string;
  escalation_phone: string;
  languages: string;
  operating_hours: string;
  display_priority: string;
};

const emptyDraft = (): Draft => ({
  contact_id: "",
  role: "",
  scope_type: "global",
  community_code: "",
  phone: "",
  escalation_phone: "",
  languages: "samburu",
  operating_hours: "",
  display_priority: "100",
});

export function SupportContactsLive() {
  const canWrite = useCanWrite();
  const resource = useLiveResource<SupportContactOut[]>(() =>
    getSupportContacts(),
  );
  const contacts = resource.data;
  const [communities, setCommunities] = useState<CommunityOut[]>([]);

  const [addOpen, setAddOpen] = useState(false);
  const [draft, setDraft] = useState<Draft>(emptyDraft());
  const [addBusy, setAddBusy] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  const [editRow, setEditRow] = useState<SupportContactOut | null>(null);
  const [editRole, setEditRole] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editHours, setEditHours] = useState("");
  const [editBusy, setEditBusy] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  const [deleteRow, setDeleteRow] = useState<SupportContactOut | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    getCommunities()
      .then((rows) => setCommunities(rows.filter((c) => c.active)))
      .catch(() => setCommunities([]));
  }, []);

  const submitAdd = async () => {
    setAddError(null);
    if (!ID_PATTERN.test(draft.contact_id)) {
      setAddError("Contact ID: uppercase letters, digits, hyphens (3–16).");
      return;
    }
    if (!draft.role.trim()) {
      setAddError("Role is required.");
      return;
    }
    if (draft.scope_type === "community" && !draft.community_code) {
      setAddError("Pick the community — a community-scoped contact needs one.");
      return;
    }
    if (!draft.phone.trim()) {
      setAddError("Phone is required.");
      return;
    }
    setAddBusy(true);
    try {
      await addSupportContact({
        contact_id: draft.contact_id.trim(),
        role: draft.role.trim(),
        scope_type: draft.scope_type,
        community_code:
          draft.scope_type === "community" ? draft.community_code : null,
        phone: draft.phone.trim(),
        escalation_phone: draft.escalation_phone.trim() || null,
        languages: draft.languages
          .split(",")
          .map((l) => l.trim())
          .filter(Boolean),
        operating_hours: draft.operating_hours.trim(),
        display_priority: Number(draft.display_priority) || 100,
      });
      toast.success(`${draft.contact_id} added to the help directory.`);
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
    if (!editRole.trim()) {
      setEditError("Role is required.");
      return;
    }
    setEditBusy(true);
    try {
      await patchSupportContact(editRow.contact_id, {
        role: editRole.trim(),
        phone: editPhone.trim(),
        operating_hours: editHours.trim(),
      });
      toast.success(`${editRow.contact_id} updated.`);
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

  const toggleStatus = async (row: SupportContactOut) => {
    const next = row.status === "active" ? "inactive" : "active";
    try {
      await patchSupportContact(row.contact_id, { status: next });
      toast.success(
        next === "inactive"
          ? `${row.contact_id} retired — the tablet stops surfacing it.`
          : `${row.contact_id} reactivated.`,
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
      await deleteSupportContact(deleteRow.contact_id);
      toast.success(`${deleteRow.contact_id} removed from the directory.`);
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
          Official service numbers the tablet shows for help and referrals —
          scoped programme-wide or to one community.
        </p>
        <div className="flex items-center gap-3">
          {resource.phase === "loading" && contacts === null ? (
            <DataSourceChip source="connecting" />
          ) : contacts !== null ? (
            <DataSourceChip source="live" />
          ) : null}
          {canWrite ? (
            <Button
              onClick={() => {
                setDraft(emptyDraft());
                setAddError(null);
                setAddOpen(true);
              }}
            >
              Add contact
            </Button>
          ) : null}
        </div>
      </div>

      {resource.phase === "error" && resource.error !== null ? (
        <LoadErrorBanner
          label="The support directory"
          error={resource.error}
          onRetry={resource.retry}
        />
      ) : contacts === null ? (
        <StatRowSkeleton count={3} />
      ) : contacts.length === 0 ? (
        <Card>
          <EmptyState
            title="No support contacts yet"
            description="Add the programme's help numbers — CHP, clinic, safeguarding and office contacts the tablet will surface to facilitators."
          />
        </Card>
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full text-left">
            <caption className="sr-only">Support contact directory</caption>
            <thead className="table-head">
              <tr>
                <th scope="col" className="px-5 py-2.5 text-xs font-semibold uppercase tracking-wide">Role</th>
                <th scope="col" className="px-5 py-2.5 text-xs font-semibold uppercase tracking-wide">Scope</th>
                <th scope="col" className="px-5 py-2.5 text-xs font-semibold uppercase tracking-wide">Phone</th>
                <th scope="col" className="px-5 py-2.5 text-xs font-semibold uppercase tracking-wide">Hours</th>
                <th scope="col" className="px-5 py-2.5 text-xs font-semibold uppercase tracking-wide">Languages</th>
                <th scope="col" className="px-5 py-2.5 text-xs font-semibold uppercase tracking-wide">Status</th>
                {canWrite ? (
                  <th scope="col" className="px-5 py-2.5 text-right text-xs font-semibold uppercase tracking-wide">Actions</th>
                ) : null}
              </tr>
            </thead>
            <tbody>
              {contacts.map((row) => (
                <tr key={row.contact_id} className="table-row">
                  <td className="px-5 py-3">
                    <p className="text-sm font-medium text-teal-dark">{row.role}</p>
                    <p className="font-mono text-xs text-muted">{row.contact_id}</p>
                  </td>
                  <td className="px-5 py-3 text-sm text-muted">
                    {row.scope_type === "community" ? (
                      <>Community · {row.community_code}</>
                    ) : (
                      <>Programme-wide</>
                    )}
                  </td>
                  <td className="px-5 py-3">
                    <p className="font-mono text-sm text-teal-dark">{row.phone}</p>
                    {row.escalation_phone ? (
                      <p className="font-mono text-xs text-muted">
                        ↑ {row.escalation_phone}
                      </p>
                    ) : null}
                  </td>
                  <td className="px-5 py-3 text-xs text-muted">
                    {row.operating_hours || "—"}
                  </td>
                  <td className="px-5 py-3 text-xs text-muted">
                    {row.languages.join(", ")}
                  </td>
                  <td className="px-5 py-3">
                    <Badge tone={row.status === "active" ? "mint" : "gray"}>
                      {row.status === "active" ? "Active" : "Retired"}
                    </Badge>
                  </td>
                  {canWrite ? (
                    <td className="px-5 py-3">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="secondary"
                          className="h-8 px-2.5 text-xs"
                          onClick={() => {
                            setEditRow(row);
                            setEditRole(row.role);
                            setEditPhone(row.phone);
                            setEditHours(row.operating_hours);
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

      {/* Add contact */}
      <ConfirmDialog
        open={addOpen}
        title="Add support contact"
        description="Stable IDs identify the contact across the tablet help screen and reports."
        confirmLabel="Add contact"
        busy={addBusy}
        onConfirm={() => void submitAdd()}
        onCancel={() => setAddOpen(false)}
      >
        <div className="mt-4 space-y-3">
          <label className="block text-xs font-medium text-muted-foreground">
            Contact ID
            <input
              value={draft.contact_id}
              onChange={(e) =>
                setDraft({ ...draft, contact_id: e.target.value.toUpperCase() })
              }
              placeholder="SUP-001"
              spellCheck={false}
              className={inputCls}
            />
          </label>
          <label className="block text-xs font-medium text-muted-foreground">
            Role (what the tablet shows)
            <input
              value={draft.role}
              onChange={(e) => setDraft({ ...draft, role: e.target.value })}
              placeholder="Community Health Promoter — Maralal"
              className={inputCls}
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs font-medium text-muted-foreground">
              Scope
              <select
                value={draft.scope_type}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    scope_type: e.target.value as "global" | "community",
                  })
                }
                className={inputCls}
              >
                <option value="global">Programme-wide</option>
                <option value="community">One community</option>
              </select>
            </label>
            {draft.scope_type === "community" ? (
              <label className="block text-xs font-medium text-muted-foreground">
                Community
                <select
                  value={draft.community_code}
                  onChange={(e) =>
                    setDraft({ ...draft, community_code: e.target.value })
                  }
                  className={inputCls}
                >
                  <option value="">Select a community…</option>
                  {communities.map((c) => (
                    <option key={c.community_code} value={c.community_code}>
                      {c.community_code} · {c.display_name}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs font-medium text-muted-foreground">
              Phone
              <input
                value={draft.phone}
                onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
                placeholder="+254 700 000 000"
                className={inputCls}
              />
            </label>
            <label className="block text-xs font-medium text-muted-foreground">
              Escalation (optional)
              <input
                value={draft.escalation_phone}
                onChange={(e) =>
                  setDraft({ ...draft, escalation_phone: e.target.value })
                }
                placeholder="+254 700 000 000"
                className={inputCls}
              />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs font-medium text-muted-foreground">
              Languages (comma-separated)
              <input
                value={draft.languages}
                onChange={(e) => setDraft({ ...draft, languages: e.target.value })}
                placeholder="samburu, sw"
                className={inputCls}
              />
            </label>
            <label className="block text-xs font-medium text-muted-foreground">
              Display priority (1 first)
              <input
                value={draft.display_priority}
                onChange={(e) =>
                  setDraft({ ...draft, display_priority: e.target.value })
                }
                inputMode="numeric"
                className={inputCls}
              />
            </label>
          </div>
          <label className="block text-xs font-medium text-muted-foreground">
            Operating hours
            <input
              value={draft.operating_hours}
              onChange={(e) =>
                setDraft({ ...draft, operating_hours: e.target.value })
              }
              placeholder="Mon–Fri 08:00–17:00"
              className={inputCls}
            />
          </label>
          {addError ? (
            <p
              role="alert"
              className="rounded-lg border border-rose/40 bg-rose-soft px-3 py-2 text-xs font-medium text-rose"
            >
              {addError}
            </p>
          ) : null}
        </div>
      </ConfirmDialog>

      {/* Edit */}
      <ConfirmDialog
        open={editRow !== null}
        title={editRow ? `Edit ${editRow.contact_id}` : ""}
        description="Scope is fixed at create — only the operational details change."
        confirmLabel="Save changes"
        busy={editBusy}
        onConfirm={() => void submitEdit()}
        onCancel={() => setEditRow(null)}
      >
        <div className="mt-4 space-y-3">
          <label className="block text-xs font-medium text-muted-foreground">
            Role
            <input
              value={editRole}
              onChange={(e) => setEditRole(e.target.value)}
              className={inputCls}
            />
          </label>
          <label className="block text-xs font-medium text-muted-foreground">
            Phone
            <input
              value={editPhone}
              onChange={(e) => setEditPhone(e.target.value)}
              className={inputCls}
            />
          </label>
          <label className="block text-xs font-medium text-muted-foreground">
            Operating hours
            <input
              value={editHours}
              onChange={(e) => setEditHours(e.target.value)}
              className={inputCls}
            />
          </label>
          {editError ? (
            <p
              role="alert"
              className="rounded-lg border border-rose/40 bg-rose-soft px-3 py-2 text-xs font-medium text-rose"
            >
              {editError}
            </p>
          ) : null}
        </div>
      </ConfirmDialog>

      {/* Delete */}
      <ConfirmDialog
        open={deleteRow !== null}
        title={
          deleteRow ? `Remove ${deleteRow.contact_id} from the directory?` : ""
        }
        description="This cannot be undone. The deletion is recorded in the audit log."
        confirmLabel={deleteRow ? `Delete ${deleteRow.contact_id}` : "Delete"}
        focusCancel
        busy={deleteBusy}
        onConfirm={() => void submitDelete()}
        onCancel={() => setDeleteRow(null)}
      >
        {deleteError ? (
          <p
            role="alert"
            className="mt-3 whitespace-pre-wrap break-words rounded-lg border border-rose/40 bg-rose-soft px-3 py-2 text-xs font-medium text-rose"
          >
            {deleteError}
          </p>
        ) : null}
      </ConfirmDialog>
    </>
  );
}
