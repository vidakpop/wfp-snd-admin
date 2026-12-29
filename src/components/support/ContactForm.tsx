"use client";

/**
 * Add/edit support contact form (design: "New support contact" panel).
 * Client-side only: the parent SupportDirectory owns the contact list and
 * the publish/sync state; this form validates a draft and hands back a
 * complete SupportContact. Phones always normalise to the masked form.
 */
import { useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { Button, Card, CardHeader } from "@/components/ui";
import {
  SUPPORT_COMMUNITIES,
  SUPPORT_GROUPS,
  SUPPORT_LANGUAGES,
  maskPhoneInput,
  type SupportContact,
  type SupportContactStatus,
  type SupportScopeType,
} from "@/lib/demo/support";

interface ContactDraft {
  role: string;
  scope_type: SupportScopeType;
  community_id: string;
  group_id: string;
  phone: string;
  escalation_phone: string;
  operating_hours: string;
  languages: string[];
  active_from: string;
  active_to: string;
  display_priority: string;
  status: SupportContactStatus;
}

type DraftErrors = Partial<Record<keyof ContactDraft, string>>;

const SCOPE_OPTIONS: readonly { value: SupportScopeType; label: string }[] = [
  { value: "community", label: "Community" },
  { value: "group", label: "Group" },
  { value: "global", label: "Programme-wide" },
];

const EMPTY_DRAFT: ContactDraft = {
  role: "",
  scope_type: "community",
  community_id: "",
  group_id: "",
  phone: "",
  escalation_phone: "",
  operating_hours: "",
  languages: [],
  active_from: "",
  active_to: "",
  display_priority: "5",
  status: "active",
};

function draftFromContact(contact: SupportContact): ContactDraft {
  return {
    role: contact.role,
    scope_type: contact.scope_type,
    community_id: contact.community_id ?? "",
    group_id: contact.group_id ?? "",
    phone: contact.phone_masked,
    escalation_phone: contact.escalation_phone_masked ?? "",
    operating_hours: contact.operating_hours,
    languages: [...contact.languages],
    active_from: contact.active_from,
    active_to: contact.active_to ?? "",
    display_priority: String(contact.display_priority),
    status: contact.status,
  };
}

function inputCls(invalid: boolean): string {
  return `w-full rounded-lg border bg-white px-3 py-2 text-sm text-teal-dark ${
    invalid ? "border-rose" : "border-border"
  }`;
}

function Field({
  label,
  htmlFor,
  hint,
  error,
  children,
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div>
      {htmlFor ? (
        <label htmlFor={htmlFor} className="block text-xs font-medium text-muted">
          {label}
        </label>
      ) : (
        <p className="text-xs font-medium text-muted">{label}</p>
      )}
      <div className="mt-1.5">{children}</div>
      {hint ? (
        <p className="mt-1 text-[11px] leading-4 text-muted">{hint}</p>
      ) : null}
      {error ? (
        <p role="alert" className="mt-1 text-xs text-rose">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function ContactForm({
  editing,
  nextContactId,
  onSave,
  onCancelEdit,
}: {
  editing: SupportContact | null;
  nextContactId: string;
  onSave: (contact: SupportContact) => void;
  onCancelEdit: () => void;
}) {
  const [draft, setDraft] = useState<ContactDraft>(() =>
    editing ? draftFromContact(editing) : EMPTY_DRAFT,
  );
  const [errors, setErrors] = useState<DraftErrors>({});

  const set = <K extends keyof ContactDraft>(key: K, value: ContactDraft[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));

  const toggleLanguage = (lang: string) =>
    setDraft((d) => ({
      ...d,
      languages: d.languages.includes(lang)
        ? d.languages.filter((l) => l !== lang)
        : [...d.languages, lang],
    }));

  const validate = (): DraftErrors => {
    const errs: DraftErrors = {};
    if (draft.role.trim() === "") errs.role = "Role / display name is required.";
    if (maskPhoneInput(draft.phone) === null)
      errs.phone = "Enter a +254 7… number — the portal stores masked values only.";
    if (draft.operating_hours.trim() === "")
      errs.operating_hours = "Operating hours are required.";
    if (draft.languages.length === 0)
      errs.languages = "Select at least one language.";
    if (draft.active_from === "")
      errs.active_from = "Active-from date is required.";
    if (
      draft.active_to !== "" &&
      draft.active_from !== "" &&
      draft.active_to < draft.active_from
    )
      errs.active_to = "End date must be on or after the start date.";
    const priority = Number(draft.display_priority);
    if (!Number.isInteger(priority) || priority < 1 || priority > 10)
      errs.display_priority = "Priority is 1 (listed first) to 10.";
    if (draft.scope_type === "community" && draft.community_id === "")
      errs.community_id = "Select the community this number serves.";
    if (draft.scope_type === "group" && draft.group_id === "")
      errs.group_id = "Select the group this number serves.";
    return errs;
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    // validate() guarantees the primary phone is non-null.
    const phone = maskPhoneInput(draft.phone) ?? "+254 7XX XXX XXX";
    const escalation = maskPhoneInput(draft.escalation_phone);
    const group = SUPPORT_GROUPS.find((g) => g.group_id === draft.group_id);
    const contact: SupportContact = {
      contact_id: editing?.contact_id ?? nextContactId,
      role: draft.role.trim(),
      scope_type: draft.scope_type,
      community_id:
        draft.scope_type === "global"
          ? null
          : draft.scope_type === "group"
            ? (group?.community_id ?? null)
            : draft.community_id || null,
      group_id: draft.scope_type === "group" ? draft.group_id : null,
      phone_masked: phone,
      msisdn_hash:
        editing?.msisdn_hash ??
        `sha256:${(editing?.contact_id ?? nextContactId).toLowerCase()}`,
      languages: [...draft.languages],
      operating_hours: draft.operating_hours.trim(),
      active_from: draft.active_from,
      active_to: draft.active_to || null,
      escalation_phone_masked: escalation,
      display_priority: Number(draft.display_priority),
      status: draft.status,
    };
    onSave(contact);
  };

  return (
    <Card>
      <CardHeader
        title={
          editing ? `Edit contact — ${editing.contact_id}` : "New support contact"
        }
        description="Saved contacts are cached on tablet help screens with the next approved roster/config sync. Numbers are stored masked."
        actions={
          editing ? (
            <Button variant="ghost" onClick={onCancelEdit}>
              Cancel edit
            </Button>
          ) : undefined
        }
      />
      <form
        onSubmit={handleSubmit}
        noValidate
        className="grid gap-4 px-5 py-5 md:grid-cols-2 lg:grid-cols-3"
      >
        <Field label="Role / display name" htmlFor="contact-role" error={errors.role}>
          <input
            id="contact-role"
            type="text"
            value={draft.role}
            onChange={(e) => set("role", e.target.value)}
            placeholder="Field support"
            aria-invalid={errors.role !== undefined}
            className={inputCls(errors.role !== undefined)}
          />
        </Field>

        <Field label="Contact scope" htmlFor="contact-scope" error={errors.scope_type}>
          <select
            id="contact-scope"
            value={draft.scope_type}
            onChange={(e) => set("scope_type", e.target.value as SupportScopeType)}
            className={inputCls(false)}
          >
            {SCOPE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </Field>

        {draft.scope_type === "community" ? (
          <Field label="Community" htmlFor="contact-community" error={errors.community_id}>
            <select
              id="contact-community"
              value={draft.community_id}
              onChange={(e) => set("community_id", e.target.value)}
              aria-invalid={errors.community_id !== undefined}
              className={inputCls(errors.community_id !== undefined)}
            >
              <option value="">Select community…</option>
              {SUPPORT_COMMUNITIES.map((c) => (
                <option key={c.community_id} value={c.community_id}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>
        ) : null}

        {draft.scope_type === "group" ? (
          <Field label="Group" htmlFor="contact-group" error={errors.group_id}>
            <select
              id="contact-group"
              value={draft.group_id}
              onChange={(e) => set("group_id", e.target.value)}
              aria-invalid={errors.group_id !== undefined}
              className={inputCls(errors.group_id !== undefined)}
            >
              <option value="">Select group…</option>
              {SUPPORT_GROUPS.map((g) => (
                <option key={g.group_id} value={g.group_id}>
                  {g.group_id}
                </option>
              ))}
            </select>
          </Field>
        ) : null}

        <Field
          label="Phone"
          htmlFor="contact-phone"
          error={errors.phone}
          hint="Stored masked — full numbers are never displayed or exported."
        >
          <input
            id="contact-phone"
            type="tel"
            value={draft.phone}
            onChange={(e) => set("phone", e.target.value)}
            placeholder="+254 7XX XXX XXX"
            aria-invalid={errors.phone !== undefined}
            className={inputCls(errors.phone !== undefined)}
          />
        </Field>

        <Field
          label="Escalation number (optional)"
          htmlFor="contact-escalation"
          error={errors.escalation_phone}
          hint="Shown when the primary contact is unavailable."
        >
          <input
            id="contact-escalation"
            type="tel"
            value={draft.escalation_phone}
            onChange={(e) => set("escalation_phone", e.target.value)}
            placeholder="+254 7XX XXX XXX"
            aria-invalid={errors.escalation_phone !== undefined}
            className={inputCls(errors.escalation_phone !== undefined)}
          />
        </Field>

        <Field
          label="Operating hours"
          htmlFor="contact-hours"
          error={errors.operating_hours}
        >
          <input
            id="contact-hours"
            type="text"
            value={draft.operating_hours}
            onChange={(e) => set("operating_hours", e.target.value)}
            placeholder="Mon–Sat 08:00–17:00"
            aria-invalid={errors.operating_hours !== undefined}
            className={inputCls(errors.operating_hours !== undefined)}
          />
        </Field>

        <Field label="Languages" error={errors.languages} hint="Languages this contact answers in.">
          <div className="flex flex-wrap gap-2 pt-0.5">
            {SUPPORT_LANGUAGES.map((lang) => (
              <label key={lang} className="cursor-pointer">
                <input
                  type="checkbox"
                  className="peer sr-only"
                  checked={draft.languages.includes(lang)}
                  onChange={() => toggleLanguage(lang)}
                />
                <span className="inline-flex items-center rounded-full border border-border bg-white px-2.5 py-1 text-xs text-teal-dark peer-checked:border-teal peer-checked:bg-mint peer-checked:text-teal peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-teal">
                  {lang}
                </span>
              </label>
            ))}
          </div>
        </Field>

        <Field
          label="Active from"
          htmlFor="contact-active-from"
          error={errors.active_from}
        >
          <input
            id="contact-active-from"
            type="date"
            value={draft.active_from}
            onChange={(e) => set("active_from", e.target.value)}
            aria-invalid={errors.active_from !== undefined}
            className={inputCls(errors.active_from !== undefined)}
          />
        </Field>

        <Field
          label="Active until (optional)"
          htmlFor="contact-active-to"
          error={errors.active_to}
          hint="Leave empty for an ongoing contact."
        >
          <input
            id="contact-active-to"
            type="date"
            value={draft.active_to}
            onChange={(e) => set("active_to", e.target.value)}
            aria-invalid={errors.active_to !== undefined}
            className={inputCls(errors.active_to !== undefined)}
          />
        </Field>

        <Field
          label="Display priority"
          htmlFor="contact-priority"
          error={errors.display_priority}
          hint="1 = listed first on the tablet help screen."
        >
          <input
            id="contact-priority"
            type="number"
            min={1}
            max={10}
            value={draft.display_priority}
            onChange={(e) => set("display_priority", e.target.value)}
            aria-invalid={errors.display_priority !== undefined}
            className={inputCls(errors.display_priority !== undefined)}
          />
        </Field>

        <Field label="Status" htmlFor="contact-status">
          <select
            id="contact-status"
            value={draft.status}
            onChange={(e) => set("status", e.target.value as SupportContactStatus)}
            className={inputCls(false)}
          >
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </Field>

        <div className="flex flex-wrap items-center gap-3 md:col-span-2 lg:col-span-3">
          <Button type="submit">Save contact</Button>
          <p className="text-xs text-muted">
            Internal staff only · contact numbers are masked (+254 7XX XXX XXX).
          </p>
        </div>
      </form>
    </Card>
  );
}
