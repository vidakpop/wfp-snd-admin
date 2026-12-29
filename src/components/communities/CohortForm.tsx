"use client";

/**
 * Structured cohort (group) form — add or edit a cohort within a community.
 * Stable group_id, controlled audience/pathway/module/facilitator lists,
 * archive-instead-of-delete, and no GPS fields. A draft cohort is not active
 * until its required fields and assignments are valid.
 */
import Link from "next/link";
import { useState } from "react";
import { Badge, Card, CardHeader } from "@/components/ui";
import {
  SelectField,
  TextAreaField,
  TextField,
} from "@/components/communities/FormFields";
import { ConfirmDialog } from "@/components/communities/ConfirmDialog";
import {
  AUDIENCE_LABEL,
  TARGET_MODULES,
  formatDate,
  formatSync,
  type Audience,
  type DeliveryMode,
  type DemoCohort,
  type DemoCommunity,
  type DemoDevice,
  type DemoFacilitator,
} from "@/lib/demo/communities";

const CODE_PATTERN = /^[A-Z0-9-]{4,24}$/;

const DEVICE_TYPE_LABEL = {
  facilitator: "Facilitator",
  "household-rotation": "Household rotation",
} as const;

type Errors = Record<string, string>;

export function CohortForm({
  mode,
  community,
  cohort,
  existingGroupIds,
  facilitators,
  linkedDevices,
}: {
  mode: "create" | "edit";
  community: DemoCommunity;
  cohort?: DemoCohort;
  existingGroupIds: string[];
  facilitators: DemoFacilitator[];
  linkedDevices: DemoDevice[];
}) {
  const [groupCode, setGroupCode] = useState(cohort?.group_id ?? "");
  const [cohortName, setCohortName] = useState(cohort?.cohort_name ?? "");
  const [audience, setAudience] = useState<"" | Audience>(cohort?.audience ?? "");
  const [delivery, setDelivery] = useState<"" | DeliveryMode>(
    cohort?.delivery_mode ?? "",
  );
  const [startDate, setStartDate] = useState(cohort?.start_date ?? "");
  const [targetModule, setTargetModule] = useState(cohort?.target_module ?? "");
  const [facilitatorId, setFacilitatorId] = useState(cohort?.facilitator_id ?? "");
  const [schedule, setSchedule] = useState(cohort?.meeting_schedule ?? "");
  const [status, setStatus] = useState<"active" | "planned">(
    cohort?.status === "planned" ? "planned" : "active",
  );

  const [errors, setErrors] = useState<Errors>({});
  const [saved, setSaved] = useState<"idle" | "saved" | "drafted">("idle");
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [archived, setArchived] = useState(false);

  const editingArchived =
    mode === "edit" && cohort?.status === "archived";

  const chooseAudience = (value: "" | Audience) => {
    setAudience(value);
    if (value === "MIL" || value === "HUSBAND") setDelivery("facilitator-guided");
    if (value === "PBW") setDelivery("self-guided");
    setTargetModule("");
  };

  const validate = (next: Errors) => {
    if (!CODE_PATTERN.test(groupCode)) {
      next.groupCode = "Group code is required (uppercase letters, digits, hyphens).";
    } else if (
      existingGroupIds.some((id) => id.toUpperCase() === groupCode.toUpperCase())
    ) {
      next.groupCode = "This group code already exists — codes must be unique.";
    }
    if (!cohortName.trim()) next.cohortName = "Cohort name is required.";
    if (!audience) next.audience = "Select the audience.";
    if (!delivery) next.delivery = "Select the delivery pathway.";
    if (!startDate) next.startDate = "Start date is required.";
    if (!targetModule) next.targetModule = "Select the target module for this audience.";
    if (!editingArchived && status === "active" && !facilitatorId) {
      next.facilitatorId =
        "Assign a facilitator before activating — or keep the cohort planned.";
    }
  };

  const onSave = () => {
    const next: Errors = {};
    validate(next);
    setErrors(next);
    if (Object.keys(next).length === 0) setSaved("saved");
  };

  const onSaveDraft = () => {
    const next: Errors = {};
    if (!CODE_PATTERN.test(groupCode)) {
      next.groupCode = "A unique group code is required, even for a draft.";
    } else if (
      existingGroupIds.some((id) => id.toUpperCase() === groupCode.toUpperCase())
    ) {
      next.groupCode = "This group code already exists — codes must be unique.";
    }
    setErrors(next);
    if (Object.keys(next).length === 0) setSaved("drafted");
  };

  if (saved !== "idle") {
    return (
      <Card>
        <CardHeader
          title={saved === "saved" ? "Cohort saved" : "Draft cohort saved"}
          description="Group IDs are stable — cohort renames never rewrite historical event ownership."
        />
        <div className="px-5 py-4">
          <dl className="grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <dt className="text-[11px] font-semibold uppercase tracking-wide text-muted">Cohort</dt>
              <dd className="mt-0.5 text-sm">
                <span className="font-mono">{groupCode}</span> · {cohortName}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-semibold uppercase tracking-wide text-muted">Community</dt>
              <dd className="mt-0.5 text-sm">
                <span className="font-mono">{community.community_id}</span> ·{" "}
                {community.display_name}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-semibold uppercase tracking-wide text-muted">Audience · pathway</dt>
              <dd className="mt-0.5 text-sm">
                {audience ? AUDIENCE_LABEL[audience] : "—"} · {delivery || "—"}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-semibold uppercase tracking-wide text-muted">Start · target module</dt>
              <dd className="mt-0.5 text-sm">
                {startDate || "—"} · {targetModule || "—"}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-semibold uppercase tracking-wide text-muted">Facilitator</dt>
              <dd className="mt-0.5 text-sm">{facilitatorId || "— to be confirmed"}</dd>
            </div>
            <div>
              <dt className="text-[11px] font-semibold uppercase tracking-wide text-muted">Status</dt>
              <dd className="mt-0.5">
                {saved === "drafted" ? (
                  <Badge tone="amber">Draft — not active until assignments are valid</Badge>
                ) : status === "active" ? (
                  <Badge tone="mint">Active</Badge>
                ) : (
                  <Badge tone="sky">Planned</Badge>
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
              href={`/communities/${community.community_id}`}
              className="inline-flex items-center gap-2 rounded-lg bg-teal px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-teal-deep"
            >
              Back to community
            </Link>
            {saved === "drafted" ? (
              <button
                type="button"
                onClick={() => setSaved("idle")}
                className="inline-flex items-center gap-2 rounded-lg border border-border bg-white px-4 py-2 text-sm font-medium text-teal transition-colors hover:border-teal hover:bg-mint-soft"
              >
                Continue editing
              </button>
            ) : null}
          </div>
        </div>
      </Card>
    );
  }

  return (
    <>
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
            title="Cohort"
            description={`${community.community_id} · ${community.display_name} — a cohort has a stable ID, audience, delivery pathway and date range.`}
          />
          <div className="grid grid-cols-1 gap-x-6 gap-y-4 px-5 py-4 md:grid-cols-2">
            <TextField
              id="cohort-code"
              label="Group code"
              required
              mono
              value={groupCode}
              onChange={(v) => setGroupCode(v.toUpperCase())}
              placeholder="GRP-XXXX-AUD-01"
              hint="Stable identifier — never changes on rename."
              error={errors.groupCode}
              readOnly={mode === "edit"}
            />
            <TextField
              id="cohort-name"
              label="Cohort name"
              required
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
              error={errors.audience}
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
              error={errors.delivery}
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
                { value: "", label: "— to be confirmed" },
                ...facilitators.map((f) => ({
                  value: f.facilitator_id,
                  label: `${f.facilitator_id} — ${f.display_name}`,
                })),
              ]}
              hint="Authorised facilitators only; multiple groups per facilitator are allowed per approved rules."
              error={errors.facilitatorId}
            />
            {editingArchived ? (
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-muted">
                  Status
                </p>
                <p className="mt-1.5">
                  <Badge tone="gray">
                    Archived{cohort?.archived_on ? ` — ${formatDate(cohort.archived_on)}` : ""}
                  </Badge>
                </p>
                <p className="mt-1 text-xs text-muted">
                  Archived cohorts keep roster, attendance and event history;
                  they cannot receive new assignments.
                </p>
              </div>
            ) : (
              <SelectField
                id="cohort-status"
                label="Status"
                value={status}
                onChange={(v) => setStatus(v as "active" | "planned")}
                options={[
                  { value: "active", label: "Active" },
                  { value: "planned", label: "Planned (not yet started)" },
                ]}
                hint="A cohort can only be active once its facilitator assignment is valid."
              />
            )}
            <div className="md:col-span-2">
              <TextAreaField
                id="cohort-schedule"
                label="Meeting schedule"
                value={schedule}
                onChange={setSchedule}
                rows={2}
                placeholder="e.g. Thursdays 10:00 · church hall"
                hint="If agreed with the community — leave blank if not yet scheduled."
              />
            </div>
          </div>
          {mode === "edit" && cohort ? (
            <p className="border-t border-border/70 px-5 py-3 text-xs text-muted">
              Started {formatDate(cohort.start_date)} ·{" "}
              {cohort.roster_size !== null
                ? `${cohort.roster_size} roster participants — managed via roster import (Users)`
                : "roster pending import"}{" "}
              · group code locked: stable IDs keep historical event ownership
              intact when names change.
            </p>
          ) : null}
        </Card>

        {mode === "edit" && linkedDevices.length > 0 ? (
          <Card>
            <CardHeader
              title="Linked devices"
              description="One facilitator tablet and one household rotation tablet per planned allocation where applicable. Reassignments preserve the historical allocation record."
            />
            <div className="max-w-full overflow-x-auto">
              <table className="w-full min-w-[560px]">
                <thead className="table-head">
                  <tr>
                    <th scope="col" className="px-4 py-2.5 text-left">Device</th>
                    <th scope="col" className="px-4 py-2.5 text-left">Type</th>
                    <th scope="col" className="px-4 py-2.5 text-left">Custodian</th>
                    <th scope="col" className="px-4 py-2.5 text-left">Last sync</th>
                  </tr>
                </thead>
                <tbody>
                  {linkedDevices.map((device) => (
                    <tr key={device.device_id} className="table-row">
                      <td className="table-cell">
                        <span className="font-mono text-xs">{device.device_id}</span>
                        <span className="ml-2 text-xs text-muted">{device.asset_tag}</span>
                      </td>
                      <td className="table-cell text-xs">
                        {DEVICE_TYPE_LABEL[device.tablet_type]}
                      </td>
                      <td className="table-cell font-mono text-xs">
                        {device.custodian_id ?? "—"}
                      </td>
                      <td className="table-cell text-xs">
                        {device.last_sync ? formatSync(device.last_sync) : "Never synced"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="border-t border-border/70 px-5 py-3 text-xs text-muted">
              Device assignment changes are made under Devices &amp; sync so
              that rotation and custody history stay intact.
            </p>
          </Card>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-3">
          {mode === "edit" && cohort && cohort.status !== "archived" ? (
            archived ? (
              <span className="text-xs text-muted">
                Archived — roster and event history preserved.
              </span>
            ) : (
              <button
                type="button"
                onClick={() => setArchiveOpen(true)}
                className="text-sm font-medium text-rose hover:underline"
              >
                Archive cohort
              </button>
            )
          ) : (
            <span />
          )}
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href={`/communities/${community.community_id}`}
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
              {mode === "create" ? "Add cohort" : "Save changes"}
            </button>
          </div>
        </div>
      </form>

      <ConfirmDialog
        open={archiveOpen}
        title={`Archive cohort ${cohort?.group_id ?? ""}?`}
        body={
          <>
            <p>
              {cohort?.cohort_name} has{" "}
              {cohort?.roster_size !== null && cohort?.roster_size !== undefined
                ? cohort.roster_size
                : "—"}{" "}
              roster participants and {linkedDevices.length} linked device
              {linkedDevices.length === 1 ? "" : "s"}.
            </p>
            <p className="mt-2">
              Archiving preserves roster, attendance and synced event history
              for reports. Cohorts with reporting history are never deleted.
            </p>
          </>
        }
        confirmLabel="Archive cohort"
        onConfirm={() => {
          setArchived(true);
          setArchiveOpen(false);
        }}
        onCancel={() => setArchiveOpen(false)}
      />
    </>
  );
}
