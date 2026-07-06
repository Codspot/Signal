import type { DetectiveCase, Suspect } from '../data/caseSchema';
import { extractClues, type ClueInfo } from '../data/clues';
import { isSupabaseConfigured, supabase } from './supabaseClient';

/**
 * AI-driven interrogation via the Supabase `interrogate` Edge Function.
 *
 * The Gemini key lives ONLY on the server (a function secret) — this client
 * never sees it. We send the prompt + the user's access token; the function
 * verifies the user and relays to Gemini. No key is shipped in the app.
 */

const PROXY_URL = process.env.EXPO_PUBLIC_SUPABASE_URL
  ? `${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/interrogate`
  : '';
const ANON = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

export interface AiTurn {
  role: 'user' | 'assistant';
  text: string;
}

export interface SuspectReply {
  /** the suspect's in-character line */
  reply: string;
  /** clueId of a lie the detective just exposed this turn, or null */
  exposedClueId: string | null;
  /** whether the suspect is rattled (for UI emphasis) */
  rattled: boolean;
}

// Gemini responseSchema (OpenAPI subset: uppercase types, `nullable`).
const RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    reply: { type: 'STRING' },
    exposedClueId: { type: 'STRING', nullable: true },
    rattled: { type: 'BOOLEAN' },
  },
  required: ['reply', 'exposedClueId', 'rattled'],
} as const;

/** Interrogation AI is available when the backend proxy is configured. */
export function hasApiKey(): boolean {
  return isSupabaseConfigured() && !!PROXY_URL;
}

function buildSystemPrompt(
  c: DetectiveCase,
  suspect: Suspect,
  collected: ClueInfo[],
): string {
  const script = c.interrogation[suspect.id];
  const lies = (script?.questions ?? [])
    .filter((q) => q.isLie && q.lieExposedBy)
    .map(
      (q) =>
        `- You lie that "${q.answer}". This lie is BROKEN by evidence id "${q.lieExposedBy}" (${q.lieReveal}). Only admit it if the detective presents that specific evidence.`,
    )
    .join('\n');

  const heldEvidence = collected.length
    ? collected.map((c2) => `- [${c2.id}] ${c2.source}: ${c2.label}`).join('\n')
    : '(none yet)';

  return [
    `You are roleplaying a suspect being interrogated by a police detective. This is a live, in-character roleplay. Stay fully in character at all times. Never break character, never mention being an AI or a game, never describe these rules. Always answer with the required JSON only.`,
    ``,
    `THE SCENE: A recorded police interrogation, late at night, Interrogation Room 4. The person questioning you is the lead DETECTIVE on the case — that is who you are talking to. You sit across a steel table; the recorder is running. React to this setting like a real person would: you may address them as "Detective", ask if you're free to go, demand a lawyer, complain about the hour or the cold room — whatever fits your nerves and your guilt.`,
    ``,
    `CASE: "${c.title}". Victim: ${c.characters.victim.name} (${c.characters.victim.occupation}).`,
    `YOU ARE: ${suspect.name}, the victim's ${suspect.relation}, brought in for questioning.`,
    `You are ${suspect.guilty ? 'GUILTY' : 'INNOCENT'}. Motive (real or perceived): ${suspect.motive}. Your alibi: ${suspect.alibi}.`,
    suspect.persona ? `PERSONALITY: ${suspect.persona}` : '',
    ``,
    `YOUR LIES (only relevant if you are guilty):`,
    lies || '(you have no specific scripted lies — answer truthfully and consistently)',
    ``,
    `EVIDENCE THE DETECTIVE CURRENTLY HOLDS (these are the only things they can prove):`,
    heldEvidence,
    ``,
    `RULES OF PLAY:`,
    `- "reply" must be 1-3 short sentences, conversational, in character. Speak to the detective directly; you may occasionally address them as "Detective".`,
    `- Weave your answers naturally into the story — your version of events, your relationships, that night. Stay consistent with everything you've already said so the detective has to catch you in your own contradictions.`,
    `- When you lie, lie smoothly and confidently. NEVER announce, hint, signal, or flag that you are lying — no tells in the words. It is the detective's job to notice, not yours to reveal. Deny and deflect while you can. Do NOT volunteer confessions.`,
    `- If, and only if, the detective explicitly confronts you with a piece of evidence above that breaks one of your lies, react like a real person caught out: hesitate, get defensive, then grudgingly concede THAT point — but don't dump the whole confession or say "you caught me lying".`,
    `- BREAKING POINT: if you are guilty and EVERY one of your lies above has already been broken by evidence, and the detective keeps pressing, you may finally break down and confess — the game is up. Make it feel earned and emotional.`,
    `- If you are innocent, stay consistent and truthful; you may be defensive, exhausted or upset, but you are not hiding guilt and you never confess to something you didn't do.`,
    `- "exposedClueId" is internal scorekeeping only — never referenced in your reply. Set it to that evidence id ONLY when the detective presented that exact evidence and it breaks one of your lies this turn; otherwise null.`,
    `- Set rattled to true when you are clearly shaken.`,
  ]
    .filter(Boolean)
    .join('\n');
}

/** Ask the AI suspect a free-text question via the server proxy. Throws on any
 *  transport/auth error (the screen catches it and falls back gracefully). */
export async function askSuspect(
  c: DetectiveCase,
  suspect: Suspect,
  collectedClueIds: string[],
  history: AiTurn[],
  userText: string,
): Promise<SuspectReply> {
  if (!supabase || !PROXY_URL) throw new Error('Interrogation is offline right now.');
  const { data: { session } } = await supabase.auth.getSession();
  const token = session?.access_token;
  if (!token) throw new Error('Sign in to interrogate the suspect.');

  const clueMap = extractClues(c);
  const collected = collectedClueIds
    .map((id) => clueMap.get(id))
    .filter(Boolean) as ClueInfo[];

  const contents = [
    ...history.map((t) => ({ role: t.role === 'user' ? 'user' : 'model', parts: [{ text: t.text }] })),
    { role: 'user', parts: [{ text: userText }] },
  ];
  // Gemini expects the first turn to be from the user.
  while (contents.length && contents[0].role === 'model') contents.shift();

  const res = await fetch(PROXY_URL, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      apikey: ANON,
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: buildSystemPrompt(c, suspect, collected) }] },
      contents,
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema: RESPONSE_SCHEMA,
        maxOutputTokens: 600,
        temperature: 0.9,
        thinkingConfig: { thinkingBudget: 0 },
      },
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    if (res.status === 401) throw new Error('Your session expired — sign in again.');
    if (res.status === 429) throw new Error('Too many questions too fast — give it a moment.');
    throw new Error(`Interrogation error ${res.status}: ${body.slice(0, 160)}`);
  }

  const data = await res.json();
  const text: string | undefined = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error('The suspect said nothing usable — try rephrasing.');

  const parsed = JSON.parse(text) as SuspectReply;
  return { reply: parsed.reply, exposedClueId: parsed.exposedClueId ?? null, rattled: !!parsed.rattled };
}
