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

export interface Photo extends Clueable {
  file: string;
  date: string;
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

export interface PhoneApps {
  messages?: MessageThread[];
  photos?: Photo[];
  browserHistory?: BrowserEntry[];
  maps?: MapEntry[];
  notes?: NoteEntry[];
  callLog?: CallEntry[];
}

export interface PhoneDevice {
  owner: string;
  locked: boolean;
  unlockedBy?: string;
  wallpaper?: string;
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

export interface Devices {
  phone?: PhoneDevice;
  bank?: BankDevice;
  cctv?: CctvDevice;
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

// ── Solution & scoring ──────────────────────────────────────────────────────

export interface Solution {
  culprit: string;
  requiredClues: string[];
  bonusClues: string[];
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
}

// ── The case ────────────────────────────────────────────────────────────────

export interface DetectiveCase {
  id: string;
  title: string;
  subtitle: string;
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
  solution: Solution;
  scoring: Scoring;
}
