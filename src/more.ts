// What the Templates, Pricing, Security and What's new pages say, as data: the pages (components/More.tsx) and the
// plain-text versions the build writes (build/pages.ts) share it. Every line describes something the app ships.
// The template names, headings, stages and replies are the app's own (its templates.ts, pipelineTemplates.ts and premium.ts).

/** One line of a page template: a heading, a to-do, a bullet, a callout or a line of text. */
export type Line = [kind: 'h' | 'todo' | 'bullet' | 'callout' | 'text', text: string];
export type Template = { name: string; text: string } & (
  | { kind: 'page'; lines: Line[] }
  | { kind: 'table'; columns: string[]; rows: string[][] }
  | { kind: 'pipeline'; stages: { name: string; checks: string[] }[] }
  | { kind: 'workflow'; when: string; reply: string; also?: [when: string, reply: string] }
);

export const TEMPLATES: { group: string; note: string; items: Template[] }[] = [
  { group: 'Pages', note: 'Open Templates in the sidebar, or start one from any new page.', items: [
    { kind: 'page', name: 'Meeting notes', text: 'Agenda, notes and action items for one meeting.', lines: [['h', 'Attendees'], ['bullet', 'Maya, Ken, Priya'], ['h', 'Agenda'], ['bullet', 'Launch date'], ['h', 'Notes'], ['text', 'We ship on Friday if QA passes.'], ['h', 'Action items'], ['todo', 'Ken: post the release notes']] },
    { kind: 'page', name: 'Project plan', text: 'Goal, milestones, risks and links for a project.', lines: [['callout', 'Goal: say in one sentence what this project is for.'], ['h', 'Overview'], ['h', 'Milestones'], ['todo', 'Kick-off'], ['todo', 'First draft'], ['todo', 'Launch'], ['h', 'Risks'], ['h', 'Links']] },
    { kind: 'page', name: 'Weekly agenda', text: 'Priorities and a checklist for each day of the week.', lines: [['h', 'Top priorities'], ['todo', 'Send the Q3 deck'], ['h', 'Monday'], ['todo', 'Standup thread'], ['h', 'Tuesday'], ['todo', 'Design review'], ['h', 'Wednesday']] },
    { kind: 'page', name: 'Decision record', text: 'Context, options and the decision, so it is easy to find later.', lines: [['h', 'Context'], ['h', 'Options'], ['bullet', 'Keep the price'], ['bullet', 'Add a plan'], ['h', 'Decision'], ['callout', 'Write the decision here.'], ['h', 'Consequences']] },
    { kind: 'page', name: '1:1 notes', text: 'A running page for one-on-one conversations.', lines: [['h', 'Topics'], ['bullet', 'Next quarter'], ['h', 'Feedback'], ['h', 'Goals'], ['todo', 'Lead one review'], ['h', 'Follow-ups'], ['todo', 'Share the course list']] },
    { kind: 'page', name: 'Retrospective', text: 'What went well, what to improve and what to do next.', lines: [['h', 'What went well'], ['bullet', 'QA started a day early'], ['h', 'What could be better'], ['bullet', 'Copy landed late'], ['h', 'Action items'], ['todo', 'Copy freeze on Wednesdays']] },
    { kind: 'page', name: 'Onboarding checklist', text: 'A first-week checklist for a new teammate.', lines: [['callout', 'Welcome! Work through this list in your first week.'], ['h', 'Day one'], ['todo', 'Set up your accounts'], ['todo', 'Meet your team'], ['h', 'First week'], ['todo', 'Read the team docs'], ['todo', 'Pick up a first task']] },
  ] },
  { group: 'Databases', note: 'Add one from Templates, or type / on a page and choose a database.', items: [
    { kind: 'table', name: 'Tasks', text: 'With table, board and calendar views.', columns: ['Task', 'Status', 'Assignee', 'Due', 'Priority'], rows: [['Launch post', 'In progress', 'Ken', 'Fri', 'High'], ['Press kit', 'To do', 'Maya', 'Thu', 'Medium'], ['Invite list', 'Done', 'Sam', 'Mon', 'Low']] },
    { kind: 'table', name: 'Projects', text: 'With table, timeline and board views.', columns: ['Project', 'Status', 'Owner', 'Timeline'], rows: [['Website launch', 'Active', 'Maya', 'Mar 3 to 14'], ['Billing move', 'Planned', 'Priya', 'Mar 17 to 28']] },
    { kind: 'table', name: 'People directory', text: 'Who does what, and how to reach them.', columns: ['Name', 'Role', 'Email', 'Phone'], rows: [['Maya Chen', 'Product', 'maya@example.com', '555 0101'], ['Ken Ito', 'Engineering', 'ken@example.com', '555 0102']] },
  ] },
  { group: 'Pipelines', note: 'Choose one when you create a pipeline. Stages find the team with a matching name.', items: [
    { kind: 'pipeline', name: 'Product delivery', text: 'From design to release, with QA before anything ships.', stages: [{ name: 'Design', checks: ['Specs written', 'Design reviewed'] }, { name: 'Development', checks: ['Built', 'Code reviewed'] }, { name: 'QA', checks: ['Tested', 'Bugs fixed'] }, { name: 'Release', checks: ['Release notes', 'Shipped'] }] },
    { kind: 'pipeline', name: 'Content', text: 'Briefs become published pieces, with a review in between.', stages: [{ name: 'Brief', checks: ['Audience and goal agreed'] }, { name: 'Draft', checks: ['First draft'] }, { name: 'Review', checks: ['Facts checked', 'Approved'] }, { name: 'Publish', checks: ['Scheduled', 'Shared'] }] },
    { kind: 'pipeline', name: 'Sales to onboarding', text: 'A closed deal handed to the people who set the customer up.', stages: [{ name: 'Closed deal', checks: ['Contract signed', 'Handoff notes'] }, { name: 'Kickoff', checks: ['Kickoff call held'] }, { name: 'Setup', checks: ['Accounts created', 'Data imported'] }, { name: 'Live', checks: ['Customer confirmed'] }] },
    { kind: 'pipeline', name: 'Hiring', text: 'From the role being opened to the new person’s first week.', stages: [{ name: 'Sourcing', checks: ['Role described', 'Posted'] }, { name: 'Interviews', checks: ['Interviews done', 'Feedback in'] }, { name: 'Offer', checks: ['Offer approved', 'Offer accepted'] }, { name: 'Onboarding', checks: ['Accounts ready', 'Buddy assigned'] }] },
  ] },
  { group: 'Workflows', note: 'Start from these in Workflows, then change the words.', items: [
    { kind: 'workflow', name: 'Daily standup', text: 'Weekdays at 9:30, in the channel you choose.', when: 'Weekdays at 9:30', reply: 'Standup time! Reply in this thread: what did you do yesterday, what are you doing today, anything blocking you?' },
    { kind: 'workflow', name: 'Incident triage', text: 'A keyword opens the incident, and sev1 escalates it.', when: '!incident', reply: 'Incident logged. Post impact, start time, and owner in this thread.', also: ['!incident sev1', 'SEV1 declared. Page the on-call now and open a huddle in this channel.'] },
    { kind: 'workflow', name: 'IT help desk', text: 'Answers the common question before a person has to.', when: '!it', reply: 'Thanks, IT will pick this up. Include your device and what you tried.', also: ['!it password', 'For password resets, use the self-service portal, then reply here if it fails.'] },
    { kind: 'workflow', name: 'Celebrate wins', text: 'Gives good news a place to land.', when: '!win', reply: 'Nice work! Tell us what you shipped in this thread so the team can cheer.' },
  ] },
];

