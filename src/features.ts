// What the Overview, Huddles, Workflows and Search pages say, as data: the pages (components/Features.tsx) and the
// plain-text versions the build writes (build/pages.ts) share it. Every line describes something the app ships.
import type { FeatureRoute } from './routes.ts';

export interface Chapter { title: string; text: string; brief?: string }

const OVERVIEW_CHAPTERS: Chapter[] = [
  { title: 'Post in a channel', text: 'Every team and project gets a channel. Messages land in order, with names and times, for everyone in it.' },
  { title: 'Branch into a thread', text: 'Reply to one message and the side conversation moves into a thread, so the channel stays readable.' },
  { title: 'Mention a teammate', text: 'Type @ and a name. That person gets notified, and the mention stands out in the message.' },
  { title: 'Get the recap', text: 'Press Recap and Relay Bot sums up what was said, so anyone catching up reads one message first.' },
];

const HUDDLE_CHAPTERS: Chapter[] = [
  { title: 'Start a huddle', text: 'Press the headphones in any channel header, or type /huddle. The call starts in that channel straight away.', brief: 'Press the headphones, or type /huddle.' },
  { title: 'Teammates join', text: 'Anyone in the channel can join, up to six at a time. A ring shows who is speaking.', brief: 'Up to six at a time. A ring shows who is speaking.' },
  { title: 'Share your screen', text: 'One click puts your screen in front of everyone, in a large tile with your name on it.', brief: 'One click puts your screen in front of everyone.' },
  { title: 'Notes land in the channel', text: 'When a huddle of 2 minutes or more ends, Relay Bot posts how long it ran, who joined, and any action items written in the chat.', brief: 'How long it ran, who joined, and any action items.' },
];

const WORKFLOW_CHAPTERS: Chapter[] = [
  { title: 'Pick a trigger', text: 'A workflow starts on a keyword like !incident, when someone joins a channel, or on a schedule such as weekdays at 9:30.', brief: 'A keyword, someone joining, or a set time.' },
  { title: 'Write the reply', text: 'Say what Relay Bot should post, in the channel where the workflow fired. Keyword replies open a thread people can answer.', brief: 'What Relay Bot posts when it fires.' },
  { title: 'Add a branch', text: 'Give one condition a different answer. If the message contains sev1, the bot escalates instead.', brief: 'A different answer when a word like sev1 appears.' },
  { title: 'Watch it run', text: 'Someone types the keyword and the bot posts the reply. Nobody has to find it and paste it in.', brief: 'Someone types the keyword and the bot answers.' },
];

const SEARCH_CHAPTERS: Chapter[] = [
  { title: 'Press Ctrl K', text: 'From anywhere in Relay, Ctrl K (⌘K on a Mac) opens search over everything you can see.' },
  { title: 'Type to filter', text: 'People, channels, pages and messages narrow down with every letter you type.' },
  { title: 'Ask a question', text: 'End your search with a question mark and Relay puts the message that best answers it on top.' },
  { title: 'Jump to the message', text: 'Pick a result and Relay opens the channel or thread right at that message.' },
];

// `height` sizes the step's clip to its story: from 400px wide up, and on narrower screens (see Clip).
export interface Detail { chapter: number; height: [number, number]; title: string; text: string }
export interface Fact { title: string; text: string }
export interface PageDef {
  eyebrow: string;
  title: [string, string];
  lede: string;
  // What the film is called, and its steps.
  film: string;
  chapters: Chapter[];
  details: Detail[];
  // Overview closes with a list; the other pages with something to try (Tryouts.tsx).
  facts?: Fact[];
  closing: { title: string; text: string };
  next: FeatureRoute;
}

