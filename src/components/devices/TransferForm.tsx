"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui";

export interface TransferDeviceOption {
  device_id: string;
  /** Current custodian code, last reported — codes only, never names. */
  current_code: string | null;
}

const CONDITION_OPTIONS = ["Good", "Minor wear", "Damaged", "Not returned"];

const INPUT_CLASS =
  "w-full rounded-lg border border-border bg-white px-3 py-2 text-sm text-teal-dark placeholder:text-muted/70";
const LABEL_CLASS =
  "mb-1 block text-xs font-medium uppercase tracking-wide text-muted";

/**
 * Transfer record (walkthrough: "Household tablet custody and rotation").
 * The admin records the handover centrally; the tablet and the facilitator
 * register reconcile on the next device sync — no live location assumption.
 */
export function TransferForm({
  devices,
  defaultDevice,
}: {
  devices: TransferDeviceOption[];
  defaultDevice?: string;
}) {
  const [deviceId, setDeviceId] = useState(
    defaultDevice && devices.some((d) => d.device_id === defaultDevice)
      ? defaultDevice
      : (devices[0]?.device_id ?? ""),
  );
  const [incoming, setIncoming] = useState("");
  const [date, setDate] = useState("2026-12-28");
  const [condition, setCondition] = useState("");
  const [chargingConfirmed, setChargingConfirmed] = useState(false);
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const [saved, setSaved] = useState<string | null>(null);

  const current = devices.find((d) => d.device_id === deviceId);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const found: string[] = [];
    if (!deviceId) found.push("Select the tablet being transferred.");
    if (!incoming.trim())
      found.push("Enter the incoming participant code from the approved roster.");
    if (!condition) found.push("Select the returned condition of the tablet.");
    if (!chargingConfirmed)
      found.push("Confirm the charging and care instructions with the incoming custodian.");
    setErrors(found);
    if (found.length > 0) return;

    setSaved(
      `${deviceId} · ${current?.current_code ?? "—"} → ${incoming.trim()} · ${date} · ${condition}`,
    );
    setIncoming("");
    setCondition("");
    setChargingConfirmed(false);
    setNote("");
  };

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="transfer-device" className={LABEL_CLASS}>
            Tablet
          </label>
          <select
            id="transfer-device"
            value={deviceId}
            onChange={(e) => {
              setDeviceId(e.target.value);
              setSaved(null);
            }}
            className={INPUT_CLASS}
          >
            {devices.map((d) => (
              <option key={d.device_id} value={d.device_id}>
                {d.device_id}
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs text-muted">
            Current custodian (last reported): {current?.current_code ?? "—"}
          </p>
        </div>
        <div>
          <label htmlFor="transfer-incoming" className={LABEL_CLASS}>
            Incoming participant code
          </label>
          <input
            id="transfer-incoming"
            type="text"
            value={incoming}
            onChange={(e) => {
              setIncoming(e.target.value);
              setSaved(null);
            }}
            placeholder="GRP-SMBC-PBW-03-P03"
            className={INPUT_CLASS}
          />
          <p className="mt-1 text-xs text-muted">Outgoing custodian is the current holder above.</p>
        </div>
        <div>
          <label htmlFor="transfer-date" className={LABEL_CLASS}>
            Transfer date (EAT)
          </label>
          <input
            id="transfer-date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <label htmlFor="transfer-condition" className={LABEL_CLASS}>
            Return condition
          </label>
          <select
            id="transfer-condition"
            value={condition}
            onChange={(e) => {
              setCondition(e.target.value);
              setSaved(null);
            }}
            className={INPUT_CLASS}
          >
            <option value="">Select condition</option>
            {CONDITION_OPTIONS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div>
        <label htmlFor="transfer-note" className={LABEL_CLASS}>
          Charging / return note (optional)
        </label>
        <textarea
          id="transfer-note"
          rows={2}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="e.g. charging cable replaced, screen protector fitted"
          className={INPUT_CLASS}
        />
      </div>
      <div className="flex items-start gap-2">
        <input
          id="transfer-charging"
          type="checkbox"
          checked={chargingConfirmed}
          onChange={(e) => {
            setChargingConfirmed(e.target.checked);
            setSaved(null);
          }}
          className="mt-0.5 h-4 w-4 accent-teal"
        />
        <label htmlFor="transfer-charging" className="text-sm text-teal-dark">
          Charging and care instructions confirmed with the incoming custodian
        </label>
      </div>

      {errors.length > 0 ? (
        <ul role="alert" className="rounded-lg bg-rose-soft px-4 py-3">
          {errors.map((error) => (
            <li key={error} className="text-xs text-rose">
              {error}
            </li>
          ))}
        </ul>
      ) : null}

      {saved ? (
        <p role="status" className="rounded-lg bg-mint px-4 py-3 text-sm text-teal-dark">
          Transfer recorded in the custody register: {saved}. The tablet and the
          facilitator register reconcile on the next device sync.
          <span className="mt-1 block text-xs text-muted">
            Demo mode — this entry is illustrative and is not persisted.
          </span>
        </p>
      ) : null}

      <div>
        <Button type="submit">Save transfer</Button>
      </div>
    </form>
  );
}