export interface Row { title: string; text: string }

export const PRICING = {
  included: [
    { title: 'Everyone you invite', text: 'There is no seat limit, and guests cost nothing either.' },
    { title: 'All of your history', text: 'Messages stay and stay searchable, unless an admin sets a retention period.' },
    { title: 'Every tool', text: 'Docs, databases, pipelines, whiteboards, huddles, workflows and Relay Bot.' },
    { title: 'Admin controls', text: 'Custom roles, user groups, audit log, legal hold and exports.' },
  ] as Row[],
  questions: [
    { title: 'Do I need a card?', text: 'No. There is nothing to pay and nowhere to enter one.' },
    { title: 'Is there a paid plan?', text: 'No. Every feature is on in every workspace.' },
    { title: 'What are the limits?', text: 'A file can be up to 10 MB, a huddle holds up to 6 people, and one person can own up to 20 workspaces.' },
    { title: 'Why is the first visit slow?', text: 'The server sleeps after about 15 idle minutes. Waking it can take up to a minute, and Relay keeps trying on its own.' },
    { title: 'Can I take my data with me?', text: 'Yes. Admins export people, channels, messages, canvases and lists as one file. Pages export as Markdown, databases as CSV.' },
  ] as Row[],
};

export const SECURITY: { id: string; title: string; text: string; rows: Row[] }[] = [
  { id: 'who-sees', title: 'Who can see what', text: 'The server checks every action. Hiding a button is never the only protection.', rows: [
    { title: 'Your direct messages', text: 'Other members cannot read them, or private channels they are not in.' },
    { title: 'Your email address', text: 'Visible to you and to admins, and to no other member.' },
    { title: 'What admins can export', text: 'The workspace’s chat data, including private channels and direct messages. Choose admins accordingly.' },
    { title: 'What admins cannot read', text: 'Your saved items, reminders and notification settings.' },
    { title: 'What Relay Bot repeats', text: 'Only messages that everyone reading its answer can already open.' },
  ] },
  { id: 'control', title: 'What admins control', text: 'Set in the Admin console, and written to the audit log.', rows: [
    { title: 'Who gets in', text: 'New workspaces are invite-only. Codes expire after 7 days and can be revoked sooner.' },
    { title: 'Roles', text: 'Owner, admin, member and guest, plus custom roles. Guests see only the channels they were added to.' },
    { title: 'Removal', text: 'A removed person is signed out of the workspace on every device at once, and cannot rejoin until an admin allows it.' },
    { title: 'Retention and legal hold', text: 'Choose how long messages are kept. Messages from people under legal hold are never deleted by retention.' },
    { title: 'Information barriers', text: 'Keep two groups from messaging or calling each other directly.' },
  ] },
  { id: 'privacy', title: 'Your data', text: 'What you can take, and what you can erase.', rows: [
    { title: 'Leave', text: 'Ends your sessions in that workspace and takes you out of its channels. Your messages stay under your name.' },
    { title: 'Delete your account', text: 'Erases your reactions, saved items, reminders and settings in that workspace. Your messages stay, credited to Deleted user.' },
    { title: 'Huddles', text: 'Sound and pictures travel directly between browsers wherever the network allows. Relay does not record the call.' },
    { title: 'Pictures in messages', text: 'Pictures from other sites come through Relay’s server, so those sites do not learn who is reading.' },
    { title: 'Cookies on this site', text: 'Google Analytics loads only if you choose Allow, and saying no removes its cookies. Change your mind under Cookie settings at the foot of any page.' },
  ] },
];

