"use client";

/**
 * Navigation rail (client island): brand block with the real WFP + SND
 * lockups and the Live/Demo data indicator, grouped nav with active state
 * (mint pill + 2px teal inset bar), section labels, and a staff chip showing
 * the REAL identity from GET /auth/me (session context) with sign-out and
 * MFA self-enrollment. The desktop rail collapses to an icon rail — the
 * preference is persisted to localStorage and only ever applies at the lg+
 * breakpoint, so mobile never sees a collapsed rail (uniti pattern). In a
 * live session the alerts badge is the real open-alert count from
 * GET /admin/alerts. Mobile gets a top bar that opens the same rail in a
 * Sheet. Suspense-wrapped by AppShell so route prerendering never blocks.
 */

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { LucideIcon } from "lucide-react";
import {
  BadgeCheck,
  BellDot,
  BookOpen,
  ChartColumn,
  ChevronDownIcon,
  FileDown,
  GraduationCap,
  KeyRound,
  Languages,
  LayoutDashboard,
  LifeBuoy,
  LogOutIcon,
  MenuIcon,
  PanelLeftClose,
  PanelLeftOpen,
  PhoneCall,
  ShieldCheck,
  TabletSmartphone,
  Users,
  UsersRound,
} from "lucide-react";
import { cn } from "cn";
import { useSyncExternalStore } from "react";
import { Button as ButtonPrimitive } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MfaEnrollSheet } from "@/components/shell/MfaEnrollSheet";
import { DEMO_MODE, getAlerts } from "@/lib/api";
import {
  initialsFromEmail,
  isLiveSession,
  roleLabel,
  signOut,
  useSession,
} from "@/lib/auth/session";

type NavItem = { href: string; label: string; icon: LucideIcon };
type NavGroup = { group: string; items: NavItem[] };

const NAV: NavGroup[] = [
  {
    group: "Delivery & learning",
    items: [
      { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { href: "/communities", label: "Communities & groups", icon: UsersRound },
      { href: "/participants", label: "Participants", icon: Users },
      { href: "/facilitators", label: "Facilitators", icon: GraduationCap },
    ],
  },
  {
    group: "Content & languages",
    items: [
      { href: "/content", label: "Course content", icon: BookOpen },
      { href: "/languages", label: "Languages", icon: Languages },
      { href: "/support", label: "Support contacts", icon: LifeBuoy },
    ],
  },
  {
    group: "Operations",
    items: [
      { href: "/devices", label: "Devices & sync", icon: TabletSmartphone },
      { href: "/ivr", label: "IVR tracking", icon: PhoneCall },
      { href: "/alerts", label: "Alerts", icon: BellDot },
    ],
  },
  {
    group: "Insight & governance",
    items: [
      { href: "/analytics", label: "Learning analytics", icon: ChartColumn },
      { href: "/reports", label: "Reports & exports", icon: FileDown },
      { href: "/administration", label: "Administration", icon: ShieldCheck },
    ],
  },
];

/** Demo fixture clock shown in the rail footer in demo mode (matches the
 * data as-of); live sessions show the real current date instead. */
const DEMO_DATE = "28 Dec 2026 · EAT";

const COLLAPSE_KEY = "wfp-snd-rail-collapsed";
const COLLAPSE_EVENT = "wfp-snd-rail-collapse";

function subscribeRail(callback: () => void) {
  window.addEventListener(COLLAPSE_EVENT, callback);
  window.addEventListener("storage", callback);
  const mq = window.matchMedia("(min-width: 1024px)");
  mq.addEventListener("change", callback);
  return () => {
    window.removeEventListener(COLLAPSE_EVENT, callback);
    window.removeEventListener("storage", callback);
    mq.removeEventListener("change", callback);
  };
}

/** Collapsed preference — persisted to localStorage and observed via
 * useSyncExternalStore, but only applied at the lg+ breakpoint so the
 * mobile sheet always renders the full rail. */
function useCollapsed(): [boolean, (next: boolean) => void] {
  const collapsed = useSyncExternalStore(
    subscribeRail,
    () => window.localStorage.getItem(COLLAPSE_KEY) === "1",
    () => false,
  );
  const desktop = useSyncExternalStore(
    subscribeRail,
    () => window.matchMedia("(min-width: 1024px)").matches,
    () => true,
  );
  const toggle = (next: boolean) => {
    window.localStorage.setItem(COLLAPSE_KEY, next ? "1" : "0");
    window.dispatchEvent(new Event(COLLAPSE_EVENT));
  };
  return [collapsed && desktop, toggle];
}

/** Live/Demo indicator: live = a configured API base AND a stored JWT.
 * Everything else renders the deterministic demo fixtures. Wording follows
 * the walkthrough rail: "Project admin • Demo data". */
/** dark=true renders the variant for the dark rail/sheet; the mobile top
 * bar keeps the light variant. */
function DataModeBadge({ dark = false }: { dark?: boolean }) {
  if (isLiveSession()) {
    return (
      <span
        className={cn(
          "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-medium",
          dark
            ? "bg-white/10 text-mint"
            : "bg-secondary text-secondary-foreground",
        )}
      >
        <span aria-hidden className="size-1.5 rounded-full bg-mint" />
        Live
      </span>
    );
  }
  return (
    <span
      className={cn(
        "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium",
        dark ? "bg-amber-400/15 text-amber-300" : "bg-warning-soft text-warning",
      )}
    >
      Demo
    </span>
  );
}

/** Footer date: the real clock (EAT) when live, the demo as-of otherwise. */
function RailFooterDate() {
  if (!isLiveSession()) {
    return (
      <p className="px-2 pb-1.5 text-[11px] text-mint/50">
        {DEMO_DATE}
      </p>
    );
  }
  const today = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Africa/Nairobi",
  }).format(new Date());
  return (
    <p className="px-2 pb-1.5 text-[11px] text-mint/50">
      {today} · EAT
    </p>
  );
}

