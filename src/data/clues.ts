import type { Clueable, DetectiveCase } from './caseSchema';

export interface ClueInfo {
  id: string;
  label: string;
  icon: string;
  source: string;
  /** registry asset key, for image-type clues (photos, CCTV stills) */
  image?: string;
}

function push(
  map: Map<string, ClueInfo>,
  item: Clueable,
  icon: string,
  source: string,
  fallback: string,
  image?: string,
) {
  if (item.isClue && item.clueId) {
    map.set(item.clueId, {
      id: item.clueId,
      label: item.clueText ?? fallback,
      icon,
      source,
      image,
    });
  }
}

/**
 * Walks a case and builds a lookup of every discoverable clue keyed by clueId,
 * with a label + icon for rendering on the evidence board.
 */
export function extractClues(c: DetectiveCase): Map<string, ClueInfo> {
  const map = new Map<string, ClueInfo>();
  const phone = c.devices.phone;

  phone?.apps.messages?.forEach((t) =>
    t.thread.forEach((m) => push(map, m, '💬', `Message · ${t.contact}`, m.text)),
  );
  phone?.apps.photos?.forEach((p) => {
    push(map, p, '🖼️', 'Photo', p.date, p.file);
    // hidden details found via the forensic magnifier are clues in their own right
    p.hotspots?.forEach((h) =>
      map.set(h.id, {
        id: h.id,
        label: h.clueText ?? h.label,
        icon: '🔬',
        source: 'Photo · hidden detail',
        image: p.file,
      }),
    );
  });
  phone?.apps.maps?.forEach((m) => push(map, m, '📍', 'Location', m.savedLocation));
  phone?.apps.notes?.forEach((n) => push(map, n, '🗒️', 'Note', n.title));
  phone?.apps.callLog?.forEach((c2) => push(map, c2, '📞', 'Call', c2.name));
  phone?.apps.browserHistory?.forEach((b) => push(map, b, '🧭', 'Search', b.url));

  phone?.apps.vault?.items.forEach((it) =>
    push(map, it, '🗝️', `Hidden in ${phone.apps.vault?.disguisedAs ?? 'the vault'}`, it.name, it.image),
  );

  c.devices.bank?.records.forEach((r) => push(map, r, '🏦', 'Bank', r.description));
  c.devices.cctv?.footage.forEach((f) => push(map, f, '📹', 'CCTV', f.location, f.file));
  c.devices.locker?.items.forEach((it) => push(map, it, '🔐', 'Locker', it.name, it.image));

  // dossier lines — a tower ping or a cleared debt is evidence like any other
  c.characters.suspects.forEach((s) =>
    s.dossier?.sections?.forEach((sec) =>
      sec.lines.forEach((l) =>
        push(map, l, '📁', `File · ${s.name} · ${sec.title}`, `${l.label}: ${l.value}`),
      ),
    ),
  );

  return map;
}
