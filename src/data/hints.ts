import type { DetectiveCase } from './caseSchema';
import { extractClues } from './clues';
import { buildTimeline } from './timeline';

export interface ClueHint {
  clueId: string;
  /** where to look — e.g. "CCTV footage", "Messages · Mark Harrison" */
  location: string;
}

export interface GapHint {
  /** the time of the next undiscovered timeline event */
  time: string;
  /** the source that fills it, e.g. "BANK" */
  source?: string;
}

/**
 * The next key clue the detective hasn't found yet — required clues first, then
 * bonus. Returns WHERE to look (its source), not the clue itself, so a paid hint
 * still leaves the discovery to the player.
 */
export function nextClueHint(c: DetectiveCase, collectedIds: string[]): ClueHint | null {
  const collected = new Set(collectedIds);
  const map = extractClues(c);
  const order = [...c.solution.requiredClues, ...c.solution.bonusClues];
  for (const id of order) {
    if (collected.has(id)) continue;
    const info = map.get(id);
    if (info) return { clueId: id, location: info.source };
  }
  return null;
}

/** The next gap in the timeline — points at a time + source still to be filled. */
export function nextGapHint(c: DetectiveCase, collectedIds: string[]): GapHint | null {
  const { rows } = buildTimeline(c, collectedIds);
  const locked = rows.find((r) => r.locked);
  if (!locked) return null;
  return { time: locked.event.time, source: locked.event.source };
}
