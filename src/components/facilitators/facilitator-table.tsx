"use client";

/**
 * Facilitator roster table — search + community/status/language/provisioning
 * filters (walkthrough: "Facilitators" screen). Rows link to the facilitator
 * profile. Dense admin table per the shared design language.
 */
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  FilterBar,
  FilterSelect,
} from "@/components/ui";
import {
  COMMUNITIES,
  LANGUAGES,
  PROVISIONING_LABELS,
  STATUS_LABELS,
  fmtDate,
  languageName,
  sessionTotals,
  type Facilitator,
} from "@/lib/demo/facilitators";
import type { BadgeTone } from "@/components/ui";

const STATUS_TONES: Record<string, BadgeTone> = {
  Active: "mint",
  "On leave": "amber",
  Inactive: "gray",
};

const PROVISIONING_TONES: Record<string, BadgeTone> = {
  Provisioned: "teal",
  Pending: "amber",
  Suspended: "gray",
  Revoked: "rose",
};

const ALL_COMMUNITIES = "All communities";
const ALL_STATUSES = "All statuses";
const ALL_LANGUAGES = "All languages";
const ALL_PROVISIONING = "All provisioning";

export function FacilitatorTable({
  facilitators,
}: {
  facilitators: Facilitator[];
}) {
  const [query, setQuery] = useState("");
  const [community, setCommunity] = useState(ALL_COMMUNITIES);
  const [status, setStatus] = useState(ALL_STATUSES);
  const [language, setLanguage] = useState(ALL_LANGUAGES);
  const [provisioning, setProvisioning] = useState(ALL_PROVISIONING);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return facilitators.filter((f) => {
      const matchesQuery =
        q === "" ||
        f.facilitator_id.toLowerCase().includes(q) ||
        f.staff_reference.toLowerCase().includes(q) ||
        f.display_name.toLowerCase().includes(q);
      const matchesCommunity =
        community === ALL_COMMUNITIES ||
        COMMUNITIES.find((c) => c.name === community)?.community_id === f.community_id;
      const matchesStatus = status === ALL_STATUSES || STATUS_LABELS[f.status] === status;
      const matchesLanguage =
        language === ALL_LANGUAGES || f.languages.some((l) => languageName(l) === language);
      const matchesProvisioning =
        provisioning === ALL_PROVISIONING ||
        PROVISIONING_LABELS[f.provisioning] === provisioning;
      return (
        matchesQuery &&
        matchesCommunity &&
        matchesStatus &&
        matchesLanguage &&
        matchesProvisioning
      );
    });
  }, [facilitators, query, community, status, language, provisioning]);

  const hasFilters =
    query !== "" ||
    community !== ALL_COMMUNITIES ||
    status !== ALL_STATUSES ||
    language !== ALL_LANGUAGES ||
    provisioning !== ALL_PROVISIONING;

  const clearFilters = () => {
    setQuery("");
    setCommunity(ALL_COMMUNITIES);
    setStatus(ALL_STATUSES);
    setLanguage(ALL_LANGUAGES);
    setProvisioning(ALL_PROVISIONING);
  };

  return (
    <div>
      <FilterBar>
        <label className="flex items-center gap-2 text-xs font-medium text-muted">
          Search
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Facilitator ID, staff ref or name…"
            aria-label="Search facilitator ID, staff reference or name"
            className="w-56 rounded-lg border border-border bg-white px-2.5 py-1.5 text-sm text-teal-dark transition-colors placeholder:text-muted/70 hover:border-primary/40 focus-visible:border-primary"
          />
        </label>
        <FilterSelect
          label="Community"
          value={community}
          onChange={setCommunity}
          options={[ALL_COMMUNITIES, ...COMMUNITIES.map((c) => c.name)]}
        />
        <FilterSelect
          label="Status"
          value={status}
          onChange={setStatus}
          options={[ALL_STATUSES, "Active", "On leave", "Inactive"]}
        />
        <FilterSelect
          label="Language"
          value={language}
          onChange={setLanguage}
          options={[ALL_LANGUAGES, ...LANGUAGES.map((l) => l.name)]}
        />
        <FilterSelect
          label="Provisioning"
          value={provisioning}
          onChange={setProvisioning}
          options={[ALL_PROVISIONING, "Provisioned", "Pending", "Suspended", "Revoked"]}
        />
      </FilterBar>

      <Card className="overflow-hidden">
        {filtered.length === 0 ? (
          <EmptyState
            title="No facilitators match these filters"
            description="Adjust the search or filters. Pending or unknown values show as “—”, never zero."
            action={
              hasFilters ? (
                <Button variant="secondary" onClick={clearFilters}>
                  Clear filters
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="max-w-full overflow-x-auto">
            <table className="w-full min-w-[1120px] border-collapse text-left">
              <caption className="sr-only">
                Facilitator roster: assignments, languages, devices, sessions, login
                provisioning and status
              </caption>
              <thead className="table-head">
                <tr>
                  <th scope="col" className="table-cell text-left">Facilitator</th>
                  <th scope="col" className="table-cell text-left">Community</th>
                  <th scope="col" className="table-cell text-left">Assigned groups</th>
                  <th scope="col" className="table-cell text-left">Languages</th>
                  <th scope="col" className="table-cell text-left">Device</th>
                  <th scope="col" className="table-cell text-left">Sessions</th>
                  <th scope="col" className="table-cell text-left">Last login</th>
                  <th scope="col" className="table-cell text-left">Provisioning</th>
                  <th scope="col" className="table-cell text-left">Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((f) => {
                  const totals = sessionTotals(f);
                  const currentGroups = f.assignments.filter((a) => a.state === "current");
                  return (
                    <tr key={f.facilitator_id} className="table-row">
                      <td className="table-cell relative w-56">
                        <Link
                          href={`/facilitators/${f.facilitator_id}`}
                          className="after:absolute after:inset-0 after:content-['']"
                        >
                          <span className="font-semibold text-teal">{f.facilitator_id}</span>
                          <span className="block text-xs text-muted">
                            {f.display_name} · {f.staff_reference}
                          </span>
                        </Link>
                      </td>
                      <td className="table-cell">
                        {
                          COMMUNITIES.find((c) => c.community_id === f.community_id)
                            ?.name ?? f.community_id
                        }
                      </td>
                      <td className="table-cell text-xs">
                        {currentGroups.length > 0 ? (
                          currentGroups.map((a) => (
                            <span key={a.assignment_id} className="mr-1 inline-block">
                              <Badge tone="gray">{a.group_id}</Badge>
                            </span>
                          ))
                        ) : (
                          <span className="text-muted">— groups handed over</span>
                        )}
                      </td>
                      <td className="table-cell text-xs">
                        {f.languages.map((l) => languageName(l)).join(", ")}
                      </td>
                      <td className="table-cell">
                        {f.device ? (
                          f.device.device_id
                        ) : (
                          <span className="text-muted">
                            —{" "}
                            <span className="text-xs">
                              ({f.device_history.length > 0
                                ? `transferred to ${f.device_history[0].to}`
                                : "not assigned"})
                            </span>
                          </span>
                        )}
                      </td>
                      <td className="table-cell">
                        <span className="font-medium">{totals.delivered}</span>
                        <span className="text-muted"> / {totals.planned}</span>
                      </td>
                      <td className="table-cell">{f.last_login ? fmtDate(f.last_login) : "—"}</td>
                      <td className="table-cell">
                        <Badge tone={PROVISIONING_TONES[PROVISIONING_LABELS[f.provisioning]]}>
                          {PROVISIONING_LABELS[f.provisioning]}
                        </Badge>
                      </td>
                      <td className="table-cell">
                        <Badge tone={STATUS_TONES[STATUS_LABELS[f.status]]}>
                          {STATUS_LABELS[f.status]}
                        </Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <p className="border-t border-border/70 px-4 py-3 text-xs text-muted">
          Showing {filtered.length} of {facilitators.length} facilitators · Click a
          facilitator to view assigned groups and sessions.
        </p>
      </Card>
    </div>
  );
}
