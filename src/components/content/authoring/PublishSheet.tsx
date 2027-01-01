"use client";

/**
 * Check and publish: what the tablet would be missing, then the three steps
 * the server requires. Each line that names a gap opens the field that
 * closes it. Opened from the module header; nothing about publishing lives
 * anywhere else.
 */
import { useState } from "react";
import { Check, ChevronRight } from "lucide-react";
import {
  patchModule,
  publishModule,
  type ModuleDetail,
  type ModuleStatus,
} from "@/lib/api";
import { Button, ConfirmDialog } from "@/components/ui";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { notify } from "@/lib/notify";
import type { Issue } from "./readiness";

function IssueList({
  issues,
  names,
  onOpen,
}: {
  issues: Issue[];
  names: Map<string, string>;
  onOpen: (issue: Issue) => void;
}) {
  return (
    <ul className="mt-1 divide-y divide-border">
      {issues.map((issue) => (
        <li key={`${issue.blockId}-${issue.fieldId}-${issue.text}`}>
          <button
            type="button"
            onClick={() => onOpen(issue)}
            className="flex w-full items-center gap-2 py-2 text-left hover:text-primary"
          >
            <span className="min-w-0 flex-1">
              <span className="block text-sm text-foreground">{issue.text}</span>
              <span className="block text-xs text-muted-foreground">{names.get(issue.blockId)}</span>
            </span>
            <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          </button>
        </li>
      ))}
    </ul>
  );
}

