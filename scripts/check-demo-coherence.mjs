#!/usr/bin/env node
/**
 * Demo-fixture coherence check (WFP-35 follow-up).
 *
 * Standalone, dependency-free assertions over src/lib/demo/*.ts:
 *  (a) every COM-/GRP-/TAB-SMB-/FAC- id referenced in any demo file exists in
 *      registry.ts (participant codes GRP-…-Pnn are reduced to their group).
 *      Skipped: comment lines; lines marked "allow-invalid-id" (intentional
 *      bad-id demo rows, e.g. the rejected roster imports); facilitator-import
 *      demo rows (staff_reference: …) which deliberately introduce not-yet-
 *      registered January-intake ids (FAC-010…);
 *  (b) no demo file other than registry.ts redefines community / group /
 *      device / facilitator records — entity-collection declarations must
 *      derive from the registry (.map/.filter over REGISTRY_* or registry
 *      imports). facilitators.ts keeps the facilitator roster stories (the
 *      registry roster itself was built from that file — documented source);
 *  (c) group → community pairs in fact rows match the registry mapping;
 *  (d) the headline KPIs are true sums of the feature fixtures:
 *        devices synced 17/20 · IVR 42 answered / 60 attempted ·
 *        participants reached 144/200 · modules completed 112/144 ·
 *        first-attempt accuracy 68% · group sessions 14 delivered / 25 planned.
 *
 * Run: node scripts/check-demo-coherence.mjs   (exit 0 = coherent)
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const DEMO_DIR = join(process.cwd(), "src", "lib", "demo");
const files = readdirSync(DEMO_DIR).filter((f) => f.endsWith(".ts"));
const src = Object.fromEntries(files.map((f) => [f, readFileSync(join(DEMO_DIR, f), "utf8")]));

const failures = [];
const passes = [];
const ok = (label) => passes.push(label);
const fail = (label, detail) => failures.push(`${label}${detail ? ` — ${detail}` : ""}`);

/* ---------------------------------------------------------- registry truth */

const reg = src["registry.ts"];
const uniq = (xs) => [...new Set(xs)];

const COMMUNITIES = uniq([...reg.matchAll(/\bCOM-[A-Z]{4}\b/g)].map((m) => m[0]));
const GROUPS = uniq([...reg.matchAll(/\bGRP-[A-Z]+-[A-Z]+-\d+\b/g)].map((m) => m[0]));
const DEVICES = uniq([...reg.matchAll(/\bTAB-SMB-[CH]-\d{3}\b/g)].map((m) => m[0]));
const FACILITATORS = uniq([...reg.matchAll(/\bFAC-\d{3}\b/g)].map((m) => m[0]));

ok(`registry defines ${COMMUNITIES.length} communities, ${GROUPS.length} groups, ${DEVICES.length} devices, ${FACILITATORS.length} facilitators`);
if (DEVICES.length !== 20) fail("fleet size", `registry has ${DEVICES.length} devices, want 20 (10 facilitator + 10 household)`);
if (GROUPS.length !== 13) fail("cohort count", `registry has ${GROUPS.length} groups, want 13 canonical cohorts`);

// registry community id → display name
const communityNameOf = new Map();
for (const m of reg.matchAll(/community_id: "(COM-[A-Z]{4})",\s*\n\s*display_name: "([^"]+)"/g)) {
  communityNameOf.set(m[1], m[2]);
}
if (communityNameOf.size < COMMUNITIES.length) {
  fail("registry parse", `only ${communityNameOf.size}/${COMMUNITIES.length} community names parsed`);
}

// registry group id → community id (GROUPS records: group_id then community_id)
const groupCommunity = new Map();
for (const m of reg.matchAll(/group_id: "(GRP-[A-Z]+-[A-Z]+-\d+)",\s*\n\s*community_id: "(COM-[A-Z]{4})"/g)) {
  groupCommunity.set(m[1], m[2]);
}
if (groupCommunity.size < GROUPS.length) {
  fail("registry parse", `only ${groupCommunity.size}/${GROUPS.length} group→community pairs parsed`);
}

/* ---------------------------------------------- (a) referenced ids exist */

const isComment = (line) => /^\s*(\/\/|\*|\/\*)/.test(line);
const markedInvalid = (lines, idx) =>
  lines.slice(Math.max(0, idx - 2), idx + 1).some((l) => l.includes("allow-invalid-id"));

