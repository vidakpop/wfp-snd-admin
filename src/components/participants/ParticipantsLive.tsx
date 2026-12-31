"use client";

/**
 * Participant register — LIVE view.
 *
 * Data: GET /admin/participants?cohort_code=&active=&limit=&offset= paged
 * at 50 rows per request (real server-side paging). The endpoint returns no
 * total count, so the current filter's pages are fetched until a short
 * page is seen (see getParticipantRegister) — giving exact counts and
 * within-filter search without guessing. Cohort filter options come from
 * GET /admin/cohorts; headline counts from GET /admin/overview.
 *
 * Field mapping demo ↔ live (demo Participant → ParticipantOut):
 *   code             → participant_code
 *   groupId          → cohort_code (cohort name/audience joined from /admin/cohorts)
 *   audience         → cohort.audience (derived, not stored on the participant)
 *   languageId       → preferred_language (raw language code)
 *   status           → active (boolean)
 *   ivrPhone/consent → ivr_opt_in + ivr_consent_at_utc
 *   lastActivityDay  → NOT in the live API (§04 privacy: no per-participant
 *                      activity exposure) — the "Last activity" column is
 *                      omitted rather than fabricated.
 */
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  FilterBar,
  FilterSelect,
} from "@/components/ui";
import { ParticipantRegisterTable } from "@/components/participants/ParticipantRegisterTable";
import {
  getParticipants,
  getRegisterSummary,
} from "@/lib/demo/participants";
import { RowActionsMenu } from "@/components/data/row-actions-menu";
import { EditParticipantDialog } from "@/components/participants/RosterWriteDialogs";
import {
  SortableTh,
  compareCells,
  type SortState,
} from "@/components/data/sortable-th";
import {
  deleteParticipant,
  getCohorts,
  getParticipantRegister,
  getProgrammeOverview,
  MAX_REGISTER_ROWS,
  type CohortListItem,
  type ParticipantOut,
  type ProgrammeOverview,
} from "@/lib/api";
import { LiveSection } from "@/components/data/live-section";
import { useLiveResource } from "@/components/data/use-live-resource";
import { useCanWrite } from "@/lib/auth/session";
import { TableSkeleton } from "@/components/data/skeleton";
import { formatUtcDateTime, titleCase } from "@/components/data/format";

const PAGE_SIZE = 50;

const ALL_COHORTS = "All cohorts";
const ALL_STATUSES = "All statuses";

interface ParticipantsLiveData {
  register: { rows: ParticipantOut[]; complete: boolean };
  cohorts: CohortListItem[];
  overview: ProgrammeOverview;
}

