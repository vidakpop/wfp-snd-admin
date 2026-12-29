"use client";

import { useMemo, useState } from "react";
import {
  Badge,
  Card,
  CardHeader,
  EmptyState,
  FilterBar,
  FilterSelect,
} from "@/components/ui";
import type { BadgeTone } from "@/components/ui";
import type {
  AuditActionType,
  AuditEvent,
} from "@/lib/demo/administration";

const ALL_ACTIONS = "All actions";
const ALL_ACTORS = "All actors";

/** Human-readable label per action type (§14 audit list). */
const ACTION_LABELS: Record<AuditActionType, string> = {
  import: "Import",
  edit: "Edit",
  "consent change": "Consent change",
  publish: "Publish",
  export: "Export",
  login: "Login",
  "privileged access": "Privileged access",
};

const ACTION_TONES: Record<AuditActionType, BadgeTone> = {
  import: "sky",
  edit: "mint",
  "consent change": "amber",
  publish: "teal",
  export: "sky",
  login: "gray",
  "privileged access": "amber",
};

/**
 * Audit log — timestamp, actor, action type, target entity and detail for
 * imports, edits, consent changes, publishes, exports, logins and
 * privileged access. Client component: filter controls only.
 */
export function AuditLogTable({
  events,
  retentionNote,
}: {
  events: AuditEvent[];
  retentionNote: string;
}) {
  const [action, setAction] = useState(ALL_ACTIONS);
  const [actor, setActor] = useState(ALL_ACTORS);

  const actionOptions = useMemo(() => {
    const seen = new Set<AuditActionType>();
    for (const event of events) seen.add(event.actionType);
    return [
      ALL_ACTIONS,
      ...Array.from(seen).map((type) => ACTION_LABELS[type]),
    ];
  }, [events]);

  const actorOptions = useMemo(
    () => [ALL_ACTORS, ...Array.from(new Set(events.map((e) => e.actor)))],
    [events],
  );

  const filtered = events.filter(
    (event) =>
      (action === ALL_ACTIONS || ACTION_LABELS[event.actionType] === action) &&
      (actor === ALL_ACTORS || event.actor === actor),
  );

  return (
    <Card>
      <CardHeader
        title="Audit log"
        description="Append-only trail: imports, edits, consent changes, publishes, exports, logins and privileged access — import history included."
      />
      <div className="px-5 py-4">
        <FilterBar>
          <FilterSelect
            label="Action"
            options={actionOptions}
            value={action}
            onChange={setAction}
          />
          <FilterSelect
            label="Actor"
            options={actorOptions}
            value={actor}
            onChange={setActor}
          />
          <p className="ml-auto text-xs text-muted">
            {filtered.length} / {events.length} events
          </p>
        </FilterBar>

        {filtered.length === 0 ? (
          <EmptyState
            title="No audit events match the selected filters"
            description="Adjust the action or actor filters to see audit events."
          />
        ) : (
          <div className="max-w-full overflow-x-auto">
            <table className="w-full text-left">
              <caption className="sr-only">
                Audit log: timestamp, actor, action type, target entity and
                detail
              </caption>
              <thead>
                <tr>
                  <th scope="col" className="table-head px-4 py-3">
                    Timestamp
                  </th>
                  <th scope="col" className="table-head px-4 py-3">
                    Actor
                  </th>
                  <th scope="col" className="table-head px-4 py-3">
                    Action
                  </th>
                  <th scope="col" className="table-head px-4 py-3">
                    Target entity
                  </th>
                  <th scope="col" className="table-head px-4 py-3">
                    Detail
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((event) => (
                  <tr key={event.id} className="table-row">
                    <td className="table-cell align-top whitespace-nowrap">
                      {event.timestamp}
                    </td>
                    <td className="table-cell align-top">
                      <p className="font-medium">{event.actor}</p>
                      <p className="text-xs text-muted">{event.actorRole}</p>
                    </td>
                    <td className="table-cell align-top">
                      <Badge tone={ACTION_TONES[event.actionType]}>
                        {ACTION_LABELS[event.actionType]}
                      </Badge>
                    </td>
                    <td className="table-cell align-top">{event.target}</td>
                    <td className="table-cell align-top text-muted">
                      {event.detail}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <p className="border-t border-border/70 px-5 py-3 text-xs text-muted">
        {retentionNote}
      </p>
    </Card>
  );
}
