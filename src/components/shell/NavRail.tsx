"use client";

/**
 * Navigation rail (client island): brand block with the Live/Demo data
 * indicator, grouped nav with active state (mint pill + 2px teal inset
 * bar), section labels, and a staff chip showing the REAL identity from
 * GET /auth/me (session context) with sign-out and MFA self-enrollment.
 * The desktop rail is a sticky aside; mobile gets a top bar that opens the
 * same content in a Sheet. Suspense-wrapped by AppShell so route
 * prerendering never blocks on URL data (Next 16).
 */

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import type { LucideIcon } from "lucide-react";
import {
  BadgeCheck,
  BellDot,
  BookOpen,
  ChartColumn,
  ChevronDownIcon,
  FileDown,
  GraduationCap,
  Languages,
  LayoutDashboard,
  LifeBuoy,
  LogOutIcon,
  MenuIcon,
  PhoneCall,
  ShieldCheck,
  TabletSmartphone,
  Users,
  UsersRound,
} from "lucide-react";
import { cn } from "cn";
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

/** Live/Demo indicator: live = a configured API base AND a stored JWT.
 * Everything else renders the deterministic demo fixtures. Wording follows
 * the walkthrough rail: "Project admin • Demo data". */
function DataModeBadge() {
  return isLiveSession() ? (
    <span className="ms-auto inline-flex shrink-0 items-center gap-1.5 rounded-full bg-secondary px-2 py-0.5 text-[10px] font-medium text-secondary-foreground">
      <span aria-hidden className="size-1.5 rounded-full bg-primary" />
      Project admin • Live data
    </span>
  ) : (
    <span className="ms-auto shrink-0 rounded-full bg-warning-soft px-2 py-0.5 text-[10px] font-medium text-warning">
      Project admin • Demo data
    </span>
  );
}

/** Footer date: the real clock (EAT) when live, the demo as-of otherwise. */
function RailFooterDate() {
  if (!isLiveSession()) {
    return (
      <p className="px-2 pb-1.5 text-[11px] text-muted-foreground">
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
    <p className="px-2 pb-1.5 text-[11px] text-muted-foreground">
      {today} · EAT
    </p>
  );
}

function BrandBlock() {
  return (
    <div className="flex h-16 shrink-0 items-center gap-3 border-b border-border px-5">
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary text-sm font-bold tracking-tight text-primary-foreground">
        WS
      </span>
      <div className="min-w-0 leading-tight">
        <p className="text-sm font-semibold tracking-tight text-foreground">
          WFP SND
        </p>
        <p className="text-[11px] text-muted-foreground">
          Internal administration
        </p>
      </div>
      <DataModeBadge />
    </div>
  );
}

function StaffChip() {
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
        <DropdownMenuTrigger className="flex w-full items-center gap-2.5 rounded-lg p-2 text-left transition-colors outline-none hover:bg-secondary/60 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 data-[state=open]:bg-secondary/60 data-[state=open]:[&_svg]:rotate-180">
          <span
            aria-hidden
            className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-xs font-semibold text-primary-foreground"
          >
            {initials}
          </span>
          <span className="min-w-0 flex-1 leading-tight">
            <span
              className="block truncate text-sm font-medium text-foreground"
              title={user.email}
            >
              {user.email}
            </span>
            <span className="block text-[11px] text-muted-foreground">
              {role}
            </span>
          </span>
          <ChevronDownIcon className="size-4 shrink-0 text-muted-foreground transition-transform" />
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

function RailContent({
  badges,
  onNavigate,
}: {
  badges: Record<string, number>;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  /* The badges passed in are computed from the demo registry (AppShell is a
   * server component and cannot read the browser session). In a live
   * session they would be demo numbers sitting next to live pages — the
   * exact mixing the data contract forbids — so they are suppressed until
   * they can be wired from live endpoints. */
  const live = isLiveSession();
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <BrandBlock />
      <nav className="min-h-0 flex-1 overflow-y-auto px-3 py-4">
        <div className="flex flex-col gap-5">
          {NAV.map((group) => (
            <div key={group.group} className="flex flex-col">
              <p className="mb-1.5 px-3 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                {group.group}
              </p>
              <ul className="flex flex-col gap-0.5">
                {group.items.map((item) => {
                  const active = pathname.startsWith(item.href);
                  const count = live ? undefined : badges[item.href];
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={onNavigate}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "flex h-9 items-center gap-2.5 rounded-lg px-3 text-sm transition-colors",
                          active
                            ? "bg-secondary font-medium text-secondary-foreground shadow-[inset_2px_0_0_0_var(--color-primary)]"
                            : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground",
                        )}
                      >
                        <item.icon className="size-4 shrink-0" />
                        <span className="flex-1 truncate">{item.label}</span>
                        {count ? (
                          <span className="shrink-0 rounded-full bg-destructive px-1.5 text-[10px] font-semibold leading-4 text-primary-foreground tabular-nums">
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
      <div className="shrink-0 border-t border-border p-3">
        <RailFooterDate />
        <p className="px-2 pb-1.5 text-[11px] text-muted-foreground">
          Internal staff only
        </p>
        <StaffChip />
      </div>
    </div>
  );
}

/** Desktop rail — sticky, full viewport height, pathname-aware. */
export function NavRail({ badges }: { badges: Record<string, number> }) {
  return (
    <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-border bg-card lg:flex">
      <RailContent badges={badges} />
    </aside>
  );
}

/** Mobile top bar — same content via a left Sheet. */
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
          className="gap-0 data-[side=left]:w-72 data-[side=left]:sm:max-w-none"
        >
          <SheetTitle className="sr-only">Site navigation</SheetTitle>
          <SheetDescription className="sr-only">
            Move between the admin sections.
          </SheetDescription>
          <RailContent badges={badges} onNavigate={() => setOpen(false)} />
        </SheetContent>
      </Sheet>
      <p className="text-sm font-semibold tracking-tight text-foreground">
        WFP SND
      </p>
      <DataModeBadge />
    </div>
  );
}

/** Static skeleton shown while the client rail streams in. */
export function NavRailFallback() {
  return (
    <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-border bg-card lg:flex">
      <BrandBlock />
      <div className="flex min-h-0 flex-1 flex-col gap-6 px-3 py-4" aria-hidden>
        {[0, 1, 2, 3].map((group) => (
          <div key={group} className="flex flex-col gap-1">
            <Skeleton className="mx-3 h-3 w-24 bg-accent" />
            {[0, 1, 2].map((item) => (
              <Skeleton key={item} className="h-9 w-full bg-accent/60" />
            ))}
          </div>
        ))}
      </div>
    </aside>
  );
}
