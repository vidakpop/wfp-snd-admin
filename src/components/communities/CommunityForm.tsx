"use client";

/**
 * Structured community form (walkthrough "New community & cohort").
 * Controlled lists for county/subcounty, language, audience and facilitator;
 * stable code validated for format and uniqueness; optional initial cohort
 * stays a draft until its required fields and assignments are valid.
 * No GPS fields by design (§03: avoid unnecessary exact household GPS).
 */
import Link from "next/link";
import { useState } from "react";
import { OTHER_WARD, wardsForSubcounty } from "@/lib/geo";
import { suggestCommunityCode } from "@/lib/codegen";
import { Badge, Card, CardHeader } from "@/components/ui";
import {
  SelectField,
  TextAreaField,
  TextField,
} from "@/components/communities/FormFields";
import {
  AUDIENCE_LABEL,
  COUNTY,
  TARGET_MODULES,
  formatDate,
  languageName,
  type Audience,
  type DeliveryMode,
  type DemoCommunity,
  type DemoFacilitator,
  type DemoLanguage,
  type DemoSupportContact,
} from "@/lib/demo/communities";

const CODE_PATTERN = /^[A-Z0-9-]{3,16}$/;

type Errors = Record<string, string>;

export function CommunityForm({
  mode,
  community,
  existingCommunityIds,
  existingGroupIds,
  languages,
  subcounties,
  supportContacts,
  facilitators,
}: {
  mode: "create" | "edit";
  community?: DemoCommunity;
  existingCommunityIds: string[];
  existingGroupIds: string[];
  languages: DemoLanguage[];
  subcounties: string[];
  supportContacts: DemoSupportContact[];
  facilitators: DemoFacilitator[];
}) {
  const [code, setCode] = useState(community?.community_id ?? "");
  const [codeTouched, setCodeTouched] = useState(mode === "edit");
  const [displayName, setDisplayName] = useState(community?.display_name ?? "");
  const [subcounty, setSubcounty] = useState(community?.subcounty ?? "");
  const [ward, setWard] = useState(community?.ward ?? "");
  /** A ward outside the approved list (new settlement, town centre) — typed
   *  instead of picked, so the hierarchy stays clean but nothing is blocked. */
  const [wardCustom, setWardCustom] = useState(
    mode === "edit" &&
      !!community?.ward &&
      !wardsForSubcounty(community?.subcounty ?? "").includes(community.ward),
  );
  const [language, setLanguage] = useState(community?.default_language ?? "");
  const [supportContact, setSupportContact] = useState(
    community?.support_contact_id ?? "",
  );
  const [notes, setNotes] = useState(community?.notes ?? "");

  // Initial cohort (create mode only).
  const [groupCode, setGroupCode] = useState("");
  const [audience, setAudience] = useState<"" | Audience>("");
  const [delivery, setDelivery] = useState<"" | DeliveryMode>("");
  const [cohortName, setCohortName] = useState("");
  const [startDate, setStartDate] = useState("");
  const [targetModule, setTargetModule] = useState("");
  const [facilitatorId, setFacilitatorId] = useState("");
  const [schedule, setSchedule] = useState("");

  const [errors, setErrors] = useState<Errors>({});
  const [saved, setSaved] = useState<"idle" | "saved" | "drafted">("idle");

  const chooseAudience = (value: "" | Audience) => {
    setAudience(value);
    // Suggested pathway per audience (§01 delivery pathway); still editable.
    if (value === "MIL" || value === "HUSBAND") setDelivery("facilitator-guided");
    if (value === "PBW") setDelivery("self-guided");
    setTargetModule("");
  };

  const validateCohort = (next: Errors) => {
    if (audience === "") return; // cohort section left empty — allowed
    if (!CODE_PATTERN.test(groupCode)) {
      next.groupCode = "Group code is required (uppercase letters, digits, hyphens).";
    } else if (
      existingGroupIds.some(
        (id) => id.toUpperCase() === groupCode.toUpperCase(),
      )
    ) {
      next.groupCode = "This group code already exists — codes must be unique.";
    }
    if (!cohortName) next.cohortName = "Cohort name is required.";
    if (!startDate) next.startDate = "Start date is required.";
    if (!targetModule) next.targetModule = "Select the target module for this audience.";
    if (!facilitatorId) {
      next.facilitatorId = "Assign a facilitator before activating the cohort.";
    }
  };

  const validateCommunity = (next: Errors) => {
    if (!CODE_PATTERN.test(code)) {
      next.code = "Community code is required (uppercase letters, digits, hyphens; 3–16 characters).";
    } else if (
      existingCommunityIds.some((id) => id.toUpperCase() === code.toUpperCase())
    ) {
      next.code = "This community code already exists — codes must be unique.";
    }
    if (!displayName.trim()) next.displayName = "Display name is required.";
    if (!subcounty) next.subcounty = "Select the subcounty (approved hierarchy).";
    if (!ward.trim()) next.ward = "Ward is required (approved hierarchy).";
    if (!language) next.language = "Select the default language.";
  };

  const onSave = () => {
    const next: Errors = {};
    validateCommunity(next);
    if (mode === "create") validateCohort(next);
    setErrors(next);
    if (Object.keys(next).length === 0) setSaved("saved");
  };

  const onSaveDraft = () => {
    const next: Errors = {};
    if (!CODE_PATTERN.test(code)) {
      next.code = "A unique community code is required, even for a draft.";
    } else if (
      existingCommunityIds.some((id) => id.toUpperCase() === code.toUpperCase())
    ) {
      next.code = "This community code already exists — codes must be unique.";
    }
    if (mode === "create" && !displayName.trim()) {
      next.displayName = "Display name is required, even for a draft.";
    }
    setErrors(next);
    if (Object.keys(next).length === 0) setSaved("drafted");
  };

  if (saved !== "idle") {
    return (
      <Card>
        <CardHeader
          title={saved === "saved" ? "Community saved" : "Draft saved"}
          description="Structured register entries keep stable IDs — renaming later never rewrites event ownership."
        />
        <div className="px-5 py-4">
          <dl className="grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <dt className="text-[11px] font-semibold uppercase tracking-wide text-muted">Community</dt>
              <dd className="mt-0.5 text-sm">
                <span className="font-mono">{code}</span> · {displayName}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-semibold uppercase tracking-wide text-muted">Hierarchy</dt>
              <dd className="mt-0.5 text-sm">
                {COUNTY} · {subcounty || "—"} · {ward || "—"}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-semibold uppercase tracking-wide text-muted">Default language</dt>
              <dd className="mt-0.5 text-sm">
                {language ? `${languageName(language)} (${language})` : "—"}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-semibold uppercase tracking-wide text-muted">Support contact</dt>
              <dd className="mt-0.5 text-sm">
                {supportContact || "— to be designated"}
              </dd>
            </div>
            {mode === "create" && audience !== "" ? (
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-muted">Initial cohort</dt>
                <dd className="mt-0.5 text-sm">
                  <span className="font-mono">{groupCode}</span> ·{" "}
                  {AUDIENCE_LABEL[audience]} ·{" "}
                  {saved === "saved" ? "active" : "draft — not active until assignments are valid"}
                </dd>
              </div>
            ) : null}
            <div>
              <dt className="text-[11px] font-semibold uppercase tracking-wide text-muted">Status</dt>
              <dd className="mt-0.5">
                {saved === "saved" ? (
                  <Badge tone="mint">{mode === "create" ? "Registered" : "Updated"}</Badge>
                ) : (
                  <Badge tone="amber">Draft</Badge>
                )}
              </dd>
            </div>
          </dl>
          <p className="mt-4 rounded-lg border border-border bg-offwhite px-4 py-2.5 text-xs text-muted">
            Demo mode — this build renders deterministic fixtures; the FastAPI
            backend persists submissions once connected. Nothing was written
            by this preview.
          </p>
          <div className="mt-4 flex gap-3">
            <Link
              href="/communities"
              className="inline-flex items-center gap-2 rounded-lg bg-teal px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-teal-deep"
            >
              Back to communities
            </Link>
            {mode === "edit" && community ? (
              <Link
                href={`/communities/${community.community_id}`}
                className="inline-flex items-center gap-2 rounded-lg border border-border bg-white px-4 py-2 text-sm font-medium text-teal transition-colors hover:border-teal hover:bg-mint-soft"
              >
                View community
              </Link>
            ) : null}
          </div>
        </div>
      </Card>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSave();
      }}
      noValidate
      className="space-y-4"
    >
      <Card>
        <CardHeader
          title="Community"
          description="Use the approved location, language and support lists — structured entries, not free text."
        />
        <div className="grid grid-cols-1 gap-x-6 gap-y-4 px-5 py-4 md:grid-cols-2">
          <TextField
            id="community-code"
            label="Community code"
            required
            mono
            value={code}
            onChange={(v) => {
              setCodeTouched(true);
              setCode(v.toUpperCase());
            }}
            placeholder="COM-XXXX"
            hint="Auto-suggested from the name. Edit only if the standard does not fit."
            error={errors.code}
            readOnly={mode === "edit"}
          />
          <TextField
            id="community-name"
            label="Display name"
            required
            value={displayName}
            onChange={(v) => {
              setDisplayName(v);
              if (!codeTouched) setCode(suggestCommunityCode(v));
            }}
            placeholder="e.g. Maralal Central"
            error={errors.displayName}
          />
          <SelectField
            id="community-county"
            label="County / approved hierarchy"
            required
            value={COUNTY}
            onChange={() => undefined}
            options={[{ value: COUNTY, label: `${COUNTY} County` }]}
            hint="Approved administrative hierarchy; further levels below."
          />
          <SelectField
            id="community-subcounty"
            label="Subcounty"
            required
            value={subcounty}
            onChange={(v) => {
              if (v !== subcounty) {
                setWard("");
                setWardCustom(false);
              }
              setSubcounty(v);
            }}
            options={[
              { value: "", label: "Select subcounty" },
              ...subcounties.map((s) => ({ value: s, label: s })),
            ]}
            error={errors.subcounty}
          />
          {wardCustom ? (
            <div className="space-y-1">
              <TextField
                id="community-ward"
                label="Ward"
                required
                value={ward}
                onChange={setWard}
                placeholder="Ward name"
                error={errors.ward}
              />
              <button
                type="button"
                onClick={() => {
                  setWardCustom(false);
                  setWard("");
                }}
                className="text-xs font-medium text-brand-green underline underline-offset-4"
              >
                Pick from the approved list instead
              </button>
            </div>
          ) : (
            <SelectField
              id="community-ward"
              label="Ward"
              required
              value={
                subcounty && wardsForSubcounty(subcounty).includes(ward)
                  ? ward
                  : ""
              }
              onChange={(v) => {
                if (v === OTHER_WARD) {
                  setWard("");
                  setWardCustom(true);
                } else {
                  setWard(v);
                }
              }}
              options={[
                {
                  value: "",
                  label: subcounty ? "Select ward" : "Select subcounty first",
                },
                ...wardsForSubcounty(subcounty).map((w) => ({
                  value: w,
                  label: w,
                })),
                { value: OTHER_WARD, label: "Other — type it in" },
              ]}
              error={errors.ward}
            />
          )}
          <SelectField
            id="community-language"
            label="Default language"
            required
            value={language}
            onChange={setLanguage}
            options={[
              { value: "", label: "Select default language" },
              ...languages.map((l) => ({
                value: l.language_id,
                label: l.display_name,
              })),
            ]}
            error={errors.language}
          />
          <SelectField
            id="community-support"
            label="Support contact"
            value={supportContact}
            onChange={setSupportContact}
            options={[
              { value: "", label: "— to be designated" },
              ...supportContacts.map((s) => ({
                value: s.contact_id,
                label: `${s.contact_id} — ${s.role}`,
              })),
            ]}
            hint="Designated help contact; phone numbers are masked for unauthorised users."
          />
          <div className="md:col-span-2">
            <TextAreaField
              id="community-notes"
              label="Notes"
              value={notes}
              onChange={setNotes}
              rows={3}
              placeholder="Operational notes — meeting points, sync logistics"
              hint="Operational notes only. No exact household GPS coordinates, no personal data."
            />
          </div>
        </div>
        {mode === "edit" && community ? (
          <p className="border-t border-border/70 px-5 py-3 text-xs text-muted">
            Registered {formatDate(community.registered_on)} · status{" "}
            {community.status}. The community code is locked: stable IDs keep
            historical event ownership intact when names change.
          </p>
        ) : null}
      </Card>

      {mode === "create" ? (
        <Card>
          <CardHeader
            title="Initial cohort (optional)"
            description="Add the first group/audience cohort now or from the community detail page later. A draft cohort is not active until its required fields and assignments are valid."
          />
          <div className="grid grid-cols-1 gap-x-6 gap-y-4 px-5 py-4 md:grid-cols-2">
            <TextField
              id="cohort-code"
              label="Group code"
              required
              mono
              value={groupCode}
              onChange={(v) => setGroupCode(v.toUpperCase())}
              placeholder="GRP-XXXX-…"
              hint="Stable identifier — never changes on rename."
              error={errors.groupCode}
            />
            <TextField
              id="cohort-name"
              label="Cohort name"
              value={cohortName}
              onChange={setCohortName}
              placeholder="e.g. Mothers-in-law group 1"
              error={errors.cohortName}
            />
            <SelectField
              id="cohort-audience"
              label="Audience"
              required
              value={audience}
              onChange={(v) => chooseAudience(v as "" | Audience)}
              options={[
                { value: "", label: "Select audience" },
                ...(Object.keys(AUDIENCE_LABEL) as Audience[]).map((a) => ({
                  value: a,
                  label: AUDIENCE_LABEL[a],
                })),
              ]}
            />
            <SelectField
              id="cohort-delivery"
              label="Delivery pathway"
              required
              value={delivery}
              onChange={(v) => setDelivery(v as "" | DeliveryMode)}
              options={[
                { value: "", label: "Select pathway" },
                { value: "facilitator-guided", label: "Facilitator-guided (group sessions)" },
                { value: "self-guided", label: "Household self-guided (rotating tablets)" },
              ]}
            />
            <TextField
              id="cohort-start"
              label="Start date"
              type="date"
              required
              value={startDate}
              onChange={setStartDate}
              error={errors.startDate}
            />
            <SelectField
              id="cohort-module"
              label="Target / assigned module"
              required
              value={targetModule}
              onChange={setTargetModule}
              options={[
                { value: "", label: audience ? "Select module" : "Select audience first" },
                ...(audience
                  ? TARGET_MODULES[audience].map((m) => ({ value: m, label: m }))
                  : []),
              ]}
              error={errors.targetModule}
            />
            <SelectField
              id="cohort-facilitator"
              label="Assigned facilitator"
              value={facilitatorId}
              onChange={setFacilitatorId}
              options={[
                { value: "", label: "Choose facilitator" },
                ...facilitators.map((f) => ({
                  value: f.facilitator_id,
                  label: `${f.facilitator_id} — ${f.display_name}`,
                })),
              ]}
              hint="Authorised facilitators only; multiple groups per facilitator are allowed per approved rules."
              error={errors.facilitatorId}
            />
            <TextField
              id="cohort-schedule"
              label="Meeting schedule"
              value={schedule}
              onChange={setSchedule}
              placeholder="e.g. Thursdays 10:00 · church hall"
              hint="If agreed with the community — leave blank if not yet scheduled."
            />
          </div>
        </Card>
      ) : null}

      <div className="flex flex-wrap items-center justify-end gap-3">
        <Link
          href={mode === "edit" ? `/communities/${community?.community_id}` : "/communities"}
          className="inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-teal transition-colors hover:bg-mint-soft"
        >
          Cancel
        </Link>
        <button
          type="button"
          onClick={onSaveDraft}
          className="inline-flex items-center gap-2 rounded-lg border border-border bg-white px-4 py-2 text-sm font-medium text-teal transition-colors hover:border-teal hover:bg-mint-soft"
        >
          Save draft
        </button>
        <button
          type="submit"
          className="inline-flex items-center gap-2 rounded-lg bg-teal px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-teal-deep"
        >
          {mode === "create" ? "Register community" : "Save changes"}
        </button>
      </div>
    </form>
  );
}
