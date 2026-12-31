"use client";

/**
 * Add group — live create dialog (POST /admin/communities/{code}/cohorts).
 * Community + pathway + name + schedule create the delivery unit; the
 * facilitator is assigned separately (custodianship history is preserved,
 * so create never fabricates history).
 */
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/communities/ConfirmDialog";
import { useCanWrite } from "@/lib/auth/session";
import {
  createCohort,
  getCohorts,
  getCommunities,
  type CohortListItem,
  type CommunityListItem,
} from "@/lib/api";
import { suggestGroupCode } from "@/lib/codegen";
import { inputCls, labelCls } from "./GroupWriteDialogs";

const CODE_PATTERN = /^[A-Z0-9-]{4,32}$/;

export function AddGroupButton({ onCreated }: { onCreated: () => void }) {
  const canWrite = useCanWrite();
  const [open, setOpen] = useState(false);
  const [communities, setCommunities] = useState<CommunityListItem[]>([]);
  const [communityCode, setCommunityCode] = useState("");
  const [groupCode, setGroupCode] = useState("");
  const [groupCodeTouched, setGroupCodeTouched] = useState(false);
  const [cohorts, setCohorts] = useState<CohortListItem[]>([]);
  const [name, setName] = useState("");
  const [audience, setAudience] = useState<"MIL" | "HUSBAND" | "PBW">("MIL");
  const [startDate, setStartDate] = useState("");
  const [schedule, setSchedule] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open || communities.length > 0) return;
    getCommunities(true)
      .then(setCommunities)
      .catch(() => setCommunities([]));
  }, [open, communities.length]);

  /** GRP-<COMM>-<PATH>-NN — the next sequence for the chosen community
   *  and pathway. Called from the change handlers (never an effect), and
   *  skipped entirely once the user edits the code by hand. */
  const suggestFor = (
    comm: string,
    pathway: "MIL" | "HUSBAND" | "PBW",
    rows: CohortListItem[],
  ) => {
    if (groupCodeTouched || !comm) return;
    const existing = rows
      .filter((c) => c.community_code === comm)
      .map((c) => c.group_code);
    setGroupCode(suggestGroupCode(comm, pathway, existing));
  };

  useEffect(() => {
    if (!open || cohorts.length > 0) return;
    getCohorts()
      .then((rows) => {
        setCohorts(rows);
        // Suggest as soon as the live roster is known (async callback, so
        // the React-compiler set-state-in-effect rule does not apply).
        if (!groupCodeTouched && communityCode) {
          const existing = rows
            .filter((c) => c.community_code === communityCode)
            .map((c) => c.group_code);
          setGroupCode(suggestGroupCode(communityCode, audience, existing));
        }
      })
      .catch(() => setCohorts([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, cohorts.length]);

  if (!canWrite) return null;

  const reset = () => {
    setGroupCode("");
    setGroupCodeTouched(false);
    setName("");
    setAudience("MIL");
    setStartDate("");
    setSchedule("");
    setFieldError(null);
  };

  const submit = async () => {
    setFieldError(null);
    if (!communityCode) {
      setFieldError("Pick the community the group belongs to.");
      return;
    }
    if (!CODE_PATTERN.test(groupCode)) {
      setFieldError(
        "Group code: 4–32 uppercase letters, digits and hyphens (e.g. GRP-SMBC-MIL-02).",
      );
      return;
    }
    if (!name.trim()) {
      setFieldError("Name is required.");
      return;
    }
    setBusy(true);
    try {
      await createCohort(communityCode, {
        group_code: groupCode,
        audience,
        cohort_name: name.trim(),
        start_date: startDate || null,
        meeting_schedule: schedule || null,
        active: true,
      });
      toast.success(`Group ${groupCode} created.`, {
        description: `${name.trim()} · assign its facilitator next.`,
      });
      setOpen(false);
      reset();
      onCreated();
    } catch (cause) {
      const message =
        cause instanceof Error
          ? (cause as { detail?: string | null }).detail ?? cause.message
          : "The request failed.";
      setFieldError(message);
      toast.error(`Group ${groupCode} was not created`, {
        description: message,
        duration: 8000,
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          reset();
          setOpen(true);
        }}
        className="inline-flex items-center gap-2 rounded-lg bg-teal px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-teal-deep"
      >
        Add group
      </button>
      {open ? (
        <ConfirmDialog
          open
          title="Add a delivery group"
          body={
            <div className="space-y-3">
              <p className="text-sm leading-relaxed text-muted">
                The group is the unit of delivery — sessions run with it, the
                register is its roll. The code is stable forever; tablets,
                sessions and attendance reference it.
              </p>
              <label className={labelCls}>
                Community
                <select
                  value={communityCode}
                  onChange={(e) => {
                    setCommunityCode(e.target.value);
                    suggestFor(e.target.value, audience, cohorts);
                  }}
                  className={inputCls}
                >
                  <option value="">Pick a community…</option>
                  {communities.map((c) => (
                    <option key={c.community_code} value={c.community_code}>
                      {c.display_name} ({c.community_code})
                    </option>
                  ))}
                </select>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className={labelCls}>
                  Group code
                  <input
                    value={groupCode}
                    onChange={(e) => {
                    setGroupCodeTouched(true);
                    setGroupCode(e.target.value.toUpperCase());
                  }}
                    placeholder="GRP-… — suggested automatically"
                    spellCheck={false}
                    className={inputCls}
                  />
                </label>
                <label className={labelCls}>
                  Name
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Mothers-in-law group 2"
                    className={inputCls}
                  />
                </label>
              </div>
              <label className={labelCls}>
                Pathway (fixes the course track)
                <select
                  value={audience}
                  onChange={(e) => {
                    const next = e.target.value as "MIL" | "HUSBAND" | "PBW";
                    setAudience(next);
                    suggestFor(communityCode, next, cohorts);
                  }}
                  className={inputCls}
                >
                  <option value="MIL">Mothers-in-law</option>
                  <option value="HUSBAND">Husbands</option>
                  <option value="PBW">Pregnant &amp; breastfeeding women</option>
                </select>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className={labelCls}>
                  Start date
                  <input
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    placeholder="2027-01-11"
                    spellCheck={false}
                    className={inputCls}
                  />
                </label>
                <label className={labelCls}>
                  Meets
                  <input
                    value={schedule}
                    onChange={(e) => setSchedule(e.target.value)}
                    placeholder="Tue mornings"
                    className={inputCls}
                  />
                </label>
              </div>
              <p className="text-xs text-muted">
                Participants are added on the group page once it exists — the
                group&#39;s size is simply the number of people on its roster.
              </p>
              <p className="text-xs text-muted">
                The facilitator is assigned on the group page after creation —
                handovers keep the full history.
              </p>
              {fieldError ? (
                <p role="alert" className="whitespace-pre-wrap break-words text-xs font-medium text-warning">
                  {fieldError}
                </p>
              ) : null}
            </div>
          }
          confirmLabel={busy ? "Creating…" : "Create group"}
          busy={busy}
          onConfirm={submit}
          onCancel={() => setOpen(false)}
        />
      ) : null}
    </>
  );
}