/** Brand block — the official WFP + SND lockups side by side (the design's
 * brand strip), with the internal-administration caption. Collapsed mode
 * keeps just the WFP emblem centered. */
function BrandBlock({ collapsed = false }: { collapsed?: boolean }) {
  if (collapsed) {
    return (
      <div className="flex h-16 shrink-0 items-center justify-center border-b border-white/10 px-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/brand/wfp-white.png"
          alt="World Food Programme"
          className="h-9 w-auto"
        />
      </div>
    );
  }
  return (
    <div className="shrink-0 px-3 pt-3">
      {/* Logo plate: the WFP emblem is brand-locked to light surfaces, so
       * the lockups sit on a white plate inside the dark rail — the plate
       * is the brand strip, no caption text. */}
      <div className="flex items-center justify-center rounded-xl bg-white px-3 py-2.5 shadow-sm">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/brand/wfp-logo.png"
          alt="World Food Programme"
          className="h-10 w-auto"
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/brand/snd-logo.png"
          alt="Strategies for Northern Development"
          className="ml-3 h-7 w-auto"
        />
      </div>
      <div className="mt-2 flex justify-end">
        <DataModeBadge dark />
      </div>
    </div>
  );
}

function StaffChip({ collapsed = false }: { collapsed?: boolean }) {
  const router = useRouter();
  const { user, refresh } = useSession();
  const [mfaOpen, setMfaOpen] = useState(false);
  const initials = initialsFromEmail(user.email);
  const role = roleLabel(user.role);

  /** Sign-out: token cleared first, best-effort server logout fired, then
   * the redirect — never blocked by a dead backend. */
  const handleSignOut = (): void => {
    signOut();
    router.replace("/sign-in");
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          className={cn(
            "flex items-center gap-2.5 rounded-lg p-2 text-left transition-colors outline-none hover:bg-white/10 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 data-[state=open]:bg-white/10",
            collapsed ? "w-full justify-center" : "w-full",
          )}
          title={collapsed ? `${user.email} · ${role}` : undefined}
        >
          <span
            aria-hidden
            className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-xs font-semibold text-primary-foreground"
          >
            {initials}
          </span>
          {!collapsed && (
            <span className="min-w-0 flex-1 leading-tight">
              <span
                className="block truncate text-sm font-medium text-white"
                title={user.email}
              >
                {user.email}
              </span>
              <span className="block text-[11px] text-mint/60">
                {role}
              </span>
            </span>
          )}
          {!collapsed && (
            <ChevronDownIcon className="size-4 shrink-0 text-mint/60 transition-transform" />
          )}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" side="top">
          <DropdownMenuLabel>
            <span className="block truncate">{user.email}</span>
            <span className="block text-[11px] font-normal text-muted-foreground">
              {role}
            </span>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            {user.mfa_enabled ? (
              <DropdownMenuItem disabled>
                <BadgeCheck />
                Multi-factor enabled
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem onSelect={() => setMfaOpen(true)}>
                <ShieldCheck />
                Set up multi-factor…
              </DropdownMenuItem>
            )}
            <DropdownMenuItem
              onSelect={() => router.push("/administration#settings")}
            >
              <KeyRound />
              Change password…
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={handleSignOut}>
              <LogOutIcon />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      <MfaEnrollSheet
        open={mfaOpen}
        onOpenChange={setMfaOpen}
        onEnabled={refresh}
      />
    </>
  );
}

