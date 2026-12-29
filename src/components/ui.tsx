/**
 * Shared UI primitives for the admin portal (Operate mode: scanability,
 * consistency, real usage scene). One look, every screen — see
 * WFP_Samburu_Admin_Portal_UI_UX_Walkthrough.pdf.
 */
import type { ReactNode } from "react";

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
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-teal-dark">
          {title}
        </h1>
        {subtitle ? (
          <p className="mt-1 max-w-2xl text-sm text-muted">{subtitle}</p>
        ) : null}
      </div>
      {actions ? <div className="flex items-center gap-3">{actions}</div> : null}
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
    <section
      className={`rounded-xl border border-border bg-white shadow-[0_1px_2px_rgba(36,59,53,0.05)] ${className}`}
    >
      {children}
    </section>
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
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border/70 px-5 py-4">
      <div>
        <h2 className="text-sm font-semibold text-teal-dark">{title}</h2>
        {description ? (
          <p className="mt-0.5 text-xs text-muted">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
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
    teal: "text-teal",
    amber: "text-amber",
    rose: "text-rose",
    sky: "text-sky",
  };
  return (
    <Card className="px-5 py-4">
      <p className="text-xs font-medium uppercase tracking-wide text-muted">
        {label}
      </p>
      <p className={`mt-2 text-2xl font-semibold ${toneText[tone]}`}>
        {value}
        {denominator ? (
          <span className="text-base font-normal text-muted">
            {" "}
            / {denominator}
          </span>
        ) : null}
      </p>
      {hint ? <p className="mt-1 text-xs text-muted">{hint}</p> : null}
    </Card>
  );
}

/* ---------- Status / badge chips ---------- */

export type BadgeTone = "teal" | "amber" | "rose" | "sky" | "gray" | "mint";

export function Badge({
  children,
  tone = "gray",
}: {
  children: ReactNode;
  tone?: BadgeTone;
}) {
  const tones: Record<BadgeTone, string> = {
    teal: "bg-teal text-white",
    amber: "bg-amber-soft text-amber",
    rose: "bg-rose-soft text-rose",
    sky: "bg-sky-soft text-sky",
    gray: "bg-offwhite text-muted border border-border",
    mint: "bg-mint text-teal",
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

/* ---------- Buttons ---------- */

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
  const variants: Record<string, string> = {
    primary: "bg-teal text-white hover:bg-teal-deep",
    secondary:
      "bg-white text-teal border border-border hover:border-teal hover:bg-mint-soft",
    ghost: "bg-transparent text-teal hover:bg-mint-soft",
    danger: "bg-rose text-white hover:brightness-90",
  };
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${className}`}
    >
      {children}
    </button>
  );
}

/* ---------- Filter bar ---------- */

export function FilterBar({ children }: { children: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-border bg-white px-4 py-3">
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
    <label className="flex items-center gap-2 text-xs font-medium text-muted">
      {label}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-lg border border-border bg-white px-2.5 py-1.5 text-sm text-teal-dark"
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
      <p className="text-sm font-semibold text-teal-dark">{title}</p>
      {description ? (
        <p className="max-w-md text-xs text-muted">{description}</p>
      ) : null}
      {action ? <div className="mt-3">{action}</div> : null}
    </div>
  );
}

/* ---------- Freshness note (data as-of) ---------- */

export function FreshnessNote({ asOf }: { asOf: string }) {
  return (
    <p className="text-xs text-muted">
      Data received through{" "}
      <span className="font-medium text-teal-dark">{asOf}</span> (EAT) ·
      offline tablets may hold unsynced records
    </p>
  );
}