export const FEATURE_PAGES: Record<FeatureRoute, PageDef> = {
  overview: {
    eyebrow: 'Overview',
    title: ['Say it in a channel,', 'settle it in a thread'],
    lede: 'Relay is team chat built around channels, with threads, huddles, canvases and a bot that posts recaps and reminders.',
    film: 'A morning in #launch',
    chapters: OVERVIEW_CHAPTERS,
    details: [
      { chapter: 0, height: [340, 340], title: 'One room per team, project or topic', text: 'Public channels anyone can find, private channels for the few who need them, and direct messages for everything in between. Star the ones you open most and sort the rest into sidebar sections.' },
      { chapter: 1, height: [360, 400], title: 'Side conversations stay on the side', text: 'Reply to any message to start a thread. The channel shows a reply count, and the full discussion opens in a panel beside it. Pin or save any message you will want again.' },
      { chapter: 2, height: [340, 340], title: 'Reach the right person', text: 'An @mention notifies that teammate and shows up in their Activity view, so a question does not get buried. Set how loud each channel is, or go quiet for 30 minutes up to a day.' },
      { chapter: 3, height: [340, 380], title: 'Catch up in one message', text: 'Recap sums up a channel in one message. The same bot answers questions, sends reminders and posts huddle notes.' },
    ],
    facts: [
      { title: 'History you can search', text: 'Scroll back as far as you like. Messages stay unless an admin sets a retention period.' },
      { title: 'Canvases', text: 'Keep the plan next to the conversation about it.' },
      { title: 'Tasks with an owner', text: 'Every task has a status, an assignee and a due date.' },
      { title: 'Reminders', text: 'Schedule a message, or type /remind.' },
      { title: 'Private when it needs to be', text: 'Private channels, guests and user groups.' },
      { title: 'Admin controls', text: 'Custom roles, invites and moderation.' },
    ],
    closing: { title: 'Open a channel and say something', text: 'Everything on this page works from the first message.' },
    next: 'huddles',
  },
  huddles: {
    eyebrow: 'Huddles',
    title: ['Talk it through', 'without leaving the channel'],
    lede: 'A huddle is a quick call that lives inside a channel. Start one in a click, turn on your camera or share your screen, and Relay Bot posts the notes when you hang up.',
    film: 'A huddle in #design',
    chapters: HUDDLE_CHAPTERS,
    details: [
      { chapter: 0, height: [340, 360], title: 'One click from any conversation', text: 'The headphones button sits in every channel header. Typing /huddle in the composer does the same. The sidebar marks the channel as live so others can find you.' },
      { chapter: 1, height: [340, 360], title: 'Up to six voices, peer to peer', text: 'Audio travels directly between browsers over WebRTC. Speaking rings and level meters show who is talking.' },
      { chapter: 2, height: [440, 480], title: 'Show the work instead of describing it', text: 'Share the full screen, one window or a tab, and everyone in the huddle sees it in a large tile, with your name on it. Stop sharing any time without leaving.' },
      { chapter: 3, height: [440, 440], title: 'The notes post themselves', text: 'When a huddle of 2 minutes or more ends (or one with chat during the call), Relay Bot posts its length, who joined, and any message from the huddle that reads like an action item.' },
    ],
    closing: { title: 'Press the headphones', text: 'The next quick question does not need a calendar invite.' },
    next: 'workflows',
  },
  workflows: {
    eyebrow: 'Workflows',
    title: ['Tell Relay Bot once,', 'it answers every time'],
    lede: 'Workflows let the bot welcome people, run standups, triage incidents and answer the questions that keep coming up.',
    film: 'Building an incident workflow',
    chapters: WORKFLOW_CHAPTERS,
    details: [
      { chapter: 0, height: [320, 320], title: 'Three ways to start', text: 'Fire on a keyword in any channel or one channel, when someone joins a channel, or at a set time, with an option for weekdays only.' },
      { chapter: 1, height: [320, 340], title: 'Write the reply once', text: 'Write the message the bot should send. It answers in the channel where the trigger happened, so people can reply right there. Turn it off, edit it or delete it whenever you like.' },
      { chapter: 2, height: [420, 460], title: 'A different answer when it matters', text: 'Add a condition and a second reply. If the triggering message contains a word, like sev1 or password, the bot sends that reply instead. Each workflow holds one condition.' },
      { chapter: 3, height: [340, 360], title: 'It runs for the whole team', text: 'Once published, the workflow runs for everyone. Nobody has to remember the template, the on-call rota or the reset link.' },
    ],
    closing: { title: 'Give the bot its first job', text: 'Start with the question your team answers every week.' },
    next: 'search',
  },
  search: {
    eyebrow: 'Search',
    title: ['Ask who said it,', 'land on the message'],
    lede: 'Ctrl K searches every channel, person, page and message you can see. Ask a question and Relay puts the best answer on top.',
    film: 'Searching #launch',
    chapters: SEARCH_CHAPTERS,
    details: [
      { chapter: 0, height: [380, 340], title: 'Opens from anywhere', text: 'Ctrl K on Windows and Linux, ⌘K on a Mac, or the search bar at the top of the app. It opens over whatever you are doing and closes with Escape.' },
      { chapter: 1, height: [380, 400], title: 'People, channels, docs and messages together', text: 'Results narrow with every letter: people and channels by name, then pages, files and the newest matching messages across the workspace.' },
      { chapter: 2, height: [320, 360], title: 'Ask, and get the message that answers', text: 'End a search with a question mark. Relay compares your question with what people have said and puts the best answer at the top.' },
      { chapter: 3, height: [320, 320], title: 'Straight to the message', text: 'Pick any result and Relay opens that channel or thread at the message, so you see it with the conversation around it. Star it to keep it for later.' },
    ],
    closing: { title: 'Stop scrolling for it', text: 'Ctrl K, a few letters, Enter.' },
    next: 'overview',
  },
};

export const STEPS_TITLE: Record<FeatureRoute, string> = { overview: 'How Relay works, step by step', huddles: 'From a click to the notes', workflows: 'Build one in four moves', search: 'From shortcut to answer' };
export const FACTS_TITLE: Record<FeatureRoute, [string, string]> = {
  overview: ['Also in every channel', 'Nothing to switch on first.'],
  huddles: ['Six seats. Fill them', 'Tap a seat to bring someone in, set how long you talk, and see what Relay Bot posts when you hang up.'],
  workflows: ['Set one off yourself', 'These four workflows come with Relay, and these are their real replies. Type a trigger, or pick one.'],
  search: ['Go on, press Ctrl K', 'It works on this page too. Eight messages from a sample team are waiting. End with a question mark to ask them something.'],
};
