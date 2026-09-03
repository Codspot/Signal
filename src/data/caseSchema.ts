/**
 * SIGNAL case schema.
 *
 * A "case" is pure data — the engine reads these types, so authoring a new
 * mystery means writing a JSON file, no code changes. Mirrors PART 6 of the
 * master plan.
 */

// ── Characters ──────────────────────────────────────────────────────────────

export interface Victim {
  name: string;
  age: number;
  occupation: string;
  photo: string;
  voiceId?: string;
  /** date of birth, shown in the case file — a fair source for a passcode */
  dob?: string;
  /** the fixed points of the case file. Timestamp puzzles are only fair when
   *  the time of death stays re-readable, so these live in the victim file. */
  timeOfDeath?: string;
  causeOfDeath?: string;
  foundBy?: string;
  lastSeen?: string;
}

// ── Dossiers (the files ON people) ──────────────────────────────────────────

/** One line of a dossier section. Flagged lines read red; a line with a clueId
 *  can be long-pressed and logged like any other piece of evidence. */
export interface DossierLine extends Clueable {
  label: string;
  value: string;
  flagged?: boolean;
}

/** A section of a suspect's file: prior record, phone records, financials,
 *  employment, medical, social — whatever the case actually needs. */
export interface DossierSection {
  title: string;
  /** FontAwesome5 icon name, e.g. "phone-alt" */
  icon?: string;
  lines: DossierLine[];
  note?: string;
}

export interface Dossier {
  age?: number;
  address?: string;
  /** their account of the night, in their own words — the sentence a clue breaks */
  statement?: string;
  statementTime?: string;
  sections?: DossierSection[];
}

export interface Suspect {
  id: string;
  name: string;
  relation: string;
  photo: string;
  voiceId?: string;
  guilty: boolean;
  motive: string;
  alibi: string;
  /** clueId that breaks this suspect's alibi, if any */
  alibiBreaker?: string;
  /** free-text personality brief for the AI interrogation (tone, tells, demeanor) */
  persona?: string;
  /** the police file on them — read before the first question */
  dossier?: Dossier;
}

export interface Characters {
  victim: Victim;
  suspects: Suspect[];
}

// ── Devices & evidence sources ──────────────────────────────────────────────

/** Fields shared by anything that can be tapped to surface a clue. */
export interface Clueable {
  isClue?: boolean;
  clueId?: string;
  clueText?: string;
}

export interface Message extends Clueable {
  sender: string;
  text: string;
  time: string;
}

export interface MessageThread {
  contact: string;
  thread: Message[];
}

/**
 * A hidden detail inside an image, found by sweeping a magnifier over it.
 * Coordinates are normalized (0–1) relative to the image frame.
 */
export interface Hotspot {
  /** clueId granted when the player uncovers this detail */
  id: string;
  x: number;
  y: number;
  /** tap/sweep radius in normalized units (default ~0.11) */
  r?: number;
  label: string;
  clueText?: string;
}

export interface Photo extends Clueable {
  file: string;
  date: string;
  /** hidden details revealed via the forensic magnifier */
  hotspots?: Hotspot[];
}

export interface BrowserEntry extends Clueable {
  url: string;
  date: string;
}

export interface MapEntry extends Clueable {
  savedLocation: string;
  savedTime: string;
}

export interface NoteEntry extends Clueable {
  title: string;
  body: string;
  date: string;
}

export type CallType = 'incoming' | 'outgoing' | 'missed';

export interface CallEntry extends Clueable {
  name: string;
  type: CallType;
  time: string;
  duration?: string;
}

/**
 * An app that is not what it says on the icon — a calculator, a weather app —
 * hiding what the victim kept from everyone. The code is found elsewhere in the
 * case (a number in a photo, two halves in a note and a thread), so the vault is
 * the second door in a chain rather than a lock with no key.
 * The icon MUST be visible from the first second: the player has to see the door
 * before they find the key. Contents reuse LockerItem.
 */
export interface VaultApp {
  /** what the icon pretends to be, e.g. "Calculator" (default) */
  disguisedAs?: string;
  /** the code; typed into the disguise and confirmed with = */
  pin: string;
  pinHint?: string;
  items: LockerItem[];
}

export interface PhoneApps {
  messages?: MessageThread[];
  photos?: Photo[];
  browserHistory?: BrowserEntry[];
  maps?: MapEntry[];
  notes?: NoteEntry[];
  callLog?: CallEntry[];
  vault?: VaultApp;
}

export interface PhoneDevice {
  owner: string;
  locked: boolean;
  unlockedBy?: string;
  /** if set, the detective must enter this passcode to get past the lock screen */
  passcode?: string;
  /** a fair, solvable nudge toward the passcode (visible on the passcode screen) */
  passcodeHint?: string;
  wallpaper?: string;
  /** the date shown on the lock screen (e.g. "Tuesday, 12 October") */
  lockDate?: string;
  /** a personal caption framing the wallpaper as a meaningful memory — the
   *  emotional breadcrumb a passcode is often built from (a "best day", a date) */
  lockMemory?: string;
  apps: PhoneApps;
}

export interface BankRecord extends Clueable {
  description: string;
  amount: number;
  date: string;
  time?: string;
  location?: string;
}

