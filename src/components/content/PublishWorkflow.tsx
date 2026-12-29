"use client";

/**
 * Review, approve and publish (WFP-43) — walkthrough screen "Review, approve
 * and publish" + admin brief §07. A content release is a verified offline
 * package with explicit audience, language and version. Four stages (Draft →
 * Validate → Approve → Release), §07 release checklist, manifest, separated
 * author/reviewer/publisher permissions, rollback target, and distribution
 * monitoring. Demo interactions are client-state only.
 */
import Link from "next/link";
import { useState } from "react";
import { Badge, Button, Card, CardHeader, FreshnessNote } from "@/components/ui";
import { CheckIcon, EyeIcon, LockIcon } from "./icons";
import {
  type ReleasePackage,
  getModule,
} from "@/lib/demo/content";

const STAGES: { n: 1 | 2 | 3 | 4; title: string; sub: string }[] = [
  { n: 1, title: "Draft", sub: "Content built" },
  { n: 2, title: "Validate", sub: "Assets checked" },
  { n: 3, title: "Approve", sub: "Reviewer sign-off" },
  { n: 4, title: "Release", sub: "Assign to devices" },
];

interface PkgOverride {
  stage: 1 | 2 | 3 | 4;
  checklistDone: Record<string, boolean>;
  reviewer: { name: string; role: string; at: string } | null;
  published: boolean;
}

