"use client";

/**
 * Audit log — LIVE paginated trail (GET /admin/audit?limit&offset,
 * newest first; both admin roles may read it). One page is 25 rows with
 * Newer/Older pager buttons; the pager only uses what the server
 * returned (a short page means the trail's end — there is no total-count
 * endpoint, so none is invented). Every value is rendered from the row:
 * humanized action labels with the raw code as fallback, the target, and
 * the detail object as readable "Key: value" pairs.
 */
import { useState } from "react";
import { Badge, Button, Card, CardHeader, EmptyState } from "@/components/ui";
import type { BadgeTone } from "@/components/ui";
import { useLiveResource } from "@/components/data/use-live-resource";
import { TableSkeleton } from "@/components/data/skeleton";
import {
  formatEatDateTime,
  orDash,
  titleCase,
} from "@/components/data/format";
import { LoadErrorBanner } from "@/components/administration/LoadErrorBanner";
import { getAuditLog, type AuditEntry } from "@/lib/api";
import { roleLabel } from "@/lib/auth/session";
import { AUDIT_RETENTION_NOTE } from "@/lib/demo/administration";

/** One page of the trail (backend caps limit at 200; 25 keeps rows
 * readable and pager steps honest). */
const PAGE_LIMIT = 25;

/**
 * Humanized labels for the backend's stable action codes (open set —
 * codes are never renamed server-side). An unknown code falls back to
 * the raw code: never a guess, never a blank.
 */
const ACTION_LABELS: Record<string, string> = {
  LOGIN_SUCCESS: "Signed in",
  LOGIN_FAILED: "Failed sign-in",
  LOGOUT: "Signed out",
  PASSWORD_CHANGED: "Changed password",
  MFA_ENROLLED: "Enrolled in multi-factor",
  MFA_VERIFIED: "Verified a multi-factor code",
  STAFF_CREATED: "Created staff account",
  STAFF_ROLE_CHANGED: "Changed a staff role",
  STAFF_SUSPENDED: "Suspended a staff account",
  STAFF_REACTIVATED: "Reactivated a staff account",
  COMMUNITY_CREATED: "Created a community",
  COMMUNITY_PATCHED: "Edited a community",
  DEVICE_ASSIGNED: "Assigned a device",
  DEVICE_REVOKED: "Revoked a device",
  DEVICE_RESTORED: "Restored a device",
  BULK_IMPORT: "Bulk import",
  EXPORT_GENERATED: "Generated an export",
  ALERT_ACKNOWLEDGED: "Acknowledged an alert",
  ALERT_RESOLVED: "Resolved an alert",
};

const ACTION_TONES: Record<string, BadgeTone> = {
  LOGIN_SUCCESS: "gray",
  LOGIN_FAILED: "rose",
  LOGOUT: "gray",
  PASSWORD_CHANGED: "teal",
  MFA_ENROLLED: "teal",
  MFA_VERIFIED: "teal",
  STAFF_CREATED: "amber",
  STAFF_ROLE_CHANGED: "amber",
  STAFF_SUSPENDED: "rose",
  STAFF_REACTIVATED: "mint",
  COMMUNITY_CREATED: "mint",
  COMMUNITY_PATCHED: "mint",
  DEVICE_ASSIGNED: "mint",
  DEVICE_REVOKED: "rose",
  DEVICE_RESTORED: "mint",
  BULK_IMPORT: "sky",
  EXPORT_GENERATED: "sky",
  ALERT_ACKNOWLEDGED: "mint",
  ALERT_RESOLVED: "mint",
};

const actionLabel = (code: string): string => ACTION_LABELS[code] ?? code;
const actionTone = (code: string): BadgeTone => ACTION_TONES[code] ?? "gray";

/** detail object → readable "Key: value" pairs (objects compacted). */
function detailText(detail: AuditEntry["detail"]): string | null {
  if (!detail) return null;
  const entries = Object.entries(detail);
  if (entries.length === 0) return null;
  return entries
    .map(([key, value]) => {
      const shown =
        value === null || value === undefined
          ? "—"
          : typeof value === "object"
            ? JSON.stringify(value)
            : String(value);
      return `${titleCase(key)}: ${shown}`;
    })
    .join(" · ");
}

export function AuditLiveCard() {
  const [offset, setOffset] = useState(0);
  const resource = useLiveResource<AuditEntry[]>(() =>
    getAuditLog(PAGE_LIMIT, offset),
  );

  // The fetcher closes over offset, so a page turn must reload the
  // resource (useLiveResource re-runs the latest fetcher).
  const goTo = (nextOffset: number) => {
    setOffset(nextOffset);
    resource.reload();
  };

  const rows = resource.phase === "live" ? resource.data : null;
  const atNewest = offset === 0;
  const atOldest = rows !== null && rows.length < PAGE_LIMIT;

  return (
    <Card>
      <CardHeader
        title="Audit log"
        description="Append-only trail: sign-ins, password and staff changes, imports, exports and alert actions — newest first."
        actions={
          <span className="text-xs text-muted">
            {rows && rows.length > 0
              ? `Rows ${offset + 1}–${offset + rows.length}`
              : "—"}
          </span>
        }
      />
      {resource.phase === "loading" ? (
        <div className="px-5 py-4">
          <TableSkeleton rows={6} cols={6} filterBar={false} />
        </div>
      ) : resource.phase === "error" && resource.error !== null ? (
        <div className="px-5 py-4">
          <LoadErrorBanner
            label="The audit log"
            error={resource.error}
            onRetry={resource.retry}
          />
        </div>
      ) : rows === null || rows.length === 0 ? (
        <EmptyState
          title={
            offset === 0
              ? "No activity recorded yet"
              : "No events on this page"
          }
          description={
            offset === 0
              ? "Sign-ins, password changes, staff changes and exports appear here as they happen."
              : "The trail ends before this page — step back to newer events."
          }
        />
      ) : (
        <div className="max-w-full overflow-x-auto">
          <table className="w-full min-w-[900px] text-left">
            <caption className="sr-only">
              Audit log: timestamp (EAT), actor, action, target and detail —
              newest first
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
                  Target
                </th>
                <th scope="col" className="table-head px-4 py-3">
                  Detail
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((entry) => (
                <tr key={entry.id} className="table-row">
                  <td className="table-cell whitespace-nowrap">
                    {formatEatDateTime(entry.occurred_at_utc)}
                  </td>
                  <td className="table-cell">
                    <p className="font-medium">{entry.actor_email}</p>
                    <p className="text-xs text-muted">
                      {roleLabel(entry.actor_role)}
                    </p>
                  </td>
                  <td className="table-cell">
                    <Badge tone={actionTone(entry.action)}>
                      {actionLabel(entry.action)}
                    </Badge>
                  </td>
                  <td className="table-cell">{orDash(entry.target)}</td>
                  <td className="table-cell text-muted">
                    {orDash(detailText(entry.detail))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 px-5 py-3">
        <p className="text-xs text-muted">{AUDIT_RETENTION_NOTE}</p>
        <span className="flex items-center gap-2">
          <Button
            variant="secondary"
            disabled={atNewest || resource.phase !== "live"}
            onClick={() => goTo(Math.max(offset - PAGE_LIMIT, 0))}
          >
            ← Newer
          </Button>
          <Button
            variant="secondary"
            disabled={atOldest || resource.phase !== "live"}
            onClick={() => goTo(offset + PAGE_LIMIT)}
          >
            Older →
          </Button>
        </span>
      </div>
    </Card>
  );
}