for (const file of files) {
  if (file === "registry.ts") continue;
  const lines = src[file].split("\n");
  lines.forEach((line, idx) => {
    if (isComment(line)) return;
    if (markedInvalid(lines, idx)) return; // intentional bad-id demo rows
    if (line.includes("staff_reference:")) return; // facilitator-import demo rows (January intake ids)
    const check = (re, universe, kind) => {
      for (const m of line.matchAll(re)) {
        if (!universe.includes(m[0])) fail(`unknown ${kind}`, `${file}:${idx + 1} references ${m[0]}`);
      }
    };
    check(/\bCOM-[A-Z]{4}\b/g, COMMUNITIES, "community");
    check(/\bTAB-SMB-[CH]-\d{3}\b/g, DEVICES, "device");
    check(/\bFAC-\d{3}\b/g, FACILITATORS, "facilitator");
    for (const m of line.matchAll(/\bGRP-[A-Z]+(-[A-Z]+)*-\d+(-P\d+)?\b/g)) {
      const base = m[0].replace(/-P\d+$/, ""); // participant codes → their group
      if (!GROUPS.includes(base)) fail("unknown group", `${file}:${idx + 1} references ${base}`);
    }
  });
}
ok("(a) all referenced community/group/device/facilitator ids exist in registry.ts");

/* --------------------------------- (b) no redefined dimension records */

