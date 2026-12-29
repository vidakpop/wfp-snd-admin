"use client";

/**
 * Participant register — filterable coded roster table with de-identified
 * CSV export, template download and a stage-single-participant dialog.
 * Interactive because filters/search/dialog state live here; the data
 * arrives as typed props from the server page.
 */
import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  FilterBar,
  FilterSelect,
} from "@/components/ui";
import { downloadText } from "@/components/participants/download";
import {
  buildRegisterCsv,
  buildTemplateCsv,
  COMMUNITIES,
  createStagedParticipant,
  GROUPS,
  LANGUAGE_OPTIONS,
  languageLabel,
  activityHint,
  activityLabel,
  type LanguageId,
  type Participant,
  type ParticipantStatus,
} from "@/lib/demo/participants";

const CODE_PATTERN = /^GRP-SMBC-(MIL|HUSB|PBW)-\d{2}-P\d{2,3}$/;

const AUDIENCE_OPTIONS = ["All audiences", "MIL", "HUSBAND", "PBW"];
const STATUS_OPTIONS = ["All statuses", "Active", "Inactive"];

export function ParticipantRegisterTable({
  participants,
}: {
  participants: Participant[];
}) {
  const [search, setSearch] = useState("");
  const [audience, setAudience] = useState(AUDIENCE_OPTIONS[0]);
  const [community, setCommunity] = useState("All communities");
  const [language, setLanguage] = useState("All languages");
  const [status, setStatus] = useState(STATUS_OPTIONS[0]);
  const [staged, setStaged] = useState<Participant[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);

  const all = useMemo(
    () => [...staged, ...participants],
    [staged, participants],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return all.filter((p) => {
      if (q !== "" && !p.code.toLowerCase().includes(q)) return false;
      if (audience !== AUDIENCE_OPTIONS[0] && p.audience !== audience) return false;
      if (community !== "All communities" && p.community !== community) return false;
      if (language !== "All languages" && languageLabel(p.languageId) !== language)
        return false;
      const statusValue = status.toLowerCase() as ParticipantStatus;
      if (status !== STATUS_OPTIONS[0] && p.status !== statusValue) return false;
      return true;
    });
  }, [all, search, audience, community, language, status]);

  const stagedCodes = useMemo(() => new Set(staged.map((p) => p.code)), [staged]);

  return (
    <>
      <FilterBar>
        <label className="flex items-center gap-2 text-xs font-medium text-muted">
          Search
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Participant code…"
            aria-label="Search participant code"
            className="w-56 rounded-lg border border-border bg-white px-2.5 py-1.5 text-sm text-teal-dark transition-colors placeholder:text-muted/70 hover:border-primary/40 focus-visible:border-primary"
          />
        </label>
        <FilterSelect
          label="Audience"
          options={AUDIENCE_OPTIONS}
          value={audience}
          onChange={setAudience}
        />
        <FilterSelect
          label="Community"
          options={["All communities", ...COMMUNITIES]}
          value={community}
          onChange={setCommunity}
        />
        <FilterSelect
          label="Language"
          options={[
            "All languages",
            ...LANGUAGE_OPTIONS.map((l) => l.label),
          ]}
          value={language}
          onChange={setLanguage}
        />
        <FilterSelect
          label="Status"
          options={STATUS_OPTIONS}
          value={status}
          onChange={setStatus}
        />
        <span className="ml-auto flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            onClick={() =>
              downloadText(
                "participant_register_deidentified.csv",
                buildRegisterCsv(filtered),
              )
            }
          >
            Export
          </Button>
          <span
            title="CSV template with required and optional roster columns"
            className="inline-flex"
          >
            <Button
              variant="secondary"
              onClick={() =>
                downloadText(
                  "participant_upload_template.csv",
                  buildTemplateCsv(),
                )
              }
            >
              Download template
            </Button>
          </span>
          <Button variant="primary" onClick={() => setDialogOpen(true)}>
            Add participant
          </Button>
        </span>
      </FilterBar>

      <Card>
        <CardHeader
          title="Coded roster"
          description="Demo roster — select a participant code to open the profile and history. Export is authorised internal use; de-identified WFP metrics are exported separately."
          actions={
            <span className="text-xs text-muted">
              {filtered.length} shown · {all.length} registered
            </span>
          }
        />
        {filtered.length === 0 ? (
          <EmptyState
            title="No participants match the current filters"
            description="Adjust the search or filters, or add a participant to the register."
          />
        ) : (
          <div className="max-w-full overflow-x-auto">
            <table className="w-full min-w-[820px]">
              <thead className="table-head">
                <tr>
                  <th scope="col" className="px-4 py-2.5 text-left">Code</th>
                  <th scope="col" className="px-4 py-2.5 text-left">Group</th>
                  <th scope="col" className="px-4 py-2.5 text-left">Audience</th>
                  <th scope="col" className="px-4 py-2.5 text-left">Language</th>
                  <th scope="col" className="px-4 py-2.5 text-left">Status</th>
                  <th scope="col" className="px-4 py-2.5 text-left">Last activity</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => (
                  <tr key={p.code} className="table-row">
                    <td className="table-cell whitespace-nowrap">
                      <Link
                        href={`/participants/${p.code}`}
                        className="font-medium text-teal hover:underline"
                      >
                        {p.code}
                      </Link>
                      {stagedCodes.has(p.code) ? (
                        <span className="ml-2 rounded-full bg-sky-soft px-2 py-0.5 text-[11px] font-medium text-sky">
                          Added this session
                        </span>
                      ) : null}
                    </td>
                    <td className="table-cell whitespace-nowrap text-muted">{p.groupId}</td>
                    <td className="table-cell">{p.audience}</td>
                    <td className="table-cell">
                      {LANGUAGE_OPTIONS.find((l) => l.id === p.languageId)?.label ?? p.languageId}
                    </td>
                    <td className="table-cell">
                      {p.status === "active" ? (
                        <Badge tone="mint">Active</Badge>
                      ) : (
                        <Badge tone="gray">Inactive</Badge>
                      )}
                    </td>
                    <td className="table-cell" title={activityHint(p.lastActivityDay)}>
                      {p.lastActivityDay === null ? (
                        <span className="text-muted">{activityLabel(null)}</span>
                      ) : (
                        activityLabel(p.lastActivityDay)
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="border-t border-border/70 px-5 py-3 text-xs text-muted">
          Codes only — names are never stored; phones are masked and restricted.
          Registration and PIN credentials are separate from IVR consent.
        </p>
      </Card>

      {dialogOpen ? (
        <AddParticipantDialog
          existingCodes={new Set(all.map((p) => p.code))}
          onClose={() => setDialogOpen(false)}
          onStage={(participant) => {
            setStaged((prev) => [participant, ...prev]);
            setDialogOpen(false);
          }}
        />
      ) : null}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Add participant — staged record pending roster commit                */
/* ------------------------------------------------------------------ */

function AddParticipantDialog({
  existingCodes,
  onClose,
  onStage,
}: {
  existingCodes: ReadonlySet<string>;
  onClose: () => void;
  onStage: (participant: Participant) => void;
}) {
  const [code, setCode] = useState("");
  const [community, setCommunity] = useState<string>(COMMUNITIES[0]);
  const [groupId, setGroupId] = useState("");
  const [languageId, setLanguageId] = useState<LanguageId>("samburu");
  const [status, setStatus] = useState<ParticipantStatus>("active");
  const [ivrPhone, setIvrPhone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const communityGroups = GROUPS.filter((g) => g.community === community);
  const selectedGroup = GROUPS.find((g) => g.id === groupId);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = code.trim();
    if (!CODE_PATTERN.test(trimmed)) {
      setError("Use the code pattern GRP-SMBC-<AUD>-NN-PNN (e.g. GRP-SMBC-PBW-03-P13).");
      return;
    }
    if (existingCodes.has(trimmed)) {
      setError("This code already exists in the register — codes are unique stable identifiers.");
      return;
    }
    if (!selectedGroup) {
      setError("Select a group from the configuration.");
      return;
    }
    onStage(
      createStagedParticipant({
        participantCode: trimmed,
        groupId: selectedGroup.id,
        languageId,
        status,
        ivrPhone,
      }),
    );
  };

  const fieldClass =
    "rounded-lg border border-border bg-white px-2.5 py-1.5 text-sm text-teal-dark";

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-teal-dark/30 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Add participant"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-xl border border-border bg-white shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <CardHeader
          title="Add participant"
          description="Single records are staged here; production commits them through the audited, transactional roster API."
        />
        <form onSubmit={submit} className="space-y-4 px-5 py-4">
          <label className="block text-xs font-medium text-muted">
            Participant code
            <input
              value={code}
              onChange={(e) => {
                setCode(e.target.value);
                setError(null);
              }}
              placeholder="GRP-SMBC-PBW-03-P13"
              className={`mt-1 w-full ${fieldClass}`}
            />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-xs font-medium text-muted">
              Community
              <select
                value={community}
                onChange={(e) => {
                  setCommunity(e.target.value);
                  setGroupId("");
                }}
                className={`mt-1 w-full ${fieldClass}`}
              >
                {COMMUNITIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </label>
            <label className="block text-xs font-medium text-muted">
              Group
              <select
                value={groupId}
                onChange={(e) => setGroupId(e.target.value)}
                className={`mt-1 w-full ${fieldClass}`}
              >
                <option value="">Select a group…</option>
                {communityGroups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.id} · {g.audience}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <label className="block text-xs font-medium text-muted">
              Audience
              <input
                readOnly
                value={selectedGroup?.audience ?? "—"}
                aria-label="Audience (derived from group)"
                className={`mt-1 w-full ${fieldClass} bg-offwhite`}
              />
            </label>
            <label className="block text-xs font-medium text-muted">
              Preferred language
              <select
                value={languageId}
                onChange={(e) => setLanguageId(e.target.value as LanguageId)}
                className={`mt-1 w-full ${fieldClass}`}
              >
                {LANGUAGE_OPTIONS.map((l) => (
                  <option key={l.id} value={l.id}>{l.label}</option>
                ))}
              </select>
            </label>
            <label className="block text-xs font-medium text-muted">
              Status
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ParticipantStatus)}
                className={`mt-1 w-full ${fieldClass}`}
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </label>
          </div>
          <label className="flex items-center gap-2 text-xs font-medium text-muted">
            <input
              type="checkbox"
              checked={ivrPhone}
              onChange={(e) => setIvrPhone(e.target.checked)}
              className="h-4 w-4 rounded border-border accent-teal"
            />
            Participant-approved IVR phone provided (stored masked; consent is
            recorded separately)
          </label>
          {error ? <p className="text-xs text-rose">{error}</p> : null}
          <p className="text-xs text-muted">
            Demo: the staged record lives in this session only — PIN is not
            issued here and no device sync is queued.
          </p>
          <div className="flex justify-end gap-2 border-t border-border/70 pt-4">
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Stage participant
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
