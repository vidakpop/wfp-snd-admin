"use client";

/**
 * Help directory table with scope/status filters, publish-to-sync state and
 * the add/edit contact form (design: "Support contacts and escalation").
 * All state is demo-local: contact edits mark unpublished changes, and
 * Publish queues them for the next approved roster/config sync — mirroring
 * the tablet contract where numbers are cached offline, never pushed live.
 */
import { useState } from "react";
import type { BadgeTone } from "@/components/ui";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  FilterBar,
  FilterSelect,
} from "@/components/ui";
import { ContactForm } from "@/components/support/ContactForm";
import {
  formatDateEAT,
  nextContactId,
  scopeLabel,
  type SupportContact,
  type SupportScopeType,
} from "@/lib/demo/support";

const SCOPE_FILTERS: string[] = ["All scopes", "Programme-wide", "Community", "Group"];
const STATUS_FILTERS: string[] = ["All", "Active", "Inactive"];

const scopeTone: Record<SupportScopeType, BadgeTone> = {
  community: "mint",
  group: "sky",
  global: "teal",
};
const scopeTypeLabel: Record<SupportScopeType, string> = {
  community: "Community",
  group: "Group",
  global: "Global",
};

export function SupportDirectory({
  initialContacts,
}: {
  initialContacts: readonly SupportContact[];
}) {
  const [contacts, setContacts] = useState<SupportContact[]>(() => [
    ...initialContacts,
  ]);
  const [editing, setEditing] = useState<SupportContact | null>(null);
  const [formResetKey, setFormResetKey] = useState(0);
  const [pendingCount, setPendingCount] = useState(0);
  const [publishNote, setPublishNote] = useState<string | null>(null);
  const [scopeFilter, setScopeFilter] = useState(SCOPE_FILTERS[0]);
  const [statusFilter, setStatusFilter] = useState(STATUS_FILTERS[0]);
  const [search, setSearch] = useState("");

  const activeCount = contacts.filter((c) => c.status === "active").length;

  const visible = contacts
    .filter((c) => {
      if (scopeFilter === "Programme-wide") return c.scope_type === "global";
      if (scopeFilter === "Community") return c.scope_type === "community";
      if (scopeFilter === "Group") return c.scope_type === "group";
      return true;
    })
    .filter((c) =>
      statusFilter === "All"
        ? true
        : statusFilter === "Active"
          ? c.status === "active"
          : c.status === "inactive",
    )
    .filter((c) => {
      const q = search.trim().toLowerCase();
      if (q === "") return true;
      return (
        c.role.toLowerCase().includes(q) ||
        c.contact_id.toLowerCase().includes(q) ||
        scopeLabel(c).toLowerCase().includes(q)
      );
    })
    .sort(
      (a, b) =>
        a.display_priority - b.display_priority ||
        a.contact_id.localeCompare(b.contact_id),
    );

  const scrollToForm = () => {
    document
      .getElementById("contact-form")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const startAdd = () => {
    setEditing(null);
    setFormResetKey((k) => k + 1);
    scrollToForm();
  };

  const startEdit = (contact: SupportContact) => {
    setEditing(contact);
    scrollToForm();
  };

  const cancelEdit = () => {
    setEditing(null);
    setFormResetKey((k) => k + 1);
  };

  const handleSave = (contact: SupportContact) => {
    setContacts((prev) => {
      const index = prev.findIndex((c) => c.contact_id === contact.contact_id);
      if (index === -1) return [...prev, contact];
      const next = prev.slice();
      next[index] = contact;
      return next;
    });
    setPendingCount((n) => n + 1);
    setPublishNote(null);
    setEditing(null);
    setFormResetKey((k) => k + 1);
  };

  const handlePublish = () => {
    if (pendingCount === 0) return;
    setPublishNote(
      `${pendingCount} contact change${pendingCount === 1 ? "" : "s"} queued — tablets cache the updated directory with the next approved roster/config sync.`,
    );
    setPendingCount(0);
  };

  const syncStrip =
    pendingCount > 0
      ? {
          className: "border-b border-border/70 bg-amber-soft px-5 py-2.5 text-xs text-amber",
          text: `${pendingCount} unpublished contact change${pendingCount === 1 ? "" : "s"} — publish to queue for the next approved roster/config sync.`,
        }
      : publishNote
        ? {
            className:
              "border-b border-border/70 bg-mint-soft px-5 py-2.5 text-xs text-teal-dark",
            text: publishNote,
          }
        : null;

  return (
    <div className="space-y-6">
      <Card className="overflow-hidden">
        <CardHeader
          title="Help directory"
          description={`${activeCount} active / ${contacts.length} contacts · sorted by tablet display priority`}
          actions={
            <>
              {pendingCount > 0 ? (
                <Badge tone="amber">{pendingCount} unpublished</Badge>
              ) : null}
              <Button
                variant="secondary"
                onClick={handlePublish}
                disabled={pendingCount === 0}
              >
                Publish
              </Button>
              <Button variant="primary" onClick={startAdd}>
                Add contact
              </Button>
            </>
          }
        />
        {syncStrip ? <p className={syncStrip.className}>{syncStrip.text}</p> : null}
        <div className="px-5 pt-4">
          <FilterBar>
            <FilterSelect
              label="Scope"
              options={SCOPE_FILTERS}
              value={scopeFilter}
              onChange={setScopeFilter}
            />
            <FilterSelect
              label="Status"
              options={STATUS_FILTERS}
              value={statusFilter}
              onChange={setStatusFilter}
            />
            <label className="flex items-center gap-2 text-xs font-medium text-muted">
              Search
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Role or scope…"
                className="rounded-lg border border-border bg-white px-2.5 py-1.5 text-sm text-teal-dark transition-colors placeholder:text-muted/70 hover:border-primary/40 focus-visible:border-primary"
              />
            </label>
          </FilterBar>
        </div>
        <div className="max-w-full overflow-x-auto">
          <table className="min-w-full border-collapse">
            <thead className="table-head">
              <tr>
                <th scope="col" className="px-4 py-3 text-left">Role</th>
                <th scope="col" className="px-4 py-3 text-left">Scope</th>
                <th scope="col" className="px-4 py-3 text-left">Phone</th>
                <th scope="col" className="px-4 py-3 text-left">Language</th>
                <th scope="col" className="px-4 py-3 text-left">Hours</th>
                <th scope="col" className="px-4 py-3 text-left">Active dates</th>
                <th scope="col" className="px-4 py-3 text-left">Priority</th>
                <th scope="col" className="px-4 py-3 text-left">Status</th>
                <th scope="col" className="px-4 py-3">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {visible.length === 0 ? (
                <tr className="table-row">
                  <td colSpan={9} className="p-0">
                    <EmptyState
                      title="No contacts match the filters"
                      description="Adjust scope, status or search to see the help directory."
                    />
                  </td>
                </tr>
              ) : (
                visible.map((contact) => (
                  <tr key={contact.contact_id} className="table-row">
                    <td className="table-cell">
                      <span className="font-medium">{contact.role}</span>
                      <span className="block font-mono text-xs text-muted">
                        {contact.contact_id}
                      </span>
                    </td>
                    <td className="table-cell">
                      <Badge tone={scopeTone[contact.scope_type]}>
                        {scopeTypeLabel[contact.scope_type]}
                      </Badge>
                      <span className="mt-1 block text-xs text-muted">
                        {scopeLabel(contact)}
                      </span>
                    </td>
                    <td className="table-cell">
                      <span className="font-mono text-xs">
                        {contact.phone_masked}
                      </span>
                      <span className="block text-xs text-muted">
                        Esc: {contact.escalation_phone_masked ?? "—"}
                      </span>
                    </td>
                    <td className="table-cell text-xs">
                      {contact.languages.join(", ")}
                    </td>
                    <td className="table-cell whitespace-nowrap text-xs">
                      {contact.operating_hours}
                    </td>
                    <td className="table-cell whitespace-nowrap text-xs">
                      {formatDateEAT(contact.active_from)} →{" "}
                      {contact.active_to ? formatDateEAT(contact.active_to) : "ongoing"}
                    </td>
                    <td className="table-cell text-sm font-medium">
                      {contact.display_priority}
                    </td>
                    <td className="table-cell">
                      {contact.status === "active" ? (
                        <Badge tone="mint">Active</Badge>
                      ) : (
                        <Badge tone="gray">Inactive</Badge>
                      )}
                    </td>
                    <td className="table-cell">
                      <Button
                        variant="ghost"
                        onClick={() => startEdit(contact)}
                        aria-label={`Edit ${contact.role} (${contact.contact_id})`}
                      >
                        Edit
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <div id="contact-form">
        <ContactForm
          key={`${formResetKey}-${editing?.contact_id ?? "new"}`}
          editing={editing}
          nextContactId={nextContactId(contacts)}
          onSave={handleSave}
          onCancelEdit={cancelEdit}
        />
      </div>
    </div>
  );
}
