import type { DetectiveCase, TimelineEvent } from './caseSchema';

export interface TimelineRow {
  event: TimelineEvent;
  /** event has a clueId the player hasn't collected yet — shown redacted */
  locked: boolean;
  /** conflicts with another currently-visible event */
  contradicted: boolean;
  /** the time label of the event it conflicts with, for display */
  conflictWith?: string;
}

export interface TimelineModel {
  rows: TimelineRow[];
  /** number of active contradictions surfaced */
  conflicts: number;
  /** events still locked behind undiscovered clues */
  lockedCount: number;
}

/**
 * Reconstructs the case timeline from collected clues. Events gated by a clueId
 * stay locked until that clue is found; a contradiction lights up only once
 * BOTH of its events are visible — that's the detective's "gotcha" moment.
 */
export function buildTimeline(c: DetectiveCase, collectedClueIds: string[]): TimelineModel {
  const events = (c.timeline ?? []).slice().sort((a, b) => a.order - b.order);
  const collected = new Set(collectedClueIds);
  const isVisible = (e: TimelineEvent) => !e.clueId || collected.has(e.clueId);

  const byId = new Map(events.map((e) => [e.id, e]));
  const visible = new Set(events.filter(isVisible).map((e) => e.id));

  const contradicted = new Set<string>();
  const partner = new Map<string, TimelineEvent>();
  let conflicts = 0;
  for (const e of events) {
    if (!e.contradicts) continue;
    const target = byId.get(e.contradicts);
    if (target && visible.has(e.id) && visible.has(target.id)) {
      conflicts += 1;
      contradicted.add(e.id);
      contradicted.add(target.id);
      partner.set(e.id, target);
      partner.set(target.id, e);
    }
  }

  const rows: TimelineRow[] = events.map((e) => ({
    event: e,
    locked: !isVisible(e),
    contradicted: contradicted.has(e.id),
    conflictWith: partner.get(e.id)?.time,
  }));

  return { rows, conflicts, lockedCount: rows.filter((r) => r.locked).length };
}
