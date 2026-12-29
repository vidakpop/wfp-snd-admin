/**
 * Shared UI primitives for the admin portal (Operate mode: scanability,
 * consistency, real usage scene). One look, every screen — see the admin
 * walkthrough. Built on shadcn/ui primitives (src/components/ui/*) with the
 * WFP SND brand mapped onto semantic tokens in src/app/globals.css.
 *
 * The exported prop APIs are frozen: 100+ call sites must not change.
 * Brand deltas are applied here — never by editing vendored components.
 */
import type { ReactNode } from "react";
import type { VariantProps } from "class-variance-authority";
import { cn } from "cn";
import { Badge as BadgePrimitive, badgeVariants } from "@/components/ui/badge";
import { Button as ButtonPrimitive, buttonVariants } from "@/components/ui/button";
import { Card as CardPrimitive } from "@/components/ui/card";

/* ---------- Page header ---------- */

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-pretty text-2xl font-semibold tracking-tight text-foreground">
          {title}
        </h1>
        {subtitle ? (
          <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
            {subtitle}
          </p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex flex-wrap items-center gap-3">{actions}</div>
      ) : null}
    </header>
  );
}

/* ---------- Cards ---------- */

export function Card({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <CardPrimitive
      /* The app composes its own padding inside cards, so nova's
       * --card-spacing is collapsed; hairline border, no ring. */
      className={cn(
        "[--card-spacing:0px] border border-border shadow-sm ring-0",
        className,
      )}
    >
      {children}
    </CardPrimitive>
  );
}

export function CardHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border px-5 py-4">
      <div className="min-w-0">
        <h2 className="text-sm font-semibold tracking-tight text-foreground">
          {title}
        </h2>
        {description ? (
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex shrink-0 items-center gap-2">{actions}</div>
      ) : null}
    </div>
  );
}

/* ---------- Stat card (dashboard KPI) ---------- */

export function StatCard({
  label,
  value,
  denominator,
  hint,
  tone = "teal",
}: {
  label: string;
  value: string;
  denominator?: string;
  hint?: string;
  tone?: "teal" | "amber" | "rose" | "sky";
}) {
  const toneText: Record<string, string> = {
    teal: "text-primary",
    amber: "text-warning",
    rose: "text-destructive",
    sky: "text-info",
  };
  return (
    <Card className="px-4 py-4">
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p
        className={cn(
          "mt-2 text-2xl font-semibold tracking-tight tabular-nums",
          toneText[tone],
        )}
      >
        {value}
        {denominator ? (
          <span className="text-base font-normal text-muted-foreground">
            {" "}
            / {denominator}
          </span>
        ) : null}
      </p>
      {hint ? (
        <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </Card>
  );
}

/* ---------- Status / badge chips ---------- */

export type BadgeTone = "teal" | "amber" | "rose" | "sky" | "gray" | "mint";

type BadgeVariant = VariantProps<typeof badgeVariants>["variant"];

/* Tone → shadcn variant: teal/mint/rose map onto stock nova variants
 * (rose is nova's soft destructive chip); amber/sky/gray use the brand
 * status variants declared in badge.tsx. */
const TONE_VARIANT: Record<BadgeTone, BadgeVariant> = {
  teal: "default",
  mint: "secondary",
  gray: "neutral",
  rose: "destructive",
  amber: "warning",
  sky: "info",
};

export function Badge({
  children,
  tone = "gray",
}: {
  children: ReactNode;
  tone?: BadgeTone;
}) {
  return <BadgePrimitive variant={TONE_VARIANT[tone]}>{children}</BadgePrimitive>;
}

/* ---------- Buttons ---------- */

type ButtonVariant = VariantProps<typeof buttonVariants>["variant"];

/* Portal variant → shadcn variant, with brand deltas: solid destructive
 * (nova ships a soft one), teal text on ghost, white surface on outline,
 * and px-4 to hold the incumbent h-9 button footprint (size="lg"). */
const BUTTON_VARIANT: Record<
  "primary" | "secondary" | "ghost" | "danger",
  { variant: ButtonVariant; className: string }
> = {
  primary: {
    variant: "default",
    className: "px-4 hover:bg-primary/90",
  },
  secondary: {
    variant: "outline",
    className:
      "bg-card px-4 hover:border-primary/50 hover:bg-secondary/60 aria-expanded:bg-secondary/60 aria-expanded:text-secondary-foreground",
  },
  ghost: {
    variant: "ghost",
    className: "px-4 text-primary hover:bg-secondary/60 hover:text-primary",
  },
  danger: {
    variant: "destructive",
    className: "bg-destructive px-4 text-white hover:bg-destructive/90",
  },
};

export function Button({
  children,
  variant = "primary",
  onClick,
  type = "button",
  disabled = false,
  className = "",
}: {
  children: ReactNode;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  onClick?: () => void;
  type?: "button" | "submit";
  disabled?: boolean;
  className?: string;
}) {
  const mapped = BUTTON_VARIANT[variant];
  return (
    <ButtonPrimitive
      type={type}
      onClick={onClick}
      disabled={disabled}
      size="lg"
      variant={mapped.variant}
      className={cn(mapped.className, className)}
    >
      {children}
    </ButtonPrimitive>
  );
}

/* ---------- Filter bar ---------- */

export function FilterBar({ children }: { children: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-center gap-3 rounded-lg border border-border bg-card px-4 py-3 shadow-sm">
      {children}
    </div>
  );
}

export function FilterSelect({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: string[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
      {label}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-lg border border-input bg-card px-2.5 py-1.5 text-sm text-foreground transition-colors hover:border-primary/40"
      >
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </label>
  );
}

/* ---------- Empty state ---------- */

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-16 text-center">
      <p className="text-sm font-semibold text-foreground">{title}</p>
      {description ? (
        <p className="max-w-md text-xs leading-relaxed text-muted-foreground">
          {description}
        </p>
      ) : null}
      {action ? <div className="mt-3">{action}</div> : null}
    </div>
  );
}

/* ---------- Freshness note (data as-of) ---------- */

export function FreshnessNote({ asOf }: { asOf: string }) {
  return (
    <p className="text-xs text-muted-foreground">
      Data received through{" "}
      <span className="font-medium text-foreground">{asOf}</span> (EAT) ·
      recent activity may arrive late
    </p>
  );
}

/* ---------- Confirm dialog (destructive / irreversible actions) ---------- */

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  tone = "primary",
  busy = false,
  confirmDisabled = false,
  children,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description?: string;
  confirmLabel: string;
  tone?: "primary" | "danger";
  busy?: boolean;
  /** True when the embedded form is not submittable yet (e.g. a password
   * still failing policy) — the confirm button disables honestly instead
   * of silently doing nothing on click. */
  confirmDisabled?: boolean;
  /** Optional extra content between description and buttons (e.g. a textarea). */
  children?: ReactNode;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;
  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/30 p-4"
      onKeyDown={(e) => {
        if (e.key === "Escape") onCancel();
        if (e.key === "Enter" && !busy && !confirmDisabled) onConfirm();
      }}
    >
      <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-lg">
        <h2 className="text-base font-semibold text-foreground">{title}</h2>
        {description ? (
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            {description}
          </p>
        ) : null}
        {children}
        <div className="mt-6 flex justify-end gap-3">
          <Button variant="secondary" onClick={onCancel} disabled={busy}>
            Cancel
          </Button>
          <Button
            variant={tone === "danger" ? "danger" : "primary"}
            onClick={onConfirm}
            disabled={busy || confirmDisabled}
          >
            {busy ? "Working…" : confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