function Step({
  n,
  title,
  done,
  children,
}: {
  n: number;
  title: string;
  done: boolean;
  children: React.ReactNode;
}) {
  return (
    <li className="flex gap-3">
      <span
        className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-full text-xs font-semibold ${
          done ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground"
        }`}
      >
        {done ? <Check className="size-3.5" aria-label="Done" /> : n}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-foreground">{title}</p>
        <div className="mt-1 text-sm text-muted-foreground">{children}</div>
      </div>
    </li>
  );
}

export function PublishSheet({
  open,
  onOpenChange,
  module,
  issues,
  names,
  unsaved,
  canWrite,
  onOpenIssue,
  onChanged,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  module: ModuleDetail;
  issues: Issue[];
  names: Map<string, string>;
  unsaved: boolean;
  canWrite: boolean;
  onOpenIssue: (issue: Issue) => void;
  onChanged: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<"publish" | "retire" | null>(null);
  const code = module.module_code;
  const missing = issues.filter((i) => i.level === "tablet");
  const languages = issues.filter((i) => i.level === "language");
  const inReview = module.status === "review";
  const tablets = module.audience_track === "PBW" ? "Household tablets" : "Facilitator tablets";

  const act = async (
    labels: Parameters<typeof notify.run>[0],
    action: () => Promise<unknown>,
  ) => {
    setBusy(true);
    const ok = await notify.run(labels, action);
    setBusy(false);
    setConfirm(null);
    if (ok) onChanged();
    else onOpenChange(true);
  };
  const setStatus = (status: ModuleStatus, success: string) =>
    act(
      { loading: "Saving…", success, error: "The status was not changed" },
      () => patchModule(code, { status }),
    );
  const setSignOff = (publishable: boolean) =>
    act(
      {
        loading: "Saving…",
        success: publishable ? "Programme sign-off recorded" : "Programme sign-off withdrawn",
        error: "The sign-off was not changed",
      },
      () => patchModule(code, { publishable }),
    );

  /** The panel is modal, so it steps aside while a question is asked. */
  const ask = (what: "publish" | "retire") => {
    onOpenChange(false);
    setConfirm(what);
  };
  const back = () => {
    setConfirm(null);
    onOpenChange(true);
  };

  const waiting = [
    inReview ? null : "send it for review",
    module.publishable ? null : "record programme sign-off",
    module.assets.length > 0 ? null : "upload at least one file",
    unsaved ? "save your changes" : null,
  ].filter((x): x is string => x !== null);

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent
          onInteractOutside={(e) => {
            // Dismissing a toast is not dismissing the panel.
            if ((e.target as HTMLElement).closest("[data-sonner-toaster]")) e.preventDefault();
          }}
          className="gap-0 overflow-y-auto data-[side=right]:w-full data-[side=right]:sm:max-w-md">
          <SheetHeader className="border-b border-border">
            <SheetTitle>Check and publish</SheetTitle>
            <SheetDescription>
              {code}, {module.title}
            </SheetDescription>
          </SheetHeader>

          <div className="space-y-6 p-4">
            <section>
              {missing.length === 0 ? (
                <p className="flex items-center gap-2 text-sm font-medium text-foreground">
                  <Check className="size-4 text-primary" aria-hidden />
                  Everything the tablet needs is here
                </p>
              ) : (
                <>
                  <h3 className="text-sm font-semibold text-warning">
                    {missing.length} missing
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    The tablet uses its built-in version instead. One missing file in a game replaces
                    the whole game.
                  </p>
                  <IssueList issues={missing} names={names} onOpen={onOpenIssue} />
                </>
              )}
              {languages.length > 0 ? (
                <details className="mt-3">
                  <summary className="cursor-pointer text-sm font-medium text-foreground">
                    {languages.length} not in both Samburu and Swahili
                  </summary>
                  <p className="mt-1 text-sm text-muted-foreground">
                    The tablet plays Samburu first, then Swahili, then English.
                  </p>
                  <IssueList issues={languages} names={names} onOpen={onOpenIssue} />
                </details>
              ) : null}
            </section>

            <ol className="space-y-5 border-t border-border pt-5">
              <Step n={1} title="Review" done={inReview}>
                {inReview ? (
                  "In review."
                ) : (
                  <>
                    <p>
                      {module.status === "published"
                        ? "Published. To send changes to every tablet, put it back in review and publish again. Until then, a tablet that has not downloaded it yet gets any file you have replaced, with the old screens and cards."
                        : module.status === "retired"
                          ? "Retired. Put it back in review to use it again."
                          : "Still a draft."}
                    </p>
                    {canWrite ? (
                      <Button
                        variant="secondary"
                        className="mt-2"
                        disabled={busy || unsaved}
                        onClick={() => void setStatus("review", `${code} is in review`)}
                      >
                        {module.status === "published" ? "Prepare an update" : "Send for review"}
                      </Button>
                    ) : null}
                  </>
                )}
              </Step>
              <Step n={2} title="Programme sign-off" done={module.publishable}>
                <p>
                  {module.publishable
                    ? "Recorded."
                    : "Record it once the programme team has approved the content."}
                </p>
                {canWrite ? (
                  <Button
                    variant={module.publishable ? "ghost" : "secondary"}
                    className={module.publishable ? "-ml-4" : "mt-2"}
                    disabled={busy}
                    onClick={() => void setSignOff(!module.publishable)}
                  >
                    {module.publishable ? "Withdraw sign-off" : "Record sign-off"}
                  </Button>
                ) : null}
              </Step>
              <Step n={3} title="Publish" done={false}>
                {canWrite ? (
                  <>
                    <p>
                      {waiting.length > 0
                        ? `First, ${waiting.join(", then ")}.`
                        : "Tablets download it at their next sync."}
                    </p>
                    <Button
                      className="mt-2"
                      disabled={busy || waiting.length > 0}
                      onClick={() => ask("publish")}
                    >
                      Publish
                    </Button>
                  </>
                ) : (
                  "Only an administrator can publish."
                )}
              </Step>
            </ol>

            {canWrite && module.status !== "retired" ? (
              <div className="border-t border-border pt-4">
                <Button
                  variant="ghost"
                  className="-ml-4 text-destructive hover:text-destructive"
                  disabled={busy}
                  onClick={() => ask("retire")}
                >
                  Retire module
                </Button>
              </div>
            ) : null}
          </div>
        </SheetContent>
      </Sheet>

      <ConfirmDialog
        open={confirm === "publish"}
        title={`Publish ${code}?`}
        description={`${tablets} hold uploaded content for one module at a time. After their next sync they will use ${code}'s, and every other module goes back to the version built into the app.${
          missing.length > 0
            ? ` ${missing.length} missing item${missing.length === 1 ? "" : "s"} in ${code} will also use the built-in version.`
            : ""
        }`}
        confirmLabel="Publish"
        busy={busy}
        focusCancel={missing.length > 0}
        onCancel={back}
        onConfirm={() =>
          void act(
            {
              loading: `Publishing ${code}…`,
              success: `${code} published`,
              error: `${code} was not published`,
            },
            () => publishModule(code),
          )
        }
      />
      <ConfirmDialog
        open={confirm === "retire"}
        title={`Retire ${code}?`}
        description={`It is marked as no longer in use. If it is the last module published for ${tablets.toLowerCase()}, they keep downloading it until you publish another.`}
        confirmLabel="Retire module"
        tone="danger"
        focusCancel
        busy={busy}
        onCancel={back}
        onConfirm={() => void setStatus("retired", `${code} retired`)}
      />
    </>
  );
}
