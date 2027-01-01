"use client";

/**
 * Edit facilitator, live modal form (PATCH /admin/facilitators/{code}).
 * Fields are exactly FacilitatorPatch: display_name, email, languages
 * (comma-separated), status and staff_reference. The facilitator code
 * and the device link are fixed, they never move through this form.
 * Empty fields are simply not sent (partial patch semantics).
 */
import { useState } from "react";
import { Button, ConfirmDialog } from "@/components/ui";
import { useAdminMutation } from "@/components/data/use-admin-mutation";
import { patchFacilitator, type FacilitatorListItem } from "@/lib/api";

const inputCls =
  "mt-1.5 w-full rounded-lg border border-input bg-card px-3 py-2 text-sm text-teal-dark transition-colors placeholder:text-muted/70 hover:border-primary/40 focus-visible:border-primary";

export function FacilitatorEditButton({
  facilitator,
}: {
  facilitator: FacilitatorListItem;
}) {
  const [open, setOpen] = useState(false);
  const [displayName, setDisplayName] = useState(facilitator.display_name);
  const [email, setEmail] = useState("");
  const [languages, setLanguages] = useState(facilitator.languages.join(", "));
  const [status, setStatus] = useState<"active" | "on_leave">(
    facilitator.status === "on_leave" ? "on_leave" : "active",
  );
  const [staffReference, setStaffReference] = useState("");
  const [loginCode, setLoginCode] = useState("");

  const edit = useAdminMutation(
    () =>
      patchFacilitator(facilitator.facilitator_code, {
        ...(displayName.trim() !== facilitator.display_name
          ? { display_name: displayName.trim() }
          : {}),
        ...(languages.trim() !== facilitator.languages.join(", ")
          ? { languages: languages.trim() }
          : {}),
        ...(status !== facilitator.status ? { status } : {}),
        ...(email.trim() ? { email: email.trim() } : {}),
        ...(staffReference.trim()
          ? { staff_reference: staffReference.trim() }
          : {}),
        ...(loginCode.trim() ? { login_code: loginCode.trim() } : {}),
      }),
    {
      inlineError: true,
      successMessage: `Facilitator ${facilitator.facilitator_code} updated`,
      onDone: () => setOpen(false),
    },
  );

  return (
    <>
      <Button
        variant="secondary"
        onClick={() => {
          edit.clear();
          setOpen(true);
        }}
      >
        Edit facilitator
      </Button>
      <ConfirmDialog
        open={open}
        title={`Edit ${facilitator.display_name}`}
        description="The facilitator code and their tablet link are fixed, ask an administrator to reassign devices through the device register. Leave a field empty to keep its current value."
        confirmLabel="Save changes"
        busy={edit.busy}
        confirmDisabled={!displayName.trim()}
        onConfirm={() => void edit.run()}
        onCancel={() => setOpen(false)}
      >
        <div className="mt-4 space-y-3">
          <label className="block text-xs font-medium text-muted-foreground">
            Display name
            <input
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className={inputCls}
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs font-medium text-muted-foreground">
              Status
              <select
                value={status}
                onChange={(e) =>
                  setStatus(e.target.value as "active" | "on_leave")
                }
                className={inputCls}
              >
                <option value="active">Active</option>
                <option value="on_leave">On leave</option>
              </select>
            </label>
            <label className="block text-xs font-medium text-muted-foreground">
              Languages (comma-separated)
              <input
                value={languages}
                onChange={(e) => setLanguages(e.target.value)}
                placeholder="samburu, sw"
                className={inputCls}
              />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs font-medium text-muted-foreground">
              Email (optional)
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.org"
                className={inputCls}
              />
            </label>
            <label className="block text-xs font-medium text-muted-foreground">
              Staff reference (optional)
              <input
                value={staffReference}
                onChange={(e) => setStaffReference(e.target.value)}
                placeholder="SND-014"
                className={inputCls}
              />
            </label>
          </div>
          <label className="block text-xs font-medium text-muted-foreground">
            Tablet login code (4-8 digits, leave empty to keep)
            <input
              value={loginCode}
              onChange={(e) =>
                setLoginCode(e.target.value.replace(/\D/g, "").slice(0, 8))
              }
              placeholder="Keep current"
              inputMode="numeric"
              spellCheck={false}
              className={inputCls}
            />
            <span className="mt-1 block text-xs font-normal text-muted-foreground">
              The code this facilitator types on the tablet keypad. Saving a
              new code rotates it at the tablet&#39;s next roster pull.
            </span>
          </label>
          {edit.error ? (
            <p
              role="alert"
              className="whitespace-pre-wrap break-words rounded-lg border border-rose/40 bg-rose-soft px-3 py-2 text-xs font-medium leading-relaxed text-rose"
            >
              {edit.error}
            </p>
          ) : null}
        </div>
      </ConfirmDialog>
    </>
  );
}
