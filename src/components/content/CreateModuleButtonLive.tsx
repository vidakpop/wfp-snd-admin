"use client";

/**
 * "Add module" for the LIVE course library: a real create flow against
 * POST /admin/modules. The dialog mirrors the platform's code standard
 * (MIL07, HUSB03, PBW13 style) - the code is suggested from the audience
 * and the next free sequence, editable before save. On success the
 * author lands straight in the new module's authoring workspace.
 */
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { Button, ConfirmDialog } from "@/components/ui";
import { useCanWrite } from "@/lib/auth/session";
import {
  createModule,
  getModules,
  type AudienceTrack,
} from "@/lib/api";

const inputCls =
  "mt-1.5 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm text-teal-dark transition-colors placeholder:text-muted/70 focus-visible:border-teal";
const labelCls = "block text-xs font-medium text-muted-foreground";

const AUDIENCES: { track: AudienceTrack; label: string; prefix: string }[] = [
  { track: "MIL", label: "Mothers-in-law", prefix: "MIL" },
  { track: "HUSBAND", label: "Husbands", prefix: "HUSB" },
  { track: "PBW", label: "Pregnant & breastfeeding women", prefix: "PBW" },
];

/** Suggest the next code + order for an audience from the live registry. */
function suggest(existing: { module_code: string; audience_track: string; module_order: number }[], track: AudienceTrack) {
  const prefix = AUDIENCES.find((a) => a.track === track)?.prefix ?? track;
  const mine = existing.filter((m) => m.audience_track === track);
  const usedOrders = mine.map((m) => m.module_order);
  const order = (mine.length > 0 ? Math.max(...usedOrders) : 0) + 1;
  return { code: `${prefix}${String(order).padStart(2, "0")}`, order };
}

export function CreateModuleButtonLive() {
  const router = useRouter();
  const canWrite = useCanWrite();
  const [open, setOpen] = useState(false);
  const [audience, setAudience] = useState<AudienceTrack>("MIL");
  const [code, setCode] = useState("");
  const [codeTouched, setCodeTouched] = useState(false);
  const [title, setTitle] = useState("");
  const [order, setOrder] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // The registry rows fetched once when the dialog opens; suggestions for
  // every audience are computed from this snapshot synchronously, so
  // switching audience can never race two fetches against each other.
  const [registry, setRegistry] = useState<
    { module_code: string; audience_track: string; module_order: number }[] | null
  >(null);

  if (!canWrite) return null;

  const openDialog = () => {
    setError(null);
    setCodeTouched(false);
    setTitle("");
    setCode("");
    setOrder(null);
    setRegistry(null);
    setOpen(true);
    getModules()
      .then((rows) => {
        setRegistry(rows);
        const next = suggest(rows, audience);
        if (!codeTouched) setCode(next.code);
        setOrder((prev) => prev ?? next.order);
      })
      .catch(() => undefined);
  };

  const pickAudience = (track: AudienceTrack) => {
    setAudience(track);
    setCodeTouched(false);
    if (registry === null) return;
    const next = suggest(registry, track);
    setCode(next.code);
    setOrder((prev) => prev ?? next.order);
  };

  const submit = async () => {
    if (!code.trim() || !title.trim() || order === null) {
      setError("Fill in the code, title and sequence number.");
      return;
    }
    setBusy(true);
    try {
      await createModule({
        module_code: code.trim().toUpperCase(),
        audience_track: audience,
        title: title.trim(),
        module_order: order,
      });
      toast.success(`Module ${code.trim().toUpperCase()} created`, {
        description: "It starts as a draft. Fill its screens, then send it for review.",
      });
      setOpen(false);
      router.push(`/content/${code.trim().toUpperCase()}`);
    } catch (cause) {
      const message =
        cause instanceof Error
          ? (cause as { detail?: string | null }).detail ?? cause.message
          : "The module was not created.";
      setError(message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Button onClick={openDialog}>+ Add module</Button>
      {open ? (
        <ConfirmDialog
          open
          title="Add a module"
          description="A module is one session of the course. It starts as a draft - fill its screens with media, then send it for review and publish."
          confirmLabel="Create module"
          busy={busy}
          confirmDisabled={!code.trim() || !title.trim() || order === null}
          onConfirm={() => void submit()}
          onCancel={() => setOpen(false)}
        >
          <div className="mt-3 space-y-3 text-left">
              <label className={labelCls}>
                Audience
                <select
                  value={audience}
                  onChange={(e) => pickAudience(e.target.value as AudienceTrack)}
                  className={inputCls}
                >
                  {AUDIENCES.map((a) => (
                    <option key={a.track} value={a.track}>
                      {a.label}
                    </option>
                  ))}
                </select>
              </label>
              <div className="grid grid-cols-3 gap-3">
                <label className={labelCls}>
                  Module code
                  <input
                    value={code}
                    onChange={(e) => {
                      setCodeTouched(true);
                      setCode(e.target.value.toUpperCase());
                    }}
                    placeholder="MIL07"
                    spellCheck={false}
                    className={`${inputCls} font-mono`}
                  />
                </label>
                <label className={labelCls}>
                  Sequence
                  <input
                    value={order === null ? "" : String(order)}
                    onChange={(e) => {
                      const n = Number.parseInt(e.target.value, 10);
                      setOrder(Number.isNaN(n) ? null : n);
                    }}
                    inputMode="numeric"
                    className={inputCls}
                  />
                </label>
                <label className={labelCls}>
                  Title
                  <input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Our vision for a happy family"
                    className={inputCls}
                  />
                </label>
              </div>
              {error ? (
                <p role="alert" className="text-xs font-medium text-warning">
                  {error}
                </p>
              ) : null}
          </div>
        </ConfirmDialog>
      ) : null}
    </>
  );
}