export const CHANGES: { month: string; items: { day: string; title: string; text: string }[] }[] = [
  { month: 'December 2026', items: [
    { day: '30', title: 'Whiteboards for whole sessions', text: 'Two tool bars, mind maps, templates, live tables and kanban boards, comments, voting, a timer, presenting and version history. Sticky notes become tasks.' },
    { day: '28', title: 'A new look', text: 'The workspace, the loading screen and the sign-in page match this site. If you prefer Apple’s look, it is still under Appearance.' },
    { day: '26', title: 'Tidier pages, menus and filters', text: 'One header on every page, an Overview that shows what needs you, and lists and code blocks in messages. Page options, mentions and filters got fixes.' },
    { day: '26', title: 'Tighter permissions', text: 'Relay Bot quotes only what every reader can open, and each custom role sees only the admin tools it needs.' },
  ] },
  { month: 'November 2026', items: [
    { day: '15', title: 'Spaces, teams and pipelines', text: 'Company workspaces with teams, custom roles and pipelines that pass work from one team to the next.' },
    { day: '4', title: 'Drag almost anything', text: 'Reorder cards, workspaces and channels, move tasks between columns, and drop files into the composer.' },
    { day: '4', title: 'A working calendar', text: 'Month, week and day views. Add an event, or drag it to another day.' },
    { day: '4', title: 'A Home of your own', text: 'Notes, to-do lists and links that belong to you, before you open any workspace.' },
    { day: '2', title: 'Settings that follow you', text: 'Unread position, notification levels and Do Not Disturb move with you between devices.' },
  ] },
  { month: 'October 2026', items: [
    { day: '27', title: 'Real huddles', text: 'Live sound and screen sharing in any channel, with notes posted when the call ends.' },
    { day: '27', title: 'Workflows on a schedule', text: 'Post at a set time, every day or on weekdays only.' },
    { day: '27', title: 'More than one workspace', text: 'Create workspaces and switch between them. Each has its own people, channels and settings.' },
    { day: '27', title: 'Alerts, phones and link previews', text: 'Browser notifications, a phone layout, and a card for the first link in a message.' },
  ] },
];