export function ParticipantsLive() {
  // The URL is the shareable face of the filter (bookmarks, refresh,
  // pasted links); React state stays the single owner the fetcher
  // closes over, so a navigation transition can never race a fetch.
  // Mount seeds state from the URL; afterwards the URL is a one-way
  // projection of state (router.replace — filter changes are view
  // state, not history steps, so Back leaves the register cleanly).
  const router = useRouter();
  const pathname = usePathname();

  const [cohortFilter, setCohortFilter] = useState(
    () => new URLSearchParams(window.location.search).get("cohort") ?? ALL_COHORTS,
  );
  const [statusFilter, setStatusFilter] = useState(
    () => new URLSearchParams(window.location.search).get("status") ?? ALL_STATUSES,
  );
  const [page, setPage] = useState(() =>
    Math.max(
      Number.parseInt(
        new URLSearchParams(window.location.search).get("page") ?? "1",
        10,
      ) || 1,
      1,
    ) - 1,
  );
  const [search, setSearch] = useState(
    () => new URLSearchParams(window.location.search).get("q") ?? "",
  );
  /** Debounced copy — the server-side q search refetches once typing
   *  settles, not on every keystroke. */
  const [debouncedSearch, setDebouncedSearch] = useState(search);
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  const fetcher = useCallback(
    () =>
      Promise.all([
        getParticipantRegister({
          cohortCode: cohortFilter === ALL_COHORTS ? undefined : cohortFilter,
          active:
            statusFilter === ALL_STATUSES
              ? undefined
              : statusFilter.toLowerCase() === "active",
          q: debouncedSearch.trim() || undefined,
        }),
        getCohorts(),
        getProgrammeOverview(),
      ]).then(([register, cohorts, overview]) => ({
        register,
        cohorts,
        overview,
      })),
    [cohortFilter, statusFilter, debouncedSearch],
  );

  const resource = useLiveResource<ParticipantsLiveData>(fetcher);

  // Mirror the current filter into the URL (replace, never push — the
  // filter is a view state, not a history step; defaults are omitted so
  // the clean register stays a clean URL).
  useEffect(() => {
    const params = new URLSearchParams();
    if (cohortFilter !== ALL_COHORTS) params.set("cohort", cohortFilter);
    if (statusFilter !== ALL_STATUSES) params.set("status", statusFilter);
    if (page > 0) params.set("page", String(page + 1));
    if (search.trim() !== "") params.set("q", search.trim());
    const qs = params.toString();
    router.replace(qs === "" ? pathname : `${pathname}?${qs}`, {
      scroll: false,
    });
  }, [cohortFilter, statusFilter, page, search, pathname, router]);

  // Filter changes re-run the server-side paging fetch (limit/offset) for
  // the new scope; the page index resets to the first page.
  const handleCohort = (value: string) => {
    setCohortFilter(value);
    setPage(0);
    resource.reload();
  };
  const handleStatus = (value: string) => {
    setStatusFilter(value);
    setPage(0);
    resource.reload();
  };

  return (
    <LiveSection
      resource={resource}
      label="participant register"
      listHref="/participants"
      skeleton={
        <>
          <div className="mb-4 h-20 w-full animate-pulse rounded-xl bg-muted" aria-hidden />
          <TableSkeleton rows={12} cols={6} />
        </>
      }
      renderLive={(data) => (
        <ParticipantsLiveContent
          data={data}
          reload={resource.reload}
          busy={resource.phase === "loading"}
          cohortFilter={cohortFilter}
          statusFilter={statusFilter}
          page={page}
          search={search}
          onPage={setPage}
          onSearch={setSearch}
          onCohort={handleCohort}
          onStatus={handleStatus}
        />
      )}
      renderDemo={() => <ParticipantsDemoFallback />}
    />
  );
}

/**
 * Fetch-failure fallback: the deterministic demo roster beneath the error
 * panel — chip stays "Demo data"; live and demo rows never mix.
 */
function ParticipantsDemoFallback() {
  const participants = getParticipants();
  const summary = getRegisterSummary(participants);
  return (
    <>
      <Card className="mb-4 px-5 py-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">
          Privacy &amp; access
        </p>
        <p className="mt-1.5 text-sm text-teal-dark">
          Participants are identified by code only — no names or phone
          numbers are stored. {summary.total} registered ·{" "}
          {summary.active} active · {summary.consentGranted} opted in to
          IVR.
        </p>
      </Card>

      <ParticipantRegisterTable participants={participants} />
    </>
  );
}