/** Live alerts count — replaces the demo badge numbers in a live session so
 * the rail never shows a fabricated count next to real pages. */
function useLiveOpenAlerts(): number | undefined {
  const [open, setOpen] = useState<number | undefined>(undefined);
  useEffect(() => {
    if (DEMO_MODE || !isLiveSession()) return;
    let cancelled = false;
    getAlerts("open")
      .then((rows) => {
        if (!cancelled) setOpen(rows.length);
      })
      .catch(() => {
        /* the rail badge is best-effort; the alerts page owns the error state */
      });
    return () => {
      cancelled = true;
    };
  }, []);
  return open;
}

function RailContent({
  badges,
  collapsed = false,
  onToggleCollapsed,
  onNavigate,
}: {
  badges: Record<string, number>;
  collapsed?: boolean;
  onToggleCollapsed?: (next: boolean) => void;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const live = isLiveSession();
  const liveAlerts = useLiveOpenAlerts();

  const alertCount = live ? liveAlerts : badges["/alerts"];

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <BrandBlock collapsed={collapsed} />
      <nav className="min-h-0 flex-1 overflow-y-auto px-3 py-4" aria-label="Main">
        <div className="flex flex-col gap-5">
          {NAV.map((group) => (
            <div key={group.group} className="flex flex-col">
              {!collapsed && (
                <p className="mb-1.5 px-3 text-[11px] font-medium uppercase tracking-wider text-mint/55">
                  {group.group}
                </p>
              )}
              <ul className={cn("flex flex-col gap-0.5", collapsed && "px-0")}>
                {group.items.map((item) => {
                  const active = pathname.startsWith(item.href);
                  const count = item.href === "/alerts" ? alertCount : live ? undefined : badges[item.href];
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={onNavigate}
                        aria-current={active ? "page" : undefined}
                        title={collapsed ? item.label : undefined}
                        className={cn(
                          "flex h-9 items-center rounded-lg text-sm transition-colors",
                          collapsed
                            ? "relative justify-center px-0"
                            : "gap-2.5 px-3",
                          active
                            ? "bg-white/10 font-medium text-white shadow-[inset_2px_0_0_0_#e7f1ec]"
                            : "text-mint/75 hover:bg-white/10 hover:text-white",
                        )}
                      >
                        <item.icon className="size-4 shrink-0" />
                        {!collapsed && (
                          <span className="flex-1 truncate">{item.label}</span>
                        )}
                        {count ? (
                          <span
                            className={cn(
                              "shrink-0 rounded-full bg-destructive px-1.5 text-[10px] font-semibold leading-4 text-primary-foreground tabular-nums",
                              collapsed && "absolute right-3 top-1.5 px-1",
                            )}
                          >
                            {count}
                          </span>
                        ) : null}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </nav>
      <div className="shrink-0 border-t border-white/10 p-3">
        <div className="mb-2 flex items-center justify-between gap-2">
          {!collapsed && <RailFooterDate />}
          {onToggleCollapsed ? (
            <button
              type="button"
              onClick={() => onToggleCollapsed(!collapsed)}
              aria-label={collapsed ? "Expand navigation" : "Collapse navigation"}
              aria-pressed={collapsed}
              className={cn(
                "grid size-8 place-items-center rounded-lg text-mint/60 transition-colors hover:bg-white/10 hover:text-white focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50",
                collapsed && "mx-auto",
              )}
            >
              {collapsed ? (
                <PanelLeftOpen className="size-4" />
              ) : (
                <PanelLeftClose className="size-4" />
              )}
            </button>
          ) : null}
        </div>
        {!collapsed && (
          <p className="px-2 pb-1.5 text-[11px] text-mint/50">
            Internal staff only
          </p>
        )}
        <StaffChip collapsed={collapsed} />
      </div>
    </div>
  );
}

/** Desktop rail — sticky, full viewport height, pathname-aware; collapses
 * to a 72px icon rail when the persisted (lg-gated) preference is on. */
export function NavRail({ badges }: { badges: Record<string, number> }) {
  const [collapsed, toggleCollapsed] = useCollapsed();
  return (
    <aside
      className={cn(
        "sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-white/10 bg-teal-deep transition-[width] duration-200 lg:flex",
        collapsed ? "w-[4.5rem]" : "w-64",
      )}
    >
      <RailContent
        badges={badges}
        collapsed={collapsed}
        onToggleCollapsed={toggleCollapsed}
      />
    </aside>
  );
}

/** Mobile top bar — same content via a left Sheet (always expanded). */
export function MobileNav({ badges }: { badges: Record<string, number> }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 border-b border-border bg-card/90 px-4 backdrop-blur lg:hidden">
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <ButtonPrimitive
            variant="ghost"
            size="icon"
            aria-label="Open navigation"
            className="-ms-2 text-foreground hover:bg-secondary/60 hover:text-foreground"
          >
            <MenuIcon />
          </ButtonPrimitive>
        </SheetTrigger>
        <SheetContent
          side="left"
          showCloseButton={false}
          className="gap-0 border-white/10 bg-teal-deep data-[side=left]:w-72 data-[side=left]:sm:max-w-none"
        >
          <SheetTitle className="sr-only">Site navigation</SheetTitle>
          <SheetDescription className="sr-only">
            Move between the admin sections.
          </SheetDescription>
          <RailContent badges={badges} onNavigate={() => setOpen(false)} />
        </SheetContent>
      </Sheet>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/brand/wfp-logo.png"
        alt="World Food Programme"
        className="h-6 w-auto"
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/brand/snd-logo.png"
        alt="Strategies for Northern Development"
        className="h-3.5 w-auto"
      />
      <DataModeBadge />
    </div>
  );
}

/** Static skeleton shown while the client rail streams in. */
export function NavRailFallback() {
  return (
    <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-white/10 bg-teal-deep lg:flex">
      <BrandBlock />
      <div className="flex min-h-0 flex-1 flex-col gap-6 px-3 py-4" aria-hidden>
        {[0, 1, 2, 3].map((group) => (
          <div key={group} className="flex flex-col gap-1">
            <Skeleton className="mx-3 h-3 w-24 bg-white/15" />
            {[0, 1, 2].map((item) => (
              <Skeleton key={item} className="h-9 w-full bg-white/10" />
            ))}
          </div>
        ))}
      </div>
    </aside>
  );
}