export interface BankDevice {
  locked: boolean;
  unlockedBy?: string;
  /** clueId that, once collected, unlocks this device (e.g. a note with the PIN) */
  unlockClueId?: string;
  /** if set, the detective enters this PIN to open the statement (found in a note) */
  pin?: string;
  /** a fair nudge toward where the PIN is */
  pinHint?: string;
  records: BankRecord[];
}

export interface CctvFootage extends Clueable {
  file: string;
  location: string;
  timestamp: string;
}

export interface CctvDevice {
  footage: CctvFootage[];
}

/** Something the victim kept in their private locker — a will, a letter, cash,
 *  a deed, a hidden second phone… usually the case's most damning material. */
export interface LockerItem extends Clueable {
  name: string;
  /** registry asset key for the document/item photo (optional) */
  image?: string;
  /** what it is / what it reveals when read */
  description: string;
  /** small label, e.g. "DOCUMENT" / "SEALED LETTER" */
  tag?: string;
}

/** The victim's personal locker/safe — locked with a combination found in-world. */
export interface LockerDevice {
  locked?: boolean;
  /** the combination; found as a clue elsewhere (a note, an engraving…) */
  pin?: string;
  pinHint?: string;
  items: LockerItem[];
}

/**
 * Investigable surfaces for a case. Every entry is optional, so an author
 * chooses which props a case includes — phone, bank, CCTV, evidence locker…
 * Add a new prop by adding an optional device here + a viewer + a hub tile.
 */
export interface Devices {
  phone?: PhoneDevice;
  bank?: BankDevice;
  cctv?: CctvDevice;
  locker?: LockerDevice;
}

/** Device keys, used to render the device hub icons. */
export type DeviceKey = keyof Devices;

// ── Interrogation ───────────────────────────────────────────────────────────

export interface InterrogationQuestion {
  id: string;
  text: string;
  answer: string;
  isLie?: boolean;
  /** clueId required to expose the lie */
  lieExposedBy?: string;
  lieReveal?: string;
}

export interface SuspectInterrogation {
  opening: string;
  questions: InterrogationQuestion[];
}

export type Interrogation = Record<string, SuspectInterrogation>;

// ── Timeline ────────────────────────────────────────────────────────────────

/**
 * A single event on the case timeline. The detective reconstructs the night by
 * collecting clues: an event with a `clueId` only appears once that clue is
 * found; events without one are established facts shown from the start.
 * When an event `contradicts` another and both are visible, the timeline flags
 * the conflict — e.g. a suspect's "I was home" testimony against a CCTV ping.
 */
export interface TimelineEvent {
  id: string;
  /** sort position within the case — lower is earlier */
  order: number;
  /** display time label, e.g. "Tue 11:52 PM" */
  time: string;
  label: string;
  place?: string;
  /** short source tag, e.g. "CCTV", "BANK", "TESTIMONY" */
  source?: string;
  /** only revealed once this clue is collected; omit for an established fact */
  clueId?: string;
  /** suspectId whose testimony this is — rendered as a claim, not a fact */
  claimBy?: string;
  /** id of another event this conflicts with; both light up when both visible */
  contradicts?: string;
}

// ── Solution & scoring ──────────────────────────────────────────────────────

/** One option in a verdict dropdown (method or motive). */
export interface DeductionChoice {
  id: string;
  label: string;
}

/**
 * The fill-in-the-blank verdict the player must assemble themselves:
 * "[culprit] did it by [method] because [motive], proven by [evidence]".
 * The culprit options are the suspects; method/motive carry their own
 * distractors so the dropdowns aren't a giveaway.
 */
export interface Deduction {
  methodOptions: DeductionChoice[];
  correctMethod: string;
  motiveOptions: DeductionChoice[];
  correctMotive: string;
  /** the load-bearing clueIds that actually prove the case */
  provingClues: string[];
}

export interface Solution {
  culprit: string;
  requiredClues: string[];
  bonusClues: string[];
  /** the verdict the player must reason out (method + motive + proof) */
  deduction: Deduction;
  endingFull: string;
  endingPartial: string;
  endingWrong: string;
}

export interface Scoring {
  basePoints: number;
  timeBonus: number;
  clueBonus: number;
  liesCaughtBonus: number;
  wrongAccusationPenalty: number;
  /** awarded when the player picks the right method (default 300) */
  methodBonus?: number;
  /** awarded when the player picks the right motive (default 300) */
  motiveBonus?: number;
  /** deducted per piece of evidence wrongly cited as proof (default -75) */
  redHerringPenalty?: number;
}

// ── The case ────────────────────────────────────────────────────────────────

export interface DetectiveCase {
  id: string;
  title: string;
  subtitle: string;
  /** the case-file number shown on the briefing / devices (e.g. 409). If unset,
   *  a stable number is derived from the id. */
  caseNumber?: number;
  /** registry key for the case cover thumbnail */
  cover?: string;
  /** 1–5 difficulty stars */
  difficulty: number;
  /** estimated play time in minutes */
  estimatedTime: number;
  dailyCase: boolean;
  releaseDate: string;

  characters: Characters;
  devices: Devices;
  interrogation: Interrogation;
  /** events the player reconstructs into a timeline (optional) */
  timeline?: TimelineEvent[];
  solution: Solution;
  scoring: Scoring;
}
