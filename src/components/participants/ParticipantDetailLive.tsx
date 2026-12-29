"use client";

/**
 * Participant profile — LIVE view (GET /admin/participants/{participant_code}).
 *
 * Field mapping demo ↔ live (demo Participant detail → ParticipantDetail):
 *   code                → participant.participant_code
 *   groupId             → cohort.group_code / cohort.cohort_name
 *   audience            → cohort.audience
 *   community           → community.community_code / display_name (nullable)
 *   languageId          → participant.preferred_language
 *   status              → participant.active
 *   ivrPhone / consent  → participant.ivr_opt_in + ivr_consent_at_utc
 *   sessions / quiz / game history → NOT in the live API (§04 privacy:
 *   per-participant learning exposure is deliberately absent) — honest
 *   placeholders instead of demo rows.
 */
import Link from "next/link";
import { Badge, Card, CardHeader, PageHeader } from "@/components/ui";
import { RequiresEndpointCard } from "@/components/devices/LiveDevicesTable";
import { getParticipant, type ParticipantDetail } from "@/lib/api";
import { getParticipantProfile, languageLabel } from "@/lib/demo/participants";
import { DemoRecordFallback } from "@/components/data/demo-fallback";
import { LiveSection } from "@/components/data/live-section";
import { useLiveResource } from "@/components/data/use-live-resource";
import { DetailSkeleton } from "@/components/data/skeleton";
import { formatUtcDateTime, titleCase } from "@/components/data/format";

export function ParticipantDetailLive({
  participantCode,
}: {
  participantCode: string;
}) {
  const resource = useLiveResource<ParticipantDetail>(() =>
    getParticipant(participantCode),
  );

  return (
    <LiveSection
      resource={resource}
      label="participant"
      listHref="/participants"
      notFoundCode={participantCode}
      skeleton={<DetailSkeleton />}
      renderLive={(detail) => <ParticipantDetailLiveContent detail={detail} />}
      renderDemo={() => <ParticipantDemoRecord code={participantCode} />}
    />
  );
}

/** Fetch-failure fallback: the demo registry record for this participant code. */
function ParticipantDemoRecord({ code }: { code: string }) {
  const profile = getParticipantProfile(code);
  if (!profile) return null;
  const p = profile.participant;
  return (
    <DemoRecordFallback
      code={code}
      title="participant"
      rows={[
        { label: "Participant code", value: p.code },
        { label: "Group", value: p.groupId },
        { label: "Audience", value: p.audience },
        { label: "Community", value: p.community },
        { label: "Preferred language", value: languageLabel(p.languageId) },
        { label: "Status", value: p.status },
        { label: "IVR consent", value: p.consent.status },
      ]}
    />
  );
}

function ProfileRow({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-2 px-5 py-2.5">
      <dt className="text-xs font-medium uppercase tracking-wide text-muted">
        {label}
      </dt>
      <dd className="text-right text-sm text-teal-dark">{children}</dd>
    </div>
  );
}

function ParticipantDetailLiveContent({ detail }: { detail: ParticipantDetail }) {
  const { participant, cohort, community } = detail;

  return (
    <>
      <nav
        aria-label="Breadcrumb"
        className="mb-3 flex items-center gap-2 text-xs text-muted"
      >
        <Link
          href="/participants"
          className="font-medium text-teal transition-colors hover:text-teal"
        >
          Participants
        </Link>
        <span aria-hidden="true">/</span>
        <span className="font-mono">{participant.participant_code}</span>
      </nav>

      <PageHeader
        title={`Participant ${participant.participant_code}`}
        subtitle="Coded profile — registration, PIN credentials and IVR consent are deliberately separate concerns (admin brief §04)."
        actions={
          participant.active ? (
            <Badge tone="mint">Active</Badge>
          ) : (
            <Badge tone="gray">Inactive</Badge>
          )
        }
      />

      <p className="mb-3 text-sm text-muted">
        {cohort.cohort_name} ({cohort.group_code}) · audience {cohort.audience}
        {community ? ` · ${community.display_name} (${community.community_code})` : ""}
      </p>

      <p className="mb-6 text-xs text-muted-foreground">
        Live API · the participant API exposes only code, cohort, language,
        active state and IVR consent — never surrogate ids or phone hashes.
      </p>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <CardHeader
              title="Coded profile"
              description="Everything the live roster stores about this participant."
            />
            <dl className="divide-y divide-border/70">
              <ProfileRow label="Participant code">
                <span className="font-mono text-xs">
                  {participant.participant_code}
                </span>
              </ProfileRow>
              <ProfileRow label="Cohort">
                {community ? (
                  <Link
                    href={`/communities/${community.community_code}`}
                    className="text-teal hover:underline"
                  >
                    {cohort.group_code} · {cohort.cohort_name}
                  </Link>
                ) : (
                  `${cohort.group_code} · ${cohort.cohort_name}`
                )}
              </ProfileRow>
              <ProfileRow label="Audience">
                <Badge tone="mint">{cohort.audience}</Badge>
              </ProfileRow>
              <ProfileRow label="Community">
                {community ? (
                  <Link
                    href={`/communities/${community.community_code}`}
                    className="text-teal hover:underline"
                  >
                    {community.display_name}
                  </Link>
                ) : (
                  "—"
                )}
              </ProfileRow>
              <ProfileRow label="Preferred language">
                {titleCase(participant.preferred_language)}
              </ProfileRow>
              <ProfileRow label="Status">
                {participant.active ? (
                  <Badge tone="mint">Active</Badge>
                ) : (
                  <Badge tone="gray">Inactive</Badge>
                )}
              </ProfileRow>
              <ProfileRow label="IVR opt-in">
                {participant.ivr_opt_in ? (
                  <Badge tone="teal">Opted in</Badge>
                ) : (
                  <Badge tone="gray">Not opted in</Badge>
                )}
              </ProfileRow>
              <ProfileRow label="IVR consent recorded at">
                {participant.ivr_consent_at_utc ? (
                  formatUtcDateTime(participant.ivr_consent_at_utc)
                ) : (
                  <span className="text-muted">
                    — (consent is never assumed from registration)
                  </span>
                )}
              </ProfileRow>
            </dl>
          </Card>

          <RequiresEndpointCard
            title="Learning history"
            description="Session attendance, module completion, quiz and game participation for this participant."
            endpoint="the analytics endpoints — per-participant learning data is deliberately not exposed by the roster API"
          />
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader
              title="Consent & credentials"
              description="Registration, PIN provisioning and IVR consent are separate audited workflows."
            />
            <div className="space-y-3 px-5 py-4">
              <p className="text-sm text-teal-dark">
                IVR consent:{" "}
                {participant.ivr_opt_in
                  ? `recorded ${formatUtcDateTime(participant.ivr_consent_at_utc)}`
                  : "not recorded — the participant has not opted in"}
              </p>
              <p className="text-xs text-muted">
                Consent can be withdrawn at any time and is never assumed from
                registration or PIN provisioning. The consent audit trail is
                maintained by the IVR service — not exposed by this API yet.
              </p>
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Data minimisation"
              description="Why this profile is deliberately sparse."
            />
            <div className="space-y-3 px-5 py-4">
              <p className="text-xs leading-relaxed text-muted">
                The admin API exposes only the coded roster facts shown here.
                Phone numbers are stored as masked hashes, and surrogate
                identifiers never leave the sync service — an admin viewing
                this page cannot learn more than the delivery programme
                needs.
              </p>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