const ENTITY_COLLECTIONS = [
  "COMMUNITIES", "COHORTS", "GROUPS", "DEVICES", "FACILITATORS",
  "SUPPORT_COMMUNITIES", "SUPPORT_GROUPS",
];
for (const file of files) {
  if (file === "registry.ts") continue;
  const text = src[file];
  for (const m of text.matchAll(/export const ([A-Z_]+)[^=]*=\s*(.)/g)) {
    const name = m[1];
    if (!ENTITY_COLLECTIONS.includes(name)) continue;
    // facilitators.ts owns the facilitator roster stories (registry source).
    if (file === "facilitators.ts" && name === "FACILITATORS") continue;
    const decl = /export const [A-Z_]+[^=]*=\s*/.exec(text.slice(m.index, m.index + 400))[0];
    const rhs = text.slice(m.index + decl.length, m.index + decl.length + 120);
    const derives = /^\s*\[?\s*\.?\.?\.?\s*(REGISTRY_[A-Z]+|COMMUNITY_NAMES|COMMUNITIES|GROUPS|DEVICES|FACILITATORS)\b/.test(rhs) || /^\s*\w+\.(map|filter)/.test(rhs);
    if (!derives) {
      fail("redefined entity records", `${file} declares ${name} as a literal collection — dimension entities must derive from the registry`);
    }
  }
}
ok("(b) no demo file redefines community/group/device/facilitator records (collections derive from the registry)");

/* ------------------------------------- (c) group → community pairs agree */

for (const file of files) {
  if (file === "registry.ts") continue;
  const text = src[file];
  const lines = text.split("\n");
  lines.forEach((line, idx) => {
    if (isComment(line) || markedInvalid(lines, idx)) return;
    const gm = line.match(/\bgroup(?:Id)?\s*:\s*"(GRP-[A-Z]+-[A-Z]+-\d+)"/);
    if (!gm || !GROUPS.includes(gm[1])) return;
    const groupId = gm[1];
    const expectedCom = groupCommunity.get(groupId);
    if (!expectedCom) return;
    const want = communityNameOf.get(expectedCom);
    if (!want) return;
    // nearest community field in the surrounding record (±260 chars)
    const lineStart = text.slice(0, text.indexOf(line)).length;
    const window = text.slice(Math.max(0, lineStart - 260), lineStart + 260);
    const coms = [...window.matchAll(/community(?:Id)?\s*:\s*"([^"]+)"/g)];
    if (coms.length === 0) return; // row has no community field — nothing to contradict
    const gPos = window.indexOf(line.trim().slice(0, 20));
    const nearest = coms.reduce((best, c) =>
      Math.abs(c.index - gPos) < Math.abs(best.index - gPos) ? c : best, coms[0]);
    if (nearest[1] !== want) {
      fail("group→community mismatch", `${file}:${idx + 1} ${groupId} paired with "${nearest[1]}", registry says "${want}"`);
    }
  });
}
ok("(c) every group→community pair in demo fact rows matches the registry");

/* --------------------------------------------- (d) KPI truth assertions */

// IVR merged KPIs — replicate computeKpis (latest dialled attempt per code).
{
  const ivr = src["ivr.ts"];
  const atts = [];
  const attRe = /c(\d)Att\(\{ code: "([^"]+)", ordinal: (\d+), scheduledAt: "[^"]+"(?:, sentAt: "([^"]+)")?(?:, connectedAt: "[^"]+")?(?:, endedAt: "[^"]+")?, status: "([^"]+)"/g;
  for (const m of ivr.matchAll(attRe)) {
    atts.push({ code: m[2], ordinal: +m[3], sentAt: m[4] || null, status: m[5] });
  }
  const latest = new Map();
  for (const a of atts.filter((a) => a.sentAt !== null)) {
    const prev = latest.get(a.code);
    if (!prev || a.ordinal > prev.ordinal) latest.set(a.code, a);
  }
  let answered = 0;
  for (const a of latest.values()) if (a.status === "connected") answered += 1;
  if (latest.size !== 60) fail("IVR attempted", `${latest.size} (want 60)`);
  if (answered !== 42) fail("IVR answered", `${answered} (want 42)`);
  ok(`(d) IVR merged computeKpis over live campaigns: attempted ${latest.size} / answered ${answered} (want 60/42)`);
}

// Participants roster: COHORT_PLANS rosters/reaches must sum to 200/144
// (ROSTER_TOTAL/ROSTER_REACHED are computed from these generators).
{
  const parts = src["participants.ts"];
  const plans = [...parts.matchAll(/group: "(GRP-[A-Z]+-[A-Z]+-\d+)", roster: (\d+), reached: (\d+)/g)];
  const roster = plans.reduce((a, m) => a + +m[2], 0);
  const reached = plans.reduce((a, m) => a + +m[3], 0);
  if (plans.length !== 4) fail("cohort plans", `${plans.length} plans (want 4 PBW cohorts)`);
  if (roster !== 200) fail("roster total", `Σ roster = ${roster} (want 200)`);
  if (reached !== 144) fail("roster reached", `Σ reached = ${reached} (want 144)`);
  ok(`(d) participants roster: ${roster} total / ${reached} reached (want 200/144)`);
}

// Dashboard household module facts → 200/144/112 and 68% accuracy; group
// session counts → 14 delivered / 25 planned (from facilitators sessions).
{
  const dash = src["dashboard.ts"];
  const rows = [
    ...dash.matchAll(
      /group: "(GRP-[A-Z]+-[A-Z]+-\d+)".*?deliveryMode: "(self-guided|facilitator-guided)".*?assigned: (\d+), started: (\d+), videoViewed: \d+, questionsAnswered: \d+, completed: (\d+),\s*\n\s*firstTotal: (\d+), firstCorrect: (\d+)/gs,
    ),
  ];
  let assigned = 0, started = 0, completed = 0, ft = 0, fc = 0, planned = 0, delivered = 0;
  for (const m of rows) {
    ft += +m[6]; fc += +m[7];
    if (m[2] === "self-guided") { assigned += +m[3]; started += +m[4]; completed += +m[5]; }
  }
  if (assigned !== 200) fail("dashboard assigned", `${assigned} (want 200)`);
  if (started !== 144) fail("dashboard reached", `${started} (want 144)`);
  if (completed !== 112) fail("dashboard completed", `${completed} (want 112)`);
  const acc = ft > 0 ? Math.round((fc / ft) * 100) : 0;
  if (acc !== 68) fail("first-attempt accuracy", `${fc}/${ft} = ${acc}% (want 68%)`);
  ok(`(d) dashboard household sums: ${assigned}/${started}/${completed} (want 200/144/112), accuracy ${fc}/${ft} = ${acc}% (want 68%)`);

  // Group session counts derive from facilitators.ts session records
  // (analytics GROUP_SESSIONS is derived from the same source).
  const fac = src["facilitators.ts"];
  for (const line of fac.split("\n")) {
    const m = line.match(/session\(\{ id: "(SES-\d+)", group: "(GRP-[A-Z]+-[A-Z]+-\d+)", audience: "(MIL|HUSBAND|PBW)"/);
    if (!m) continue;
    if (m[3] === "PBW") continue; // rotation check-ins are facilitator records, not group sessions
    planned += 1;
    if (!line.includes('status: "planned"')) delivered += 1;
  }
  if (delivered !== 14 || planned !== 25) fail("group sessions", `${delivered} delivered / ${planned} planned (want 14/25)`);
  ok(`(d) group sessions: ${delivered} delivered / ${planned} planned (want 14/25)`);
}

// Devices synced in the 30-day window: 17 of 20.
{
  const syncDays = [...reg.matchAll(/syncDays: (\d+)/g)].map((m) => +m[1]);
  const never = (reg.match(/has never connected/g) || []).length;
  const total = syncDays.length + never;
  const synced = syncDays.filter((d) => d <= 30).length;
  if (total !== 20) fail("fleet size", `${total} (want 20)`);
  if (synced !== 17) fail("devices synced", `${synced}/20 (want 17/20)`);
  ok(`(d) devices synced ≤30 days: ${synced} / ${total} (want 17/20)`);
}

/* ------------------------------------------------------------ verdict */

for (const p of passes) console.log(`  PASS  ${p}`);
if (failures.length > 0) {
  console.error(`\n${failures.length} coherence FAILURE(S):`);
  for (const f of failures) console.error(`  FAIL  ${f}`);
  process.exit(1);
}
console.log("\nDemo fixtures are coherent: all checks passed.");
