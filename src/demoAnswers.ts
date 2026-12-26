// What Relay Bot says in the home page's hero demo to whatever a visitor types. Canned, about the sample
// channel on screen, and limited to things the real bot does (see help.ts).

export const CHIPS = ['Who owns what?', 'What can you do?', '/remind me stretch in 10m'];

const ANSWERS: [RegExp, string][] = [
  [/^\/huddle\b|\bhuddles?\b|\bcalls?\b/i, 'Choose Huddle in any channel to talk and share a screen. When it ends, I post a short note with who joined.'],
  [/^\/(recap|summari[sz]e)\b|\b(recap|summar(y|i[sz]e)|catch me up)\b/i, 'Summary: Maya sends the Q3 deck before Friday. The pricing page copy is ready for review.'],
  [/\bdeck\b/i, 'Maya is sending the Q3 deck to the client before Friday.'],
  [/\bpric(e|es|ing)\b/i, 'Priya owns the pricing page. The copy is ready for review.'],
  [/\b(announcement|post)\b/i, 'Ken owns the launch post. It is in To do.'],
  [/\bstand-?ups?\b/i, 'Standup is one thread a day. A workflow has me post the question, and everyone replies under it.'],
  [/\bremind(er|ers)?\b/i, 'Type /remind me, then what and when. For example: /remind me stretch in 10m'],
  [/\b(what can|help|how do)\b/i, 'I set reminders, sum up channels, answer from your messages and post for your workflows.'],
  [/\b(who|owns?|owners?|launch|tasks?)\b/i, 'Maya has the Q3 deck, Priya has the pricing page and Ken has the launch post.'],
  [/^(hi|hey|hello|yo)\b/i, 'Hello. Ask me who owns something here, or type /summarize.'],
];

const FALLBACK = 'I only know this sample channel. Try “Who has the deck?” or /summarize. In your workspace, I answer from your own messages.';

const REMIND_HELP = 'Tell me what and when. For example: /remind me stretch in 10m';

export function demoAnswer(question: string): string {
  const q = question.trim();
  if (/^\/remind\b/i.test(q)) {
    // Same shape as the app's own command: `me` is optional, and a leading #channel posts it there instead.
    const m = q.match(/^\/remind\s+(?:me\s+)?(?:to\s+)?(?:#([\w-]+)\s+)?(.+?)\s+in\s+(\d{1,5})\s*([smhd])$/i);
    if (!m || Number(m[3]) === 0) return REMIND_HELP;
    const when = `${Number(m[3])}${m[4].toLowerCase()}`;
    return m[1] ? `Done. I’ll post “${m[2]}” in #${m[1].toLowerCase()} in ${when}.` : `Got it. I’ll remind you to “${m[2]}” in ${when}.`;
  }
  return ANSWERS.find(([re]) => re.test(q))?.[1] ?? FALLBACK;
}