export function PublishWorkflow({
  packages,
  initialPkgId,
}: {
  packages: ReleasePackage[];
  initialPkgId: string | null;
}) {
  const validInitial = packages.some((p) => p.id === initialPkgId);
  const [selectedId, setSelectedId] = useState<string>(
    validInitial ? (initialPkgId as string) : (packages[0]?.id ?? ""),
  );
  const [overrides, setOverrides] = useState<Record<string, PkgOverride>>({});
  const [note, setNote] = useState<string | null>(null);

  const pkg = packages.find((p) => p.id === selectedId);
  if (!pkg) return null;

  const override: PkgOverride =
    overrides[pkg.id] ?? {
      stage: pkg.stage,
      checklistDone: {},
      reviewer: pkg.reviewer,
      published: false,
    };

  const setOverride = (patch: Partial<PkgOverride>) => {
    setOverrides((prev) => ({
      ...prev,
      [pkg.id]: { ...override, ...patch },
    }));
    setNote(null);
  };

  const checklistState = (id: string): "done" | "todo" | "blocked" => {
    const item = pkg.checklist.find((c) => c.id === id);
    if (!item) return "todo";
    if (item.state === "done" || override.checklistDone[id]) return "done";
    return item.state;
  };

  const allChecked = pkg.checklist.every((c) => checklistState(c.id) === "done");
  const blocked = pkg.blockedReason !== null;
  const reviewer = override.reviewer;
  const stage: 1 | 2 | 3 | 4 = override.published
    ? 4
    : reviewer !== null && allChecked
      ? 3
      : override.stage;
  const canPublish = allChecked && reviewer !== null && !blocked && !override.published;

  const moduleRecord = getModule(pkg.moduleId);

  return (
    <div>
      {/* Package tabs */}
      <div className="mb-4 flex flex-wrap items-center gap-2" role="tablist" aria-label="Release packages">
        {packages.map((p) => (
          <button
            key={p.id}
            type="button"
            role="tab"
            aria-selected={p.id === selectedId}
            onClick={() => {
              setSelectedId(p.id);
              setNote(null);
            }}
            className={`rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
              p.id === selectedId
                ? "bg-mint text-teal border border-teal/40"
                : "bg-white text-teal-dark border border-border hover:bg-mint-soft"
            }`}
          >
            {p.moduleId} {p.version}
            {p.blockedReason ? <span className="ml-1.5 text-amber">· blocked</span> : null}
          </button>
        ))}
      </div>

      {/* Stage stepper */}
      <Card className="mb-4 px-5 py-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold text-teal-dark">
            Release package {pkg.version} — {moduleRecord?.title ?? pkg.moduleId}
          </p>
          <div className="flex items-center gap-2">
            <Badge tone={override.published ? "teal" : blocked ? "rose" : stage >= 3 ? "amber" : "gray"}>
              {override.published
                ? "Released"
                : blocked
                  ? "Publishing blocked"
                  : stage === 3
                    ? "Awaiting release"
                    : `Stage ${stage} of 4`}
            </Badge>
          </div>
        </div>
        <ol className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {STAGES.map((s) => {
            const active = s.n === stage;
            const done = s.n < stage || override.published;
            return (
              <li
                key={s.n}
                className={`rounded-lg border px-3 py-2.5 ${
                  done
                    ? "border-teal/40 bg-mint-soft"
                    : active
                      ? "border-teal bg-mint"
                      : "border-border bg-white"
                }`}
              >
                <p className="flex items-center gap-1.5 text-xs font-semibold text-teal-dark">
                  <span
                    className={`grid h-5 w-5 place-items-center rounded-full text-[10px] font-bold ${
                      done ? "bg-teal text-white" : active ? "bg-teal text-white" : "bg-offwhite text-muted"
                    }`}
                  >
                    {done ? <CheckIcon className="h-3 w-3" /> : s.n}
                  </span>
                  {s.title}
                </p>
                <p className="mt-0.5 pl-6.5 text-[11px] text-muted">{s.sub}</p>
              </li>
            );
          })}
        </ol>
      </Card>

      {/* Blocked banner (walkthrough copy) */}
      {blocked && !override.published ? (
        <div className="mb-4 flex items-start gap-3 rounded-xl border border-border bg-amber-soft px-4 py-3">
          <LockIcon className="mt-0.5 h-4 w-4 shrink-0 text-amber" />
          <div>
            <p className="text-sm font-medium text-amber">{pkg.blockedReason}</p>
            <p className="mt-0.5 text-xs text-amber/80">
              Resolve the blocked checklist item, then return here to publish.
              The last good release stays active on devices until the next
              successful sync.
            </p>
          </div>
        </div>
      ) : null}

      {note ? (
        <div className="mb-4 rounded-xl border border-border bg-mint-soft px-4 py-3">
          <p className="text-sm text-teal">
            <CheckIcon className="mr-1.5 inline h-4 w-4" />
            {note}
          </p>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Manifest + checklist */}
        <div className="space-y-6 lg:col-span-7">
          <Card>
            <CardHeader
              title="Manifest"
              description="Screen IDs, asset checksums, language, app compatibility and release version."
            />
            <dl className="grid grid-cols-1 gap-x-6 gap-y-3 px-5 py-4 sm:grid-cols-2">
              <div className="flex items-start justify-between gap-3">
                <dt className="text-sm text-muted">Pathway / module</dt>
                <dd className="text-right text-sm text-teal-dark">{moduleRecord?.pathwayId.replace("PW-", "")} · {pkg.moduleId}</dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="text-sm text-muted">Release version</dt>
                <dd className="text-right font-mono text-sm text-teal-dark">{pkg.version}</dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="text-sm text-muted">Screens in package</dt>
                <dd className="text-right text-sm text-teal-dark">{pkg.manifest.screens} screen IDs</dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="text-sm text-muted">Assets (checksummed)</dt>
                <dd className="text-right text-sm text-teal-dark">{pkg.manifest.assets} files · SHA-256</dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="text-sm text-muted">Languages</dt>
                <dd className="text-right text-sm text-teal-dark">{pkg.languages.join(" / ")}</dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="text-sm text-muted">Minimum app version</dt>
                <dd className="text-right font-mono text-sm text-teal-dark">{pkg.manifest.minAppVersion}</dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="text-sm text-muted">Manifest SHA-256</dt>
                <dd className="text-right font-mono text-sm text-teal-dark">{pkg.manifest.sha256}</dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="text-sm text-muted">Package size</dt>
                <dd className="text-right text-sm text-teal-dark">{pkg.manifest.size}</dd>
              </div>
            </dl>
            <p className="border-t border-border/70 px-5 py-3 text-xs text-muted">
              Package installs atomically only after complete download and
              verification — no partial activation.
            </p>
          </Card>

          <Card>
            <CardHeader
              title="Release checklist"
              description="Reviewer records each item; blocked items stop publishing."
            />
            <ul className="divide-y divide-border/70">
              {pkg.checklist.map((item) => {
                const state = checklistState(item.id);
                return (
                  <li key={item.id} className="flex items-start justify-between gap-3 px-5 py-3">
                    <div className="min-w-0">
                      <p className="flex items-center gap-2 text-sm text-teal-dark">
                        {state === "done" ? (
                          <CheckIcon className="h-4 w-4 shrink-0 text-teal" />
                        ) : state === "blocked" ? (
                          <LockIcon className="h-4 w-4 shrink-0 text-rose" />
                        ) : (
                          <span className="grid h-4 w-4 shrink-0 place-items-center rounded-full border border-border" />
                        )}
                        {item.label}
                      </p>
                      {item.note ? (
                        <p className="mt-0.5 pl-6 text-xs text-muted">{item.note}</p>
                      ) : null}
                    </div>
                    <div className="shrink-0">
                      {state === "done" ? (
                        <Badge tone="mint">Done</Badge>
                      ) : state === "blocked" ? (
                        <Badge tone="rose">Blocked</Badge>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            setOverride({
                              checklistDone: {
                                ...override.checklistDone,
                                [item.id]: true,
                              },
                            })
                          }
                          className="rounded-lg border border-border bg-white px-2.5 py-1.5 text-xs font-medium text-teal hover:bg-mint-soft"
                        >
                          Mark done
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
            <p className="border-t border-border/70 px-5 py-3 text-xs text-muted">
              Historical question/answer analytics reference the exact content
              version viewed — old results are never recalculated against a new
              answer key.
            </p>
          </Card>
        </div>

        {/* Approval + actions + rollback */}
        <div className="space-y-6 lg:col-span-5">
          <Card>
            <CardHeader
              title="Approval"
              description="Author, reviewer and publisher permissions separated where possible."
            />
            <div className="space-y-3 px-5 py-4 text-sm">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-medium text-teal-dark">{pkg.author.name}</p>
                  <p className="text-xs text-muted">{pkg.author.role}</p>
                </div>
                <Badge tone="gray">Author · {pkg.author.at}</Badge>
              </div>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-medium text-teal-dark">
                    {reviewer ? reviewer.name : "Unassigned"}
                  </p>
                  <p className="text-xs text-muted">
                    {reviewer ? reviewer.role : "Assign a reviewer to record sign-off"}
                  </p>
                </div>
                <Badge tone={reviewer ? "teal" : "amber"}>
                  Reviewer{reviewer ? ` · ${reviewer.at}` : ""}
                </Badge>
              </div>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-medium text-teal-dark">{pkg.publisher.name}</p>
                  <p className="text-xs text-muted">{pkg.publisher.role}</p>
                </div>
                <Badge tone="gray">Publisher (designated)</Badge>
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader title="Actions" description="Only authorised publishers release content." />
            <div className="space-y-3 px-5 py-4">
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="secondary"
                  disabled={override.published || checklistState("preview") === "done"}
                  onClick={() => {
                    setOverride({
                      checklistDone: { ...override.checklistDone, preview: true },
                      stage: Math.max(override.stage, 2) as 2 | 3 | 4,
                    });
                    setNote(
                      "Offline flow preview completed and recorded against the checklist (demo).",
                    );
                  }}
                >
                  <EyeIcon className="h-4 w-4" />
                  Preview package
                </Button>
                <Button
                  variant="secondary"
                  disabled={override.published || reviewer !== null}
                  onClick={() => {
                    setOverride({
                      reviewer: { name: "RV-02", role: "Reviewer (MSC)", at: "28 Dec 2026, 14:30 EAT" },
                    });
                    setNote("Reviewer RV-02 assigned — sign-off is recorded with timestamps (demo).");
                  }}
                >
                  Assign reviewer
                </Button>
                <Button
                  disabled={!canPublish}
                  onClick={() => {
                    setOverride({ published: true, stage: 4 });
                    setNote(
                      `Package ${pkg.id} released — versioned manifest created and assigned to eligible groups (demo).`,
                    );
                  }}
                >
                  Publish
                </Button>
              </div>
              <p className="text-xs text-muted">
                {override.published
                  ? "Released — tablets receive the manifest on the next sync."
                  : blocked
                    ? pkg.blockedReason
                    : canPublish
                      ? "All checklist items done and reviewer assigned — publish when ready."
                      : "Publishing requires every checklist item done and an assigned reviewer."}
              </p>
              {pkg.notes.map((n) => (
                <p key={n} className="rounded-lg bg-sky-soft px-3 py-2 text-xs text-sky">
                  {n}
                </p>
              ))}
            </div>
          </Card>

          <Card>
            <CardHeader title="Rollback" description="Keep last good release; no partial activation." />
            <div className="px-5 py-4">
              <p className="text-sm text-teal-dark">
                {pkg.rollbackTarget ?? "No previous release — first package for this module."}
              </p>
              <p className="mt-2 text-xs text-muted">
                Old versions remain reportable. A withdrawn package targets
                rollback on the next successful sync.
              </p>
            </div>
          </Card>
        </div>
      </div>

      {/* Distribution — §07 stage 6/7 */}
      {override.published ? (
        <Card className="mt-6">
          <CardHeader
            title="Distribute & monitor"
            description="Tablets check for manifests on sync; downloads resume; activation is atomic after complete verification."
          />
          <div className="grid grid-cols-1 gap-4 px-5 py-4 sm:grid-cols-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                Assigned groups
              </p>
              <p className="mt-2 font-mono text-sm text-teal-dark">
                {pkg.assignedGroups.length > 0 ? pkg.assignedGroups.join(", ") : "— none assigned yet"}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                Installed version (reported)
              </p>
              <p className="mt-2 text-sm text-teal-dark">
                0 / 20 assigned devices
              </p>
              <p className="text-xs text-muted">
                — until devices sync; bytes remaining reported per device.
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                Follow-up
              </p>
              <p className="mt-2 text-sm text-teal-dark">
                Prompt follow-up on persistent mismatch.
              </p>
              <Link href="/devices" className="text-xs font-medium text-teal hover:underline">
                Open Devices &amp; sync
              </Link>
            </div>
          </div>
          <div className="border-t border-border/70 px-5 py-3">
            <FreshnessNote asOf="28 Dec 2026, 14:30 EAT" />
          </div>
        </Card>
      ) : null}
    </div>
  );
}
