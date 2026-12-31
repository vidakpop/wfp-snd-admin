"use client";

/**
 * New community & cohort — LIVE form.
 * POST /admin/communities, then POST /admin/communities/{code}/cohorts
 * when the optional initial cohort is filled. Stable codes are checked
 * client-side against the live lists (the server still enforces 409).
 */
import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button, Card, CardHeader } from "@/components/ui";
import {
  createCommunity,
  createCohort,
  getCohorts,
  getCommunities,
  getFacilitators,
  type CohortListItem,
  type CommunityOut,
  type FacilitatorListItem,
} from "@/lib/api";
import { OTHER_WARD, wardsForSubcounty } from "@/lib/geo";
import {
  suggestCommunityCode,
  suggestGroupCode,
} from "@/lib/codegen";

const CODE_PATTERN = /^[A-Z0-9-]{3,32}$/;
const SUBCOUNTIES = ["Samburu Central", "Samburu East", "Samburu North"];
const AUDIENCES = ["MIL", "HUSBAND", "PBW"] as const;
const AUDIENCE_LABEL: Record<(typeof AUDIENCES)[number], string> = {
  MIL: "Mothers-in-Law",
  HUSBAND: "Husbands",
  PBW: "Pregnant & breastfeeding women",
};

type Errors = Record<string, string>;

const inputCls =
  "mt-1.5 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm text-teal-dark transition-colors placeholder:text-muted/70 hover:border-primary/40 focus-visible:border-primary";

