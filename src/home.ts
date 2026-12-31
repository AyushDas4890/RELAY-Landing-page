// What the home page says, as data: the page (components/Landing.tsx, Teams.tsx) and the plain-text version the build
// writes (build/pages.ts) share it.
export const HERO = {
  title: ['Relay -', 'Make your way', 'through meetings!'],
  lede: 'Relay puts your team’s chat, docs, tasks and calendar in one place, with a bot that follows up.',
};
export const DAY_TITLE = 'How a team runs on Relay, one ordinary Monday';
export const TEAMS_TITLE = 'Which team are you on?';
export const STEPS_TITLE = 'Set it up right here';
export const STEPS_TEXT = 'This is all there is to it. Try it on the page, then do it for real.';

// Every claim maps to something shipped: threads, lists (the channel task board), reminders and
// scheduled workflows (Relay Bot), canvases and pages, pipelines, and My tasks.
/** `at` is minutes after midnight. */
export const HOURS: { at: number; title: string; text: string }[] = [
  { at: 540, title: 'Standup runs itself in a thread', text: 'A weekday workflow posts the standup question. Everyone answers in its thread, so the channel stays readable.' },
  { at: 570, title: 'Every task has an owner', text: 'Each channel has a task board. Cards show who owns them and move across as work does.' },
  { at: 660, title: 'Follow-ups do not slip', text: 'Type /remind and Relay Bot nudges you on time. It also recaps channels and answers from your messages.' },
  { at: 840, title: 'Decisions stay on the page', text: 'Write the plan in a page and track owners in a table beside it. Everyone sees the same version.' },
  { at: 930, title: 'Work changes hands cleanly', text: 'A pipeline is a line of teams. Design ticks its checklist and hands the item off; Development sees it under Your turn and accepts it, or sends it back with a reason.' },
  { at: 1020, title: 'Everything you owe, in one list', text: 'My tasks gathers what is assigned to you from channels, pipelines, decisions and databases, grouped by when it is due.' },
];

export const STEPS = {
  name: { title: 'Name the workspace', text: 'In Relay you sign in with your GitHub account first.' },
  invite: { title: 'Share one link', text: 'Whoever opens it lands in the workspace.' },
  hello: { title: 'Say hello in #general', text: 'Channels, a handbook and Relay Bot are ready when you arrive.' },
};

// Channels, lists, canvases, user groups, reminders and workflows (keyword, join and weekday schedule) are all in the
// product; see help.ts.
/** What is under the conversation in a team's channel. */
export type Strip =
  | { kind: 'board'; cards: [column: 0 | 1 | 2, title: string, who: string][] }
  | { kind: 'pipeline'; item: string; stages: [name: string, state: 'done' | 'now' | 'next'][] }
  | { kind: 'checklist'; items: [text: string, who: string, done: boolean][] };
export interface Team { team: string; channel: string; lines: [who: string, text: string][]; strip: Strip; rows: { label: string; text: string }[] }
export const TEAMS: Team[] = [
  { team: 'Engineering', channel: 'eng-standup',
    lines: [['Relay Bot', 'Standup time! Reply in this thread: what did you do yesterday, what are you doing today, anything blocking you?'], ['Ken', 'Yesterday: export fix. Today: release notes. Blockers: none.']],
    strip: { kind: 'board', cards: [[0, 'Rate limit alerts', 'Priya'], [1, 'Release notes', 'Ken'], [2, 'Export fix', 'Ken']] }, rows: [
    { label: 'Channel', text: '#eng-standup, one thread a day. Everyone adds three lines.' },
    { label: 'Board', text: 'To do, In progress, Done. Every card has an owner.' },
    { label: 'Relay Bot', text: 'A weekday workflow posts the standup prompt at 9:00.' } ] },
  { team: 'Design', channel: 'design-crit',
    lines: [['Priya', 'Two headlines for step 2. Which one?'], ['Ken', 'The shorter one. Handing it to Development.']],
    strip: { kind: 'pipeline', item: 'Onboarding, step 2', stages: [['Design', 'done'], ['Development', 'now'], ['QA', 'next']] }, rows: [
    { label: 'Channel', text: '#design-crit for feedback, with replies in threads.' },
    { label: 'Canvas', text: 'A canvas holds the decision log beside the chat.' },
    { label: 'Pipeline', text: 'Design → Development → QA. Each team accepts the work, or sends it back with a reason.' } ] },
  { team: 'People', channel: 'onboarding',
    lines: [['', 'Sam joined #onboarding'], ['Relay Bot', 'Welcome, Sam. Your onboarding checklist is on the board.']],
    strip: { kind: 'checklist', items: [['Set up your accounts', 'Sam', true], ['Meet your team', 'Maya', false], ['Read the team docs', 'Sam', false]] }, rows: [
    { label: 'Channel', text: '#onboarding for every new starter.' },
    { label: 'Relay Bot', text: 'A join workflow welcomes each person to the channel.' },
    { label: 'Board', text: 'An onboarding checklist with an owner on every step.' } ] },
  { team: 'Support', channel: 'support-desk',
    lines: [['Sam', '!it password is not working for the new laptop'], ['Relay Bot', 'For password resets, use the self-service portal, then reply here if it fails.'], ['Maya', '/remind me to check on Sam in 2h'], ['Relay Bot', 'Got it. I’ll remind you to “check on Sam” in 2h.']],
    strip: { kind: 'checklist', items: [['Reset for the new laptop', 'Maya', false], ['Printer on floor 3', 'Ken', true]] }, rows: [
    { label: 'Channel', text: '#support-desk where requests land.' },
    { label: 'Relay Bot', text: 'A keyword workflow answers common questions at once.' },
    { label: 'Reminder', text: '/remind keeps a follow-up from being forgotten.' } ] },
];
