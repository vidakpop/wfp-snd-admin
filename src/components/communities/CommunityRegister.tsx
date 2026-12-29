"use client";

/**
 * Community register (walkthrough "Communities and groups"): search by
 * community ID or name, filter by status and location, export the filtered
 * list, and archive — never delete — a community with confirmation.
 * Server pages derive the rows from src/lib/demo/communities.ts.
 */
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  Badge,
  Card,
  EmptyState,
  FilterBar,
  FilterSelect,
  FreshnessNote,
} from "@/components/ui";
import { ConfirmDialog } from "@/components/communities/ConfirmDialog";
import {
  languageName,
  formatDate,
  type CommunityRegisterRow,
} from "@/lib/demo/communities";

const ALL_STATUSES = "All statuses";
const ALL_SUBCOUNTIES = "All subcounties";

type EffectiveRow = CommunityRegisterRow & {
  effectiveStatus: "active" | "archived";
};

const csvCell = (value: string): string => `"${value.replace(/"/g, '""')}"`;

export function CommunityRegister({
  rows,
  subcounties,
  asOf,
}: {
  rows: CommunityRegisterRow[];
  subcounties: string[];
  asOf: string;
}) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState(ALL_STATUSES);
  const [subcountyFilter, setSubcountyFilter] = useState(ALL_SUBCOUNTIES);
  const [archivedIds, setArchivedIds] = useState<string[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [pendingArchive, setPendingArchive] = useState<CommunityRegisterRow | null>(
    null,
  );

  const effectiveRows: EffectiveRow[] = useMemo(
    () =>
      rows.map((row) => ({
        ...row,
        effectiveStatus: archivedIds.includes(row.community.community_id)
          ? ("archived" as const)
          : row.community.status,
      })),
    [rows, archivedIds],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return effectiveRows.filter((row) => {
      const { community } = row;
      if (
        q &&
        !community.community_id.toLowerCase().includes(q) &&
        !community.display_name.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (
        statusFilter !== ALL_STATUSES &&
        row.effectiveStatus !== statusFilter.toLowerCase()
      ) {
        return false;
      }
      if (subcountyFilter !== ALL_SUBCOUNTIES && community.subcounty !== subcountyFilter) {
        return false;
      }
      return true;
    });
  }, [effectiveRows, query, statusFilter, subcountyFilter]);

  const exportList = () => {
    const header = [
      "Community ID",
      "Display name",
      "County",
      "Subcounty",
      "Ward",
      "Status",
      "Default language",
      "Cohorts",
      "Active cohorts",
      "Devices assigned",
      "Devices received this period",
      "Support contact",
      "Notes",
    ];
    const lines = [
      `# WFP SND — community register (demo data) · data received through ${asOf}`,
      "# No personal names or phone numbers are included in this export.",
      header.map(csvCell).join(","),
      ...filtered.map((row) =>
        [
          row.community.community_id,
          row.community.display_name,
          row.community.county,
          row.community.subcounty,
          row.community.ward,
          row.effectiveStatus,
          languageName(row.community.default_language),
          String(row.groupCount),
          String(row.activeGroupCount),
          String(row.deviceCount),
          String(row.devicesReceived),
          row.supportContact
            ? `${row.supportContact.contact_id} — ${row.supportContact.role}`
            : "—",
          row.community.notes,
        ]
          .map(csvCell)
          .join(","),
      ),
    ];
    const blob = new Blob([lines.join("\n")], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "wfp-snd-communities-2026-12-28.csv";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    setNotice(
      `Exported ${filtered.length} communities to wfp-snd-communities-2026-12-28.csv — no personal contact data included.`,
    );
  };

  const confirmArchive = () => {
    if (!pendingArchive) return;
    const id = pendingArchive.community.community_id;
    setArchivedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    setNotice(
      `${id} archived — cohorts, device assignments and reporting history are preserved. The community can no longer receive new assignments.`,
    );
    setPendingArchive(null);
  };

  return (
    <>
      <FilterBar>
        <label className="flex items-center gap-2 text-xs font-medium text-muted">
          Search
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Community ID or name…"
            aria-label="Search by community ID or name"
            className="w-56 rounded-lg border border-border bg-white px-2.5 py-1.5 text-sm text-teal-dark transition-colors placeholder:text-muted/70 hover:border-primary/40 focus-visible:border-primary"
          />
        </label>
        <FilterSelect
          label="Status"
          options={[ALL_STATUSES, "Active", "Archived"]}
          value={statusFilter}
          onChange={setStatusFilter}
        />
        <FilterSelect
          label="Subcounty"
          options={[ALL_SUBCOUNTIES, ...subcounties]}
          value={subcountyFilter}
          onChange={setSubcountyFilter}
        />
        <div className="ml-auto">
          <button
            type="button"
            onClick={exportList}
            title="Export the filtered register as CSV — inherits the current filters"
            className="inline-flex items-center gap-2 rounded-lg border border-border bg-white px-4 py-1.5 text-sm font-medium text-teal transition-colors hover:border-teal hover:bg-mint-soft"
          >
            Export list
          </button>
        </div>
      </FilterBar>

      {notice ? (
        <p
          role="status"
          className="mb-4 rounded-lg border border-border bg-mint-soft px-4 py-2.5 text-xs text-teal-dark"
        >
          {notice}
        </p>
      ) : null}

      <Card>
        <div className="max-w-full overflow-x-auto">
          <table className="w-full min-w-[1080px]">
            <caption className="sr-only">
              Community register. Search by community ID or name; filter by
              status and subcounty. Select a community to view cohorts and
              device assignments.
            </caption>
            <thead className="table-head">
              <tr>
                <th scope="col" className="px-4 py-3 text-left">Community</th>
                <th scope="col" className="px-4 py-3 text-left">Location</th>
                <th scope="col" className="px-4 py-3 text-left">Cohorts</th>
                <th scope="col" className="px-4 py-3 text-left">Devices</th>
                <th scope="col" className="px-4 py-3 text-left">Language</th>
                <th scope="col" className="px-4 py-3 text-left">Support contact</th>
                <th scope="col" className="px-4 py-3 text-left">Sync coverage</th>
                <th scope="col" className="px-4 py-3 text-left">Status</th>
                <th scope="col" className="px-4 py-3 text-left">Notes</th>
                <th scope="col" className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((row) => {
                const { community } = row;
                const isArchived = row.effectiveStatus === "archived";
                const syncTone =
                  row.devicesReceived === row.deviceCount ? "text-teal-dark" : "text-amber";
                return (
                  <tr key={community.community_id} className="table-row">
                    <td className="table-cell">
                      <Link
                        href={`/communities/${community.community_id}`}
                        className="font-medium text-teal hover:underline"
                      >
                        {community.display_name}
                      </Link>
                      <p className="font-mono text-xs text-muted">
                        {community.community_id}
                      </p>
                    </td>
                    <td className="table-cell">
                      <p>
                        {community.subcounty} · {community.ward}
                      </p>
                      <p className="text-xs text-muted">{community.county} County</p>
                    </td>
                    <td className="table-cell">
                      <p>{row.groupCount}</p>
                      <p className="text-xs text-muted">
                        {row.activeGroupCount} active
                        {row.archivedGroupCount > 0
                          ? ` · ${row.archivedGroupCount} archived`
                          : ""}
                        {row.plannedGroupCount > 0
                          ? ` · ${row.plannedGroupCount} planned`
                          : ""}
                      </p>
                    </td>
                    <td className="table-cell">
                      <p>{row.deviceCount}</p>
                      <p className="text-xs text-muted">
                        {row.facilitatorCount} facilitator
                        {row.facilitatorCount === 1 ? "" : "s"}
                      </p>
                    </td>
                    <td className="table-cell">
                      {languageName(community.default_language)}
                    </td>
                    <td className="table-cell">
                      {row.supportContact ? (
                        <>
                          <p className="text-xs text-teal-dark">
                            {row.supportContact.role}
                          </p>
                          <p className="text-xs text-muted">
                            {row.supportContact.contact_id} ·{" "}
                            {row.supportContact.phone_masked}
                          </p>
                        </>
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                    </td>
                    <td className={`table-cell tabular-nums ${syncTone}`}>
                      <span
                        title={`${row.devicesReceived} of ${row.deviceCount} assigned devices received this period`}
                      >
                        {row.deviceCount > 0
                          ? `${row.devicesReceived} / ${row.deviceCount}`
                          : "—"}
                      </span>
                    </td>
                    <td className="table-cell">
                      {isArchived ? (
                        <Badge tone="gray">Archived</Badge>
                      ) : (
                        <Badge tone="mint">Active</Badge>
                      )}
                    </td>
                    <td className="table-cell max-w-[13rem]">
                      <p className="truncate text-xs text-muted" title={community.notes}>
                        {community.notes}
                      </p>
                    </td>
                    <td className="table-cell text-right">
                      <span className="inline-flex items-center gap-3">
                        <Link
                          href={`/communities/${community.community_id}`}
                          className="text-sm font-medium text-teal hover:underline"
                        >
                          View
                        </Link>
                        {isArchived ? (
                          <span className="text-xs text-muted" title="Archived — history preserved">
                            Archived{" "}
                            {community.archived_on
                              ? formatDate(community.archived_on)
                              : "(demo)"}
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setPendingArchive(row)}
                            className="text-sm font-medium text-rose hover:underline"
                          >
                            Archive
                          </button>
                        )}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 ? (
          <EmptyState
            title="No communities match the current filters"
            description="Adjust the search term, status or subcounty filter. The register always shows the full list by default."
          />
        ) : null}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 px-5 py-3">
          <p className="text-xs text-muted">
            Showing {filtered.length} of {effectiveRows.length} communities ·
            Select a community to view cohorts, facilitators and device
            assignments
          </p>
          <FreshnessNote asOf={asOf} />
        </div>
      </Card>

      <ConfirmDialog
        open={pendingArchive !== null}
        title={`Archive ${pendingArchive?.community.display_name ?? ""}?`}
        body={
          <>
            <p>
              {pendingArchive?.community.community_id} has{" "}
              {pendingArchive?.groupCount ?? 0} cohort
              {(pendingArchive?.groupCount ?? 0) === 1 ? "" : "s"} and{" "}
              {pendingArchive?.deviceCount ?? 0} assigned device
              {(pendingArchive?.deviceCount ?? 0) === 1 ? "" : "s"} with
              reporting history.
            </p>
            <p className="mt-2">
              Archiving preserves every cohort, assignment and synced metric.
              Communities with programme history are never deleted — archived
              communities cannot receive new cohorts or device assignments.
            </p>
          </>
        }
        confirmLabel="Archive community"
        onConfirm={confirmArchive}
        onCancel={() => setPendingArchive(null)}
      />
    </>
  );
}