export function NewCommunityLive() {
  const [communities, setCommunities] = useState<CommunityOut[]>([]);
  const [facilitators, setFacilitators] = useState<FacilitatorListItem[]>([]);

  const [code, setCode] = useState("");
  const [codeTouched, setCodeTouched] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [subcounty, setSubcounty] = useState("");
  const [ward, setWard] = useState("");
  const [wardCustom, setWardCustom] = useState(false);
  const [language, setLanguage] = useState("samburu");
  const [notes, setNotes] = useState("");

  const [cohortCodes, setCohortCodes] = useState<string[]>([]);
  const [withCohort, setWithCohort] = useState(false);
  const [groupCode, setGroupCode] = useState("");
  const [groupCodeTouched, setGroupCodeTouched] = useState(false);
  const [audience, setAudience] = useState<"" | (typeof AUDIENCES)[number]>("");
  const [cohortName, setCohortName] = useState("");
  const [startDate, setStartDate] = useState("");
  const [facilitatorCode, setFacilitatorCode] = useState("");

  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ community: string; cohort: string | null } | null>(null);
  const [error, setError] = useState<string | null>(null);

  /** GRP-<COMM>-<PATH>-NN — suggested from the change handlers (never an
   *  effect), skipped once the user edits the code by hand. */
  const suggestGroup = (
    commCode: string,
    pathway: "" | "MIL" | "HUSBAND" | "PBW",
    codes: string[],
  ) => {
    if (groupCodeTouched || !pathway || !commCode) return;
    setGroupCode(suggestGroupCode(commCode, pathway, codes));
  };

  useEffect(() => {
    getCommunities().then(setCommunities).catch(() => setCommunities([]));
    getCohorts()
      .then((rows: CohortListItem[]) => {
        const codes = rows.map((r) => r.group_code);
        setCohortCodes(codes);
        suggestGroup(code, audience, codes);
      })
      .catch(() => setCohortCodes([]));
    getFacilitators()
      .then((rows) => setFacilitators(rows.filter((f) => f.status === "active")))
      .catch(() => setFacilitators([]));
    // Load-once: the suggestion helper reads state captured at mount and
    // is also re-run from every change handler, so it stays current.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const validate = (next: Errors) => {
    if (!CODE_PATTERN.test(code)) {
      next.code = "Uppercase letters, digits and hyphens (3–32).";
    } else if (
      communities.some((c) => c.community_code.toUpperCase() === code.toUpperCase())
    ) {
      next.code = "This community code already exists.";
    }
    if (!displayName.trim()) next.displayName = "Display name is required.";
    if (!subcounty) next.subcounty = "Select the subcounty.";
    if (!ward.trim()) next.ward = "Ward is required.";
    if (!language) next.language = "Select the default language.";

    if (withCohort) {
      if (!CODE_PATTERN.test(groupCode)) {
        next.groupCode = "Uppercase letters, digits and hyphens (3–32).";
      }
      if (!audience) next.audience = "Select the audience.";
      if (!cohortName.trim()) next.cohortName = "Cohort name is required.";
      if (!startDate) next.startDate = "Start date is required.";
    }
  };

  const submit = async () => {
    const next: Errors = {};
    validate(next);
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setBusy(true);
    setError(null);
    try {
      const community = await createCommunity({
        community_code: code,
        display_name: displayName.trim(),
        subcounty,
        ward: ward.trim(),
        default_language: language,
        notes: notes.trim() || null,
        active: true,
      });
      let cohortCode: string | null = null;
      if (withCohort) {
        const cohort = await createCohort(community.community_code, {
          group_code: groupCode,
          audience: audience as (typeof AUDIENCES)[number],
          cohort_name: cohortName.trim(),
          start_date: startDate,
          facilitator_code: facilitatorCode || null,
          valid_from: startDate,
          active: true,
        });
        cohortCode = cohort.group_code;
      }
      window.dispatchEvent(new Event("wfp:roster-changed"));
      toast.success(
        `Community ${community.community_code} created${cohortCode ? ` with cohort ${cohortCode}` : ""}.`,
      );
      setDone({ community: community.community_code, cohort: cohortCode });
    } catch (cause) {
      const detail = (cause as { detail?: string | null }).detail;
      const message = detail ?? (cause instanceof Error ? cause.message : "The request failed.");
      setError(message);
      toast.error("The community was not created", {
        description: message,
        duration: 8000,
      });
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <Card className="p-8 text-center">
        <p className="text-base font-semibold text-teal-dark">
          {done.community} created{done.cohort ? ` with cohort ${done.cohort}` : ""}.
        </p>
        <p className="mt-2 text-sm text-muted">
          Codes are permanent — records can be deactivated later, never renamed.
        </p>
        <div className="mt-5 flex justify-center gap-3">
          <Link
            href={`/communities/${done.community}`}
            className="inline-flex items-center rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-primary/90"
          >
            Open {done.community}
          </Link>
          <Link
            href="/communities"
            className="inline-flex items-center rounded-lg border border-border bg-card px-4 py-2 text-sm font-medium text-teal transition-colors hover:border-primary/50 hover:bg-secondary/60"
          >
            Back to communities
          </Link>
        </div>
      </Card>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="space-y-6"
    >
      <Card>
        <CardHeader
          title="Community"
          description="Stable community code — permanent once created; removal is guarded and audited."
        />
        <div className="grid gap-4 px-5 py-5 md:grid-cols-2">
          <label className="block text-xs font-medium text-muted-foreground">
            Community code
            <input
              value={code}
              onChange={(e) => {
                setCodeTouched(true);
                const nextCode = e.target.value.toUpperCase();
                setCode(nextCode);
                suggestGroup(nextCode, audience, cohortCodes);
              }}
              placeholder="COM-… — suggested from the name"
              spellCheck={false}
              className={inputCls}
            />
            {errors.code ? <span className="mt-1 block text-warning">{errors.code}</span> : null}
          </label>
          <label className="block text-xs font-medium text-muted-foreground">
            Display name
            <input
              value={displayName}
              onChange={(e) => {
                setDisplayName(e.target.value);
                if (!codeTouched) {
                  const nextCode = suggestCommunityCode(e.target.value);
                  setCode(nextCode);
                  suggestGroup(nextCode, audience, cohortCodes);
                }
              }}
              placeholder="Maralal Central"
              className={inputCls}
            />
            {errors.displayName ? <span className="mt-1 block text-warning">{errors.displayName}</span> : null}
          </label>
          <label className="block text-xs font-medium text-muted-foreground">
            Subcounty
            <select
              value={subcounty}
              onChange={(e) => {
                if (e.target.value !== subcounty) {
                  setWard("");
                  setWardCustom(false);
                }
                setSubcounty(e.target.value);
              }}
              className={inputCls}
            >
              <option value="">Select…</option>
              {SUBCOUNTIES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            {errors.subcounty ? <span className="mt-1 block text-warning">{errors.subcounty}</span> : null}
          </label>
          <label className="block text-xs font-medium text-muted-foreground">
            Ward
            {wardCustom ? (
              <input
                value={ward}
                onChange={(e) => setWard(e.target.value)}
                placeholder="Ward name"
                className={inputCls}
              />
            ) : (
              <select
                value={subcounty && wardsForSubcounty(subcounty).includes(ward) ? ward : ""}
                onChange={(e) => {
                  if (e.target.value === OTHER_WARD) {
                    setWard("");
                    setWardCustom(true);
                  } else {
                    setWard(e.target.value);
                  }
                }}
                className={inputCls}
              >
                <option value="">{subcounty ? "Select ward…" : "Select subcounty first"}</option>
                {wardsForSubcounty(subcounty).map((w) => (
                  <option key={w} value={w}>{w}</option>
                ))}
                <option value={OTHER_WARD}>Other — type it in</option>
              </select>
            )}
            {errors.ward ? <span className="mt-1 block text-warning">{errors.ward}</span> : null}
          </label>
          <label className="block text-xs font-medium text-muted-foreground">
            Default language
            <select value={language} onChange={(e) => setLanguage(e.target.value)} className={inputCls}>
              <option value="samburu">Samburu</option>
              <option value="sw">Swahili</option>
              <option value="en">English</option>
              <option value="turkana">Turkana</option>
            </select>
          </label>
          <label className="block text-xs font-medium text-muted-foreground md:col-span-2">
            Notes (optional)
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} placeholder="Meeting venue, access notes…" className={inputCls} />
          </label>
        </div>
      </Card>

      <Card>
        <CardHeader
          title="Initial cohort"
          description="Optional — the first learning group for this community."
          actions={
            <label className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
              <input
                type="checkbox"
                checked={withCohort}
                onChange={(e) => setWithCohort(e.target.checked)}
                className="h-4 w-4 accent-[var(--color-teal)]"
              />
              Add a cohort
            </label>
          }
        />
        {withCohort ? (
          <div className="grid gap-4 px-5 py-5 md:grid-cols-2">
            <label className="block text-xs font-medium text-muted-foreground">
              Group code
              <input
                value={groupCode}
                onChange={(e) => {
                  setGroupCodeTouched(true);
                  setGroupCode(e.target.value.toUpperCase());
                }}
                placeholder="GRP-… — suggested once audience is chosen"
                spellCheck={false}
                className={inputCls}
              />
              {errors.groupCode ? <span className="mt-1 block text-warning">{errors.groupCode}</span> : null}
            </label>
            <label className="block text-xs font-medium text-muted-foreground">
              Audience
              <select
                value={audience}
                onChange={(e) => {
                  const next = e.target.value as "" | (typeof AUDIENCES)[number];
                  setAudience(next);
                  suggestGroup(code, next, cohortCodes);
                }}
                className={inputCls}
              >
                <option value="">Select…</option>
                {AUDIENCES.map((a) => (
                  <option key={a} value={a}>{AUDIENCE_LABEL[a]}</option>
                ))}
              </select>
              {errors.audience ? <span className="mt-1 block text-warning">{errors.audience}</span> : null}
            </label>
            <label className="block text-xs font-medium text-muted-foreground">
              Cohort name
              <input value={cohortName} onChange={(e) => setCohortName(e.target.value)} placeholder="Maralal MIL group 2" className={inputCls} />
              {errors.cohortName ? <span className="mt-1 block text-warning">{errors.cohortName}</span> : null}
            </label>
            <label className="block text-xs font-medium text-muted-foreground">
              Start date
              <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className={inputCls} />
              {errors.startDate ? <span className="mt-1 block text-warning">{errors.startDate}</span> : null}
            </label>
            <label className="block text-xs font-medium text-muted-foreground">
              Facilitator (optional)
              <select value={facilitatorCode} onChange={(e) => setFacilitatorCode(e.target.value)} className={inputCls}>
                <option value="">Assign later</option>
                {facilitators.map((f) => (
                  <option key={f.facilitator_code} value={f.facilitator_code}>
                    {f.display_name} ({f.facilitator_code})
                  </option>
                ))}
              </select>
            </label>
          </div>
        ) : (
          <p className="px-5 py-4 text-sm text-muted">
            Leave this off to create the community now and add cohorts later
            from its record.
          </p>
        )}
      </Card>

      {error ? (
        <p role="alert" className="rounded-lg border border-warning/50 bg-secondary/70 px-4 py-2.5 text-sm text-teal-dark">
          {error}
        </p>
      ) : null}

      <div className="flex justify-end gap-3">
        <Button type="submit" disabled={busy}>
          {busy ? "Saving…" : "Create community"}
        </Button>
      </div>
    </form>
  );
}
