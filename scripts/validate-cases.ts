// @ts-nocheck
/**
 * Case integrity validator. Run before shipping / in CI:
 *   npx tsx scripts/validate-cases.ts
 *
 * Guarantees a case is actually SOLVABLE and internally consistent so a broken
 * case (dangling clue id, wrong passcode, unreachable solution) can never ship.
 * Exits non-zero on any error.
 */
import { BUNDLED_CASES } from '../src/data/cases';
import { extractClues } from '../src/data/clues';

let errors = 0;
let warnings = 0;
const err = (id: string, m: string) => { console.error(`  ✗ [${id}] ${m}`); errors++; };
const warn = (id: string, m: string) => { console.warn(`  ⚠ [${id}] ${m}`); warnings++; };

// day+month digits from a "12 October 1993" / "07 March 1990" style dob
function dobToPasscode(dob: string): string | null {
  const months = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  const m = dob.toLowerCase().match(/(\d{1,2})\s*([a-z]+)/);
  if (!m) return null;
  const day = m[1].padStart(2, '0');
  const mon = months.findIndex((mm) => m[2].startsWith(mm));
  if (mon < 0) return null;
  return day + String(mon + 1).padStart(2, '0');
}

function validate(c: any) {
  const id = c.id ?? '(no id)';
  const clueIds = new Set([...extractClues(c).keys()]);
  const exists = (cid: string, where: string) => { if (cid && !clueIds.has(cid)) err(id, `${where} references missing clueId "${cid}"`); };

  // basics
  ['title', 'subtitle', 'difficulty', 'estimatedTime'].forEach((f) => { if (c[f] === undefined) err(id, `missing "${f}"`); });

  // suspects: exactly one guilty == culprit
  const suspects = c.characters?.suspects ?? [];
  const guilty = suspects.filter((s: any) => s.guilty);
  if (guilty.length !== 1) err(id, `expected exactly 1 guilty suspect, found ${guilty.length}`);
  if (guilty[0] && c.solution?.culprit && guilty[0].id !== c.solution.culprit) err(id, `solution.culprit "${c.solution.culprit}" ≠ guilty suspect "${guilty[0].id}"`);

  // passcode derivable from dob
  const phone = c.devices?.phone;
  if (phone?.passcode) {
    const dob = c.characters?.victim?.dob;
    if (!dob) warn(id, 'phone has a passcode but victim has no dob — is it derivable?');
    else { const pc = dobToPasscode(dob); if (pc && pc !== phone.passcode) err(id, `passcode "${phone.passcode}" ≠ DOB-derived "${pc}" (from "${dob}")`); }
  }

  // bank pin must appear in a note
  const bank = c.devices?.bank;
  if (bank?.pin) {
    const notes = phone?.apps?.notes ?? [];
    const inNote = notes.some((n: any) => (n.body ?? '').includes(bank.pin));
    if (!inNote) err(id, `bank.pin "${bank.pin}" is not written in any phone note — unfindable`);
  }

  // solution references
  const sol = c.solution ?? {};
  (sol.requiredClues ?? []).forEach((x: string) => exists(x, 'requiredClues'));
  (sol.bonusClues ?? []).forEach((x: string) => exists(x, 'bonusClues'));
  if (!(sol.requiredClues?.length >= 1 && sol.requiredClues?.length <= 6)) warn(id, `requiredClues should be 1–6 (is ${sol.requiredClues?.length ?? 0})`);
  const ded = sol.deduction ?? {};
  (ded.provingClues ?? []).forEach((x: string) => exists(x, 'provingClues'));
  if (ded.methodOptions && !ded.methodOptions.some((o: any) => o.id === ded.correctMethod)) err(id, `correctMethod "${ded.correctMethod}" not in methodOptions`);
  if (ded.motiveOptions && !ded.motiveOptions.some((o: any) => o.id === ded.correctMotive)) err(id, `correctMotive "${ded.correctMotive}" not in motiveOptions`);

  // interrogation lie ids
  Object.values(c.interrogation ?? {}).forEach((s: any) => (s.questions ?? []).forEach((q: any) => { if (q.lieExposedBy) exists(q.lieExposedBy, `interrogation lieExposedBy`); }));
  // alibi breakers
  suspects.forEach((s: any) => { if (s.alibiBreaker) exists(s.alibiBreaker, `suspect ${s.id} alibiBreaker`); });
  // timeline clue ids
  (c.timeline ?? []).forEach((t: any) => { if (t.clueId) exists(t.clueId, `timeline ${t.id}`); });

  console.log(`• ${id}: ${clueIds.size} clues, ${suspects.length} suspects`);
}

console.log(`Validating ${BUNDLED_CASES.length} case(s)…`);
BUNDLED_CASES.forEach(validate);
console.log(`\n${errors} error(s), ${warnings} warning(s).`);
process.exit(errors > 0 ? 1 : 0);