function ParticipantsLiveContent({
  data,
  reload,
  busy = false,
  cohortFilter,
  statusFilter,
  page,
  search,
  onPage,
  onSearch,
  onCohort,
  onStatus,
}: {
  data: ParticipantsLiveData;
  /** Re-run the live fetch after a roster write (edit dialog). */
  reload: () => void;
  /** Re-fetch in flight with the previous scope's rows still shown. */
  busy?: boolean;
  cohortFilter: string;
  statusFilter: string;
  page: number;
  search: string;
  onPage: (page: number) => void;
  onSearch: (search: string) => void;
  onCohort: (value: string) => void;
  onStatus: (value: string) => void;
}) {
  const cohortByCode = useMemo(
    () => new Map(data.cohorts.map((c) => [c.group_code, c])),
    [data.cohorts],
  );

  const scoped = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (q === "") return data.register.rows;
    return data.register.rows.filter(
      (p) =>
        p.participant_code.toLowerCase().includes(q) ||
        (p.display_name ?? "").toLowerCase().includes(q),
    );
  }, [data.register.rows, search]);

  /** Column sort — client-side over the search-scoped rows, applied
   * before the 50-row page slice. */
  const [sort, setSort] = useState<SortState>(null);
  const sorted = useMemo(() => {
    if (!sort) return scoped;
    const accessors: Record<
      string,
      (p: (typeof scoped)[number]) => string | number | null
    > = {
      code: (p) => p.participant_code,
      cohort: (p) => p.cohort_code,
      audience: (p) => cohortByCode.get(p.cohort_code)?.audience ?? "",
      language: (p) => p.preferred_language,
      status: (p) => (p.active ? "Active" : "Inactive"),
      consent: (p) => (p.ivr_opt_in ? "Opted in" : "Not opted in"),
    };
    const get = accessors[sort.key];
    if (!get) return scoped;
    return [...scoped].sort((a, b) => {
      const cmp = compareCells(get(a), get(b));
      return sort.dir === "asc" ? cmp : -cmp;
    });
  }, [scoped, sort, cohortByCode]);

  const totalPages = Math.max(Math.ceil(sorted.length / PAGE_SIZE), 1);
  const safePage = Math.min(page, totalPages - 1);
  const pageRows = sorted.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE);
  const firstRow = scoped.length === 0 ? 0 : safePage * PAGE_SIZE + 1;
  const lastRow = safePage * PAGE_SIZE + pageRows.length;

  const activeInScope = data.register.rows.filter((p) => p.active).length;
  const optedInScope = data.register.rows.filter((p) => p.ivr_opt_in).length;

  const scopeLabel =
    cohortFilter === ALL_COHORTS
      ? "all cohorts"
      : `cohort ${cohortFilter}`;

  return (
    <>
      <Card className="mb-4 px-5 py-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">
          Privacy &amp; access
        </p>
        <p className="mt-1.5 text-sm text-teal-dark">
          Participants are identified by code only — no names or phone numbers
          are stored, and no per-participant activity is tracked.{" "}
          {data.overview.participants.total} registered ·{" "}
          {data.overview.participants.active} active ·{" "}
          {data.overview.participants.ivr_opted_in} opted in to IVR.
        </p>
      </Card>

      <FilterBar>
        <label className="flex items-center gap-2 text-xs font-medium text-muted">
          Search
          <input
            type="search"
            value={search}
            onChange={(e) => {
              onSearch(e.target.value);
              onPage(0);
            }}
            placeholder="Search name or code…"
            aria-label="Search participant code within the current filter"
            className="w-56 rounded-lg border border-border bg-white px-2.5 py-1.5 text-sm text-teal-dark transition-colors placeholder:text-muted/70 hover:border-primary/40 focus-visible:border-primary"
          />
        </label>
        <FilterSelect
          label="Cohort"
          options={[ALL_COHORTS, ...data.cohorts.map((c) => c.group_code)]}
          value={cohortFilter}
          onChange={onCohort}
        />
        <FilterSelect
          label="Status"
          options={[ALL_STATUSES, "Active", "Inactive"]}
          value={statusFilter}
          onChange={onStatus}
        />
      </FilterBar>

      <Card
        className={
          busy
            ? "opacity-60 transition-opacity"
            : "transition-opacity"
        }
        aria-busy={busy}
      >
        <CardHeader
          title="Participant register"
          description={`Live register for ${scopeLabel} — select a participant to open the profile. Server-side paging at 50 rows per page.`}
          actions={
            <span className="text-xs text-muted">
              {busy ? "Refreshing the scope… · " : ""}
              {pageRows.length} shown ·{" "}
              {data.register.complete
                ? `${data.register.rows.length} in scope`
                : `${data.register.rows.length}+ in scope (paging cap reached)`}
            </span>
          }
        />
        {pageRows.length === 0 ? (
          <EmptyState
            title="No participants match the current filters"
            description={`Adjust the search or filters — the live register returned ${data.register.rows.length} rows for ${scopeLabel}.`}
          />
        ) : (
          <div className="max-w-full overflow-x-auto">
            <table className="w-full min-w-[820px]">
              <caption className="sr-only">
                Participant roster, 50 rows per page.
              </caption>
              <thead className="table-head">
                <tr>
                  <SortableTh label="Code" sortKey="code" sort={sort} onSort={setSort} className="py-2.5" />
                  <SortableTh label="Cohort" sortKey="cohort" sort={sort} onSort={setSort} className="py-2.5" />
                  <SortableTh label="Audience" sortKey="audience" sort={sort} onSort={setSort} className="py-2.5" />
                  <SortableTh label="Language" sortKey="language" sort={sort} onSort={setSort} className="py-2.5" />
                  <SortableTh label="Status" sortKey="status" sort={sort} onSort={setSort} className="py-2.5" />
                  <SortableTh label="IVR consent" sortKey="consent" sort={sort} onSort={setSort} className="py-2.5" />
                  <th scope="col" className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {pageRows.map((participant) => {
                  const cohort = cohortByCode.get(participant.cohort_code);
                  return (
                    <tr key={participant.participant_code} className="table-row">
                      <td className="table-cell whitespace-nowrap">
                        {participant.display_name ? (
                          <span className="block text-xs font-medium text-ink">
                            {participant.display_name}
                          </span>
                        ) : null}
                        <Link
                          href={`/participants/${participant.participant_code}`}
                          className="font-mono text-xs font-medium text-teal hover:underline"
                        >
                          {participant.participant_code}
                        </Link>
                      </td>
                      <td className="table-cell whitespace-nowrap">
                        <Link
                          href={`/groups/${participant.cohort_code}`}
                          className="font-mono text-xs font-medium text-teal hover:underline"
                        >
                          {participant.cohort_code}
                        </Link>
                        {cohort ? (
                          <span className="block text-xs text-muted">
                            {cohort.cohort_name}
                          </span>
                        ) : null}
                      </td>
                      <td className="table-cell">
                        {cohort ? (
                          <Badge tone="mint">{cohort.audience}</Badge>
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </td>
                      <td className="table-cell">
                        {titleCase(participant.preferred_language)}
                      </td>
                      <td className="table-cell">
                        {participant.active ? (
                          <Badge tone="mint">Active</Badge>
                        ) : (
                          <Badge tone="gray">Inactive</Badge>
                        )}
                      </td>
                      <td className="table-cell">
                        {participant.ivr_opt_in ? (
                          <span className="inline-flex flex-col">
                            <Badge tone="teal">Opted in</Badge>
                            <span
                              className="mt-1 text-xs text-muted"
                              title="IVR consent recorded at (UTC)"
                            >
                              {formatUtcDateTime(participant.ivr_consent_at_utc)}
                            </span>
                          </span>
                        ) : (
                          <Badge tone="gray">Not opted in</Badge>
                        )}
                      </td>
                      <td className="table-cell text-right">
                        <span className="inline-flex items-center gap-3">
                          <ParticipantEditButton
                            participant={participant}
                            onSaved={reload}
                          />
                          <RowActionsMenu
                            entityLabel="Participant"
                            code={participant.participant_code}
                            viewHref={`/participants/${participant.participant_code}`}
                            consequence={`This permanently removes the coded record ${participant.participant_code} from the roster. Previously synced session events keep their recorded codes.`}
                            action={() =>
                              deleteParticipant(participant.participant_code)
                            }
                          />
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 px-5 py-3">
          <p className="text-xs text-muted">
            Showing {firstRow}–{lastRow} of{" "}
            {data.register.complete
              ? scoped.length
              : `${scoped.length}+ (first ${MAX_REGISTER_ROWS})`}{" "}
            · {activeInScope} active · {optedInScope} with IVR consent in scope
            {search.trim() !== "" ? " · search applies within the current filter" : ""}
          </p>
          <p className="flex items-center gap-2 text-xs text-muted">
            <Button
              variant="secondary"
              disabled={safePage === 0}
              onClick={() => onPage(Math.max(safePage - 1, 0))}
            >
              ← Previous
            </Button>
            <span className="tabular-nums">
              Page {safePage + 1} of {totalPages}
            </span>
            <Button
              variant="secondary"
              disabled={safePage >= totalPages - 1}
              onClick={() => onPage(Math.min(safePage + 1, totalPages - 1))}
            >
              Next →
            </Button>
          </p>
        </div>
        <p className="border-t border-border/70 px-5 py-3 text-xs text-muted">
          Identified by code only · registration and PIN credentials are
          separate from IVR consent.
        </p>
      </Card>
    </>
  );
}



/** Write-gated edit affordance for one roster row — opens the
 * master-roster details dialog (name, language, status). */
function ParticipantEditButton({
  participant,
  onSaved,
}: {
  participant: ParticipantOut;
  onSaved: () => void;
}) {
  const canWrite = useCanWrite();
  const [open, setOpen] = useState(false);
  if (!canWrite) return null;
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-sm font-medium text-teal hover:underline"
      >
        Edit
      </button>
      {open ? (
        <EditParticipantDialog
          participant={participant}
          onClose={() => setOpen(false)}
          onSaved={() => {
            setOpen(false);
            onSaved();
          }}
        />
      ) : null}
    </>
  );
}
