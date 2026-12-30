// The Relay help center. Plain data, so the articles can be searched and tested without the UI.
// Every claim here describes what the app does today; keep it in step when behavior changes.

export type Block =
  | { p: string }
  | { h: string }
  | { ul: string[] }
  | { ol: string[] }
  | { note: string };

export interface Article {
  slug: string;
  title: string;
  category: string;
  summary: string;
  body: Block[];
  // Extra words people might search for that the text doesn't use.
  keywords?: string;
}

export const CATEGORIES: { id: string; label: string; blurb: string }[] = [
  { id: 'start', label: 'Get started', blurb: 'Sign in, join or create a workspace.' },
  { id: 'messaging', label: 'Messaging', blurb: 'Channels, DMs, threads, files and formatting.' },
  { id: 'tools', label: 'Tools', blurb: 'Huddles, canvases, lists, workflows and search.' },
  { id: 'docs', label: 'Docs and projects', blurb: 'Pages, databases, calendar and whiteboards.' },
  { id: 'notify', label: 'Notifications', blurb: 'Stay informed without the noise.' },
  { id: 'admin', label: 'For admins', blurb: 'Roles, invites, removal and compliance.' },
  { id: 'data', label: 'You and your data', blurb: 'Leave, delete, and what others can see.' },
  { id: 'help', label: 'Troubleshooting', blurb: 'When something does not look right.' },
];

export const ARTICLES: Article[] = [
  {
    slug: 'sign-in',
    title: 'Sign in and join a workspace',
    category: 'start',
    summary: 'Sign in with GitHub, then join or create a workspace.',
    keywords: 'login account password reset github invite code join',
    body: [
      { ol: [
        'Open Relay and choose Get started.',
        'Choose Continue with GitHub and approve the request. GitHub asks which account to use.',
        'There is no separate Relay password. To reset your password, do it on GitHub.',
      ] },
      { h: 'Which workspace you land in' },
      { ul: [
        'If you already belong to a workspace, Relay opens it. Switch to another one from your Home page.',
        'Every workspace is private. You join one only with an invite link or code from someone in it.',
        'New to Relay? Your Home page offers two choices: create a company workspace (you become its owner) or paste an invite.',
      ] },
      { note: 'Home also shows a short checklist for your first day: start or join a workspace, add a picture, find a connection, join a space and send your first message.' },
    ],
  },
  {
    slug: 'create-workspace',
    title: 'Create a workspace and invite people',
    category: 'start',
    summary: 'Start your own space in a few seconds and bring your team in.',
    keywords: 'new workspace invite link owner',
    body: [
      { ol: [
        'Open the workspace name at the top of the sidebar and choose Create workspace. New to Relay? Choose Create a company workspace on your Home page.',
        'Give it a name. You become its owner. You can own up to 20.',
        'Choose Invite people to share a link. Each link carries a code that can be revoked later.',
      ] },
      { p: 'New workspaces start invite-only. Admins can open sign-up to anyone who signs in from the Admin console, on the Invites tab.' },
      { p: 'Switch between your workspaces from the same menu, or from the workspace tiles on your Home page.' },
    ],
  },
  {
    slug: 'channels',
    title: 'Channels: public and private',
    category: 'messaging',
    summary: 'Channels keep a topic in one place.',
    keywords: 'channel browse join private public topic star',
    body: [
      { p: 'Public channels can be found and joined by everyone in the workspace. Posting in a public channel joins it automatically. Private channels are visible only to their members, and any member can add other people.' },
      { ul: [
        'Create one with Add channels in the sidebar. Names are lowercase letters, numbers, dashes and underscores.',
        'Star a channel from its header to pin it to the top of your sidebar.',
        'Admins can make a channel admins-only for posting. People can still read it and react.',
        'Guests only see the channels they have been added to.',
      ] },
    ],
  },
  {
    slug: 'direct-messages',
    title: 'Direct messages',
    category: 'messaging',
    summary: 'Talk privately with one person, or a small group.',
    keywords: 'dm private chat connect connection request group',
    body: [
      { p: 'Pick a name under Direct messages, or choose a person in People, to open a conversation. Only the two of you can see it in Relay.' },
      { p: 'You can message someone once you are connected: send a request from Connections, and the conversation opens when they accept. Relay Bot is always available.' },
      { p: 'To talk to more than one person, choose New group in Messages and pick two to seven of your connections. Only the people in it can read it.' },
      { p: 'Your role must allow direct messages, and if an information barrier separates you from someone, Relay does not let you message or huddle with them. If someone has left the workspace you can still read the old conversation but cannot send to them.' },
      { note: 'Workspace admins can export the workspace’s chat data, which includes direct messages. See What admins can see.' },
    ],
  },
  {
    slug: 'threads',
    title: 'Threads',
    category: 'messaging',
    summary: 'Reply to one message without crowding the channel.',
    body: [
      { p: 'Hover over a message and choose Reply in thread (the speech bubble). Replies open in a panel on the right and show a reply count under the original message.' },
      { p: 'You are notified about replies in threads you started, and about mentions in any thread you can see.' },
    ],
  },
  {
    slug: 'formatting',
    title: 'Formatting, mentions and slash commands',
    category: 'messaging',
    summary: 'Bold, code, quotes, @mentions and shortcuts that start with a slash.',
    keywords: 'markdown bold italic code mention @ slash command remind topic shrug',
    body: [
      { h: 'Formatting' },
      { ul: [
        '`**bold**`, `_italic_` and `~~strikethrough~~`. Put a backtick on each side of a word to show it as `code`.',
        'Three backticks open a code block. A line that starts with `>` is a quote.',
        'Type @ and pick a person, or a user group, to mention them.',
      ] },
      { h: 'Slash commands' },
      { ul: [
        '`/remind me <what> in <10m | 2h | 1d>` sets a reminder that arrives as a message from Relay Bot.',
        '`/topic <text>` changes the channel topic.',
        '`/huddle` starts a huddle in the channel.',
        '`/summarize` recaps the channel or thread. `/recap` sends you a recap of the last day.',
        '`/explain <term>` looks for what your workspace has said about a term.',
        '`/me <text>` and `/shrug` post as you.',
      ] },
    ],
  },
  {
    slug: 'files',
    title: 'Files, links and previews',
    category: 'messaging',
    summary: 'Share up to five files per message, and see link previews.',
    keywords: 'upload attachment image video audio clip',
    body: [
      { ul: [
        'Attach files with the plus button, or record an audio or screen clip from the composer.',
        'Each file can be up to 10 MB, and a message can carry up to five.',
        'The first link in a message gets a preview card with its title and image when the site provides one.',
        'On a text file, choose Summarize to get a short summary posted in a thread.',
      ] },
    ],
  },
  {
    slug: 'edit-delete',
    title: 'Edit, delete, pin and save',
    category: 'messaging',
    summary: 'Fix a typo, remove a message, pin what matters, save it for later.',
    keywords: 'edit delete pin save later flag report',
    body: [
      { ul: [
        'You can edit your own messages while you are still allowed to post in that channel. Edited messages are marked (edited).',
        'You can delete your own messages. Admins can delete anyone\'s, and the deletion is recorded in the audit log.',
        'Pin a message to mark it and list it in the channel details. Only members of the channel can pin or unpin.',
        'Save a message (Save for later) to find it under Later. Saved items are private to you.',
        'Flag for admin review tells admins about a message, with a short reason.',
      ] },
    ],
  },
  {
    slug: 'huddles',
    title: 'Huddles: voice and screen sharing',
    category: 'tools',
    summary: 'Talk and share your screen straight from a channel or DM.',
    keywords: 'call audio voice video screen share webrtc microphone mute turn',
    body: [
      { p: 'Choose Huddle in a channel or DM, or type `/huddle`. Audio and screens travel directly between browsers, so a huddle works best with a handful of people: up to 6 can be in one at a time.' },
      { ul: [
        'Allow the microphone when your browser asks.',
        'Mute yourself, and share your screen, from the huddle bar.',
        'If you open Relay in a second tab, joining from there moves you to that tab so you never hear yourself.',
        'When a huddle of 2 minutes or more ends, or someone wrote in the channel during it, Relay Bot posts a short note with who joined.',
      ] },
      { note: 'Behind some strict networks the direct connection can fail. Relay falls back to a public relay server and retries automatically.' },
    ],
  },
  {
    slug: 'pages',
    title: 'Pages: write docs, wikis and notes',
    category: 'docs',
    summary: 'A page is a document. Type / on any line to add a block.',
    keywords: 'page doc document wiki notes block slash editor heading todo toggle callout code columns notion',
    body: [
      { ol: [
        'Choose New page on Home, or the + next to a section in the sidebar.',
        'Give it a title. Then type / on an empty line to pick a block: a heading, a to-do, a toggle, a callout, code, two columns, a table and more.',
        'Type @ to mention a person, link another page or add a date.',
      ] },
      { ul: [
        'Change the icon, the cover, the font, small text or full width from the top of the page.',
        'Drag a block by its handle to move it. The handle menu also has Turn into, Color, Duplicate and Delete.',
        'Pages can hold pages. Drag a page in the sidebar to move it inside another one.',
        'Several people can edit one page at once. Everyone sees the changes as they happen.',
      ] },
      { note: 'Start from a ready-made page under Templates: meeting notes, project plan, wiki home, 1:1 notes, retrospective and more.' },
    ],
  },
  {
    slug: 'databases',
    title: 'Databases: tables, boards and other views',
    category: 'docs',
    summary: 'Track tasks or anything else in rows and columns, then look at them as a board, calendar or timeline.',
    keywords: 'database table board kanban list gallery calendar timeline chart feed view filter sort group property column relation rollup formula notion clickup',
    body: [
      { p: 'A database is a table where every row is also a page. Choose New database on Home, or pick a preset under Templates: Tasks, Projects, Notes, Reading list or People directory.' },
      { h: 'Columns' },
      { p: 'Add a column (a property) from the table header. Types include text, number, select, status, multi-select, date, person, checkbox, link, email, phone, formula, relation, rollup and button.' },
      { h: 'Views' },
      { ul: [
        'One database can have many views: table, board, list, gallery, calendar, timeline, chart and feed.',
        'Each view has its own filter, sort and grouping. Your changes stay yours until you choose Save for everyone.',
        'Open any row to see it as a page, with its properties at the top.',
        'Choose Add sub-item on a row to break it into smaller rows. Sub-items sit under their parent row.',
      ] },
      { note: 'To put a database inside a page, type / and choose Table view, or Linked view of database to show one that already exists.' },
    ],
  },
  {
    slug: 'automations-forms',
    title: 'Automations, buttons and forms',
    category: 'docs',
    summary: 'Let a database update itself, and collect answers as new rows.',
    keywords: 'automation trigger action button form survey request intake template row',
    body: [
      { ul: [
        'Automations: open the database settings and choose Automations. When a row is added, or a property changes, Relay can set another property or send someone a notification.',
        'Buttons: add a button column. Clicking it in a row sets a value or notifies someone, in one step.',
        'Forms: choose Form in the database settings, pick the fields and which are required. Teammates fill it in inside Relay, and each answer becomes a new row.',
        'Public form link: turn it on in the form settings to let anyone with the link answer, without an account. Only simple fields are shown to them, such as text, choices, dates and contact details.',
        'Row templates: save a set of values once, then pick it from the New menu to start a row prefilled.',
        'Repeating rows: make a template repeat every day, on chosen weekdays, or monthly, and Relay adds the row for you at that time.',
      ] },
    ],
  },
  {
    slug: 'calendar',
    title: 'Calendar',
    category: 'docs',
    summary: 'Every dated item you can see, in one month, week or day view.',
    keywords: 'calendar schedule date due deadline month week day event',
    body: [
      { p: 'Open Calendar from Home or the sidebar. It shows every row with a date from the databases you can open.' },
      { ul: [
        'Switch between month, week and day.',
        'Drag an item to another day to change its date, or drag its edge to change how long it runs.',
        'Choose which databases show on the calendar.',
        'Choose Subscribe to get a private link for Google Calendar, Outlook or Apple Calendar. It refreshes about every hour. Anyone with the link can read it, so keep it to yourself.',
      ] },
    ],
  },
  {
    slug: 'pipelines',
    title: 'Pipelines: hand work between teams',
    category: 'docs',
    summary: 'Move a piece of work from team to team, with a checklist at each stage.',
    keywords: 'pipeline handoff hand off accept send back take back stage team checklist your turn board blocked needs attention workflow process',
    body: [
      { p: 'A pipeline is a line of teams. An item is one piece of work moving down the line. Each stage belongs to one team: that team ticks its checklist, then hands the item off to the next team, who accepts it or sends it back.' },
      { ul: [
        'Your turn shows only what your team needs to do now: items to accept, items sent back to you, items ready to hand off, and blocked items.',
        'Board shows every stage as a column. Items waiting to be accepted sit at the stage of the team that must accept them.',
        'Open an item to see one main button for its next step, the stage it is on, its checklist, and who is on it.',
        'Hand off asks the next team to accept it. You can take it back until they do. Send back always needs a reason, and the reason stays on the item until it is handed off again.',
        'Mark an item blocked when something outside the team is stopping it. Everyone sees the reason.',
        'How it works explains each pipeline in plain words: its stages, teams and checklists.',
      ] },
      { p: 'People who manage pipelines set them up in a few steps (Basics, Stages, Check), picking a team for every stage. Needs attention lists items that are blocked, overdue, not accepted for two days, or have nobody on them.' },
    ],
  },
  {
    slug: 'my-tasks',
    title: 'My tasks',
    category: 'docs',
    summary: 'Everything assigned to you, wherever it lives, in one list.',
    keywords: 'my tasks assigned to me todo due overdue today list',
    body: [
      { p: 'Open My tasks from the sidebar. It gathers database rows that name you, channel tasks, pipeline items and open decisions, and groups them by when they are due.' },
      { ul: [
        'Groups: Overdue, Today, Next 7 days, Later and No due date.',
        'Finished work drops off the list.',
        'Select a task to open it where it lives.',
      ] },
    ],
  },
  {
    slug: 'whiteboards',
    title: 'Whiteboards',
    category: 'docs',
    summary: 'Sketch, plan and decide together, then turn sticky notes into tasks.',
    keywords: 'whiteboard board canvas draw sketch sticky shapes arrows diagram brainstorm miro figjam mind map flowchart kanban timeline vote timer present template stamp highlighter eraser',
    body: [
      { p: 'Choose + in the sidebar, then Whiteboard. Everyone who can open the page sees the same board and each other’s cursors.' },
      { ul: [
        'The bar on the left holds what goes on the board: sticky notes, text, shapes, connectors, frames and sections, pen, highlighter, eraser, stamps, mind maps, tables, pictures, files and links.',
        'The bar along the bottom holds what happens around it: undo, templates, comments, the timer, votes, presenting and version history.',
      ] },
      { h: 'Plan on the board' },
      { ul: [
        'Mind map: while an idea is selected, Tab adds one under it and Enter one beside it. The map arranges itself.',
        'Flowchart: select a shape and press one of its dots to add the next step, already connected. Double-click a connector to label it.',
        'Tables, kanban boards and timelines are Relay databases. A change on the board changes the real tasks.',
        'Select sticky notes and choose Make tasks to add them to a task list.',
      ] },
      { h: 'Run a session' },
      { ul: [
        'Timer: everyone sees the same time.',
        'Vote: give each person a number of votes. They stay hidden until you end the vote.',
        'Follow someone by choosing their picture at the top. Moving your own view stops it.',
        'Present shows each frame as a slide.',
      ] },
      { h: 'Comments, access and history' },
      { ul: [
        'Use the comment tool on a shape or an empty spot, then reply and resolve like on a page.',
        'People with view access look, those who can comment also react and vote, and editors draw.',
        'Version history keeps up to 25 earlier versions. Preview one, then restore it.',
      ] },
    ],
  },
  {
    slug: 'share-pages',
    title: 'Share a page or publish it',
    category: 'docs',
    summary: 'Give people access to a page, or put a read-only copy on the web.',
    keywords: 'share access permission view comment edit full access publish public link web teamspace private',
    body: [
      { p: 'Choose Share at the top of a page. Add a person, a group or the whole workspace, and pick what they can do: view, comment, edit or full access.' },
      { ul: [
        'Pages in a teamspace are shared with its members. Pages under Private are yours until you share them.',
        'Choose Publish to the web for a public, read-only link. It shows the page without comments, names or history. Turn it off from the same place.',
      ] },
      { note: 'Teamspaces are spaces for a team, with their own pages and members. They can be open, closed or private.' },
    ],
  },
  {
    slug: 'page-history',
    title: 'Comments, history and verified pages',
    category: 'docs',
    summary: 'Discuss a page, undo a change, and show that a page is up to date.',
    keywords: 'comment reply resolve suggest edit version history restore undo verify verified trash favorite',
    body: [
      { ul: [
        'Comments: comment on a whole page or one block. Reply, resolve or delete. Mention someone with @ to notify them.',
        'Suggested edits: people who can comment but not edit can suggest a change for an editor to accept.',
        'Page history: open it from the page menu to preview the last 25 versions and restore one.',
        'Verify page (90 days): people with full access can mark a page as checked. Others see a Verified badge until it expires.',
        'Move to trash: deleted pages wait in Trash, where you can restore them.',
      ] },
    ],
  },
  {
    slug: 'import-export',
    title: 'Import and export pages',
    category: 'docs',
    summary: 'Bring in Markdown or CSV files, and take pages out as Markdown.',
    keywords: 'import export markdown md csv canvas list convert move',
    body: [
      { ul: [
        'Under Templates, choose Import to turn a Markdown file into a page, or a CSV file into a database.',
        'The same place turns a channel canvas into a page and a channel list into a database.',
        'From the page menu, choose Export as Markdown. Databases export their rows as CSV.',
      ] },
    ],
  },
  {
    slug: 'connections',
    title: 'Connections',
    category: 'start',
    summary: 'Connect with people you work with, wherever they are.',
    keywords: 'connection connect request accept decline block people network handle',
    body: [
      { p: 'A connection is what lets two people send each other direct messages. Open Connections, find someone by name, by @handle or by their full email address, and send a request. When they accept, you are connected.' },
      { ul: [
        'Accept, decline or withdraw requests from the same page. You get a notification for each request.',
        'You can remove a connection or block someone at any time.',
      ] },
    ],
  },
  {
    slug: 'canvases',
    title: 'Canvases',
    category: 'tools',
    summary: 'A shared document that lives in a channel.',
    keywords: 'canvas document notes wiki edit',
    body: [
      { p: 'Open the Canvas tab in a channel to write a document everyone in that channel can read and edit. It supports headings, lists and the same formatting as messages.' },
      { ul: [
        'Only members of the channel can edit its canvas. If you are not a member, join the channel first.',
        'Changes save as you type and appear for everyone live.',
        'Two people editing the same canvas at once overwrite each other\'s latest keystrokes, so agree who is writing.',
      ] },
    ],
  },
  {
    slug: 'lists',
    title: 'Lists',
    category: 'tools',
    summary: 'A small task board for each channel.',
    keywords: 'list tasks todo kanban assignee due',
    body: [
      { p: 'Open the List tab to track tasks as To do, In progress or Done, with an assignee and a due date.' },
      { ul: [
        'Add a task with the box at the top. Change its status with the checkbox or the dropdown.',
        'Only members of the channel can change the list.',
        'Each change affects one task, so two people working on different tasks never overwrite each other.',
      ] },
    ],
  },
  {
    slug: 'workflows',
    title: 'Workflows',
    category: 'tools',
    summary: 'Teach Relay Bot to reply on its own.',
    keywords: 'automation bot trigger keyword schedule join template branch',
    body: [
      { p: 'A workflow is a trigger and a reply. Open Workflows from the More menu in the left rail, build one, and press Publish.' },
      { ul: [
        'Keyword: the bot replies when a message contains a word, in one channel or in any channel.',
        'Join: the bot posts when someone joins a channel.',
        'Schedule: the bot posts at a set time each day, optionally weekdays only.',
        'Branch: add a condition and a second reply for messages that also contain another word.',
      ] },
      { h: 'Who can change a workflow' },
      { p: 'A workflow belongs to the person who published it. Only they, or an admin, can edit or delete it. If you publish a list that includes other people\'s workflows, theirs are left unchanged. The starter workflows that come with a workspace can be changed by admins only.' },
    ],
  },
  {
    slug: 'search',
    title: 'Search',
    category: 'tools',
    summary: 'Find messages, channels and people from anywhere.',
    keywords: 'find ctrl k command k palette question answer',
    body: [
      { p: 'Press Ctrl+K (Cmd+K on a Mac), or click the bar at the top. Type to find people, channels, pages, files and messages. End your query with a question mark to get a short answer drawn from the messages loaded in your browser.' },
      { note: 'Message search covers the whole history of every channel you can see, not only what is on screen.' },
    ],
  },
  {
    slug: 'reminders',
    title: 'Reminders and scheduled messages',
    category: 'tools',
    summary: 'Have Relay nudge you, or send a message later.',
    keywords: 'remind schedule later send',
    body: [
      { ul: [
        '`/remind me stretch in 10m` sends you a message from Relay Bot in 10 minutes.',
        'Choose Schedule in the composer to send your message later: in 1 minute, 30 minutes, 1 hour, 3 hours or tomorrow.',
        'See and cancel what is pending under Scheduled messages in the More menu. You can have up to 100.',
        'A scheduled message is checked again when it is due. If you have lost access to the channel by then, it is not sent.',
      ] },
    ],
  },
  {
    slug: 'notification-levels',
    title: 'Notification levels and Do Not Disturb',
    category: 'notify',
    summary: 'Choose what is worth a ping. Your choices follow you to every device.',
    keywords: 'mute channel dnd pause snooze alerts desktop unread',
    body: [
      { h: 'Per channel' },
      { ul: [
        'All new posts: a desktop alert for every message.',
        'Just mentions (the default): DMs, mentions of you or your groups, and replies in threads you started.',
        'Mute: no alerts, and the channel is dimmed in your sidebar.',
      ] },
      { h: 'Do Not Disturb' },
      { p: 'Choose the bell at the top right and pause notifications for 30 minutes, 1 hour, 4 hours or until tomorrow at 9:00. A moon appears on your avatar while it is on.' },
      { h: 'Saved on the server' },
      { p: 'Your unread position, channel levels and Do Not Disturb are stored in your account for that workspace. Sign in on another browser or device and they are already there, and changes show up on your other tabs within a moment.' },
    ],
  },
  {
    slug: 'email-notifications',
    title: 'Email notifications',
    category: 'notify',
    summary: 'Hear about mentions and DMs when you are away.',
    keywords: 'email offline away mention digest unsubscribe',
    body: [
      { p: 'If you are not connected to Relay, you can get an email when someone mentions you or sends you a direct message.' },
      { ul: [
        'Messages are batched: the first one starts a 2-minute wait and everything in that window arrives as one email.',
        'You will not be emailed again for 15 minutes after one is sent.',
        'No email is sent if you came back, read the message, muted the channel or have Do Not Disturb on.',
        'You are never emailed about a channel you cannot see.',
        'Turn it off in Profile & preferences by clearing Email me about mentions and DMs when I\'m away.',
      ] },
      { note: 'Email is only sent if the person running your Relay server has set up an email provider. If you never receive any, ask your workspace owner.' },
    ],
  },
  {
    slug: 'other-devices',
    title: 'Using Relay on more than one device',
    category: 'notify',
    summary: 'Pick up where you left off on your phone, laptop or another browser.',
    keywords: 'phone mobile sync tablet browser',
    body: [
      { p: 'Sign in with the same account anywhere. Your channels, saved items, sidebar sections, stars, reminders, unread position, channel notification levels and Do Not Disturb come with you.' },
      { p: 'Things that belong to the screen stay on that device: theme, accent color and background.' },
      { p: 'You can also install Relay as an app. In Chrome or Edge, use the install button in the address bar. On a phone, choose Add to Home Screen from the browser menu.' },
    ],
  },
  {
    slug: 'roles',
    title: 'Roles and permissions',
    category: 'admin',
    summary: 'Who can do what.',
    keywords: 'owner admin member guest permissions role',
    body: [
      { ul: [
        'Owner: everything an admin can do, plus granting or removing admin and owner roles. A workspace always keeps at least one owner.',
        'Admin: settings, invites, groups, removing members and guests, analytics, exports, legal holds, flagged messages and renaming the workspace.',
        'Member: read and post in channels they can see, create channels, use every tool.',
        'Guest: only the channels they have been added to. Only admins can add guests to channels.',
      ] },
      { p: 'The server checks every action against these rules. Hiding a button in the app is never the only protection.' },
      { p: 'Email addresses are visible to admins and to the person themselves, not to other members.' },
    ],
  },
  {
    slug: 'invites',
    title: 'Invites and open sign-up',
    category: 'admin',
    summary: 'Decide who can join.',
    keywords: 'invite code link open invite-only',
    body: [
      { ul: [
        'Invite-only: new people need a valid code. This is the default for new workspaces.',
        'Open: anyone who signs in can join. An admin turns this on in the Admin console, on the Invites tab.',
        'Create and revoke codes on the same tab. Codes expire after 7 days. Revoking one stops it working for new people; it does not remove anyone already inside.',
      ] },
    ],
  },
  {
    slug: 'removing-people',
    title: 'Removing people',
    category: 'admin',
    summary: 'Cut someone off at once, and let them back in later if you choose.',
    keywords: 'remove kick ban restore',
    body: [
      { p: 'In the Admin console, open Members and choose Remove next to a person.' },
      { ul: [
        'They are signed out of the workspace on every device immediately.',
        'They cannot rejoin, even through an open workspace or an invite code, until you choose Allow back in.',
        'Their old messages stay, under their name. Direct messages are kept for the other person.',
        'Only an owner can remove an admin or another owner. Nobody can remove themselves this way; they use Leave workspace.',
        'Every removal and restore is written to the audit log.',
      ] },
    ],
  },
  {
    slug: 'groups-barriers',
    title: 'User groups and information barriers',
    category: 'admin',
    summary: 'Mention a team in one go, and keep two groups apart.',
    keywords: 'group handle barrier compliance separation',
    body: [
      { p: 'Create groups in the Admin console. Mention a whole group with its @handle.' },
      { p: 'Under Policies you can pair two groups as an information barrier. People in one group cannot send direct messages to, or huddle with, people in the other.' },
    ],
  },
  {
    slug: 'retention-export',
    title: 'Retention, legal hold and exports',
    category: 'admin',
    summary: 'Keep what you must, delete what you should, take a copy.',
    keywords: 'retention legal hold export audit log compliance flagged',
    body: [
      { ul: [
        'Retention: choose how many days to keep messages. Older ones are deleted. Messages from people under legal hold are never deleted by retention.',
        'Legal hold: while on, edited and deleted messages from that person are preserved and included in exports. A person under legal hold cannot delete their account.',
        'Export: Export all data downloads the workspace’s people, channels, messages, canvases, lists and groups as one file. Pages and databases export on their own, as Markdown and CSV. Each export is logged.',
        'Audit log: privileged actions are recorded with who did them and when. Find it in the Admin console.',
        'Flagged messages: review and dismiss, or remove, messages people have reported.',
      ] },
    ],
  },
  {
    slug: 'leave-workspace',
    title: 'Leave a workspace',
    category: 'data',
    summary: 'Step away without losing the history.',
    keywords: 'leave exit quit',
    body: [
      { p: 'Open the workspace name and choose Leave workspace.' },
      { ul: [
        'You are removed from the channels you were in, and your sessions on every device end.',
        'Your messages stay in the workspace under your name.',
        'If the workspace is open, or you have an invite, you can rejoin later and start fresh.',
        'If you are the only owner, make someone else an owner first.',
      ] },
    ],
  },
  {
    slug: 'delete-account',
    title: 'Delete your account',
    category: 'data',
    summary: 'Erase your personal data from a workspace.',
    keywords: 'delete erase remove data gdpr anonymize',
    body: [
      { p: 'Open the workspace name and choose Delete my account. This cannot be undone.' },
      { h: 'What happens' },
      { ul: [
        'Your messages stay in the conversation, now credited to Deleted user, so threads still make sense.',
        'Your reactions, saved items, sidebar sections, stars, reminders, notification settings and read position are erased.',
        'You are removed from channels and user groups.',
        'The audit log keeps a record that the account was deleted, because that log exists to be a complete history.',
      ] },
      { h: 'What it does not do' },
      { ul: [
        'It affects one workspace. To leave others, delete in each.',
        'It does not delete your GitHub account.',
        'Mentions of your name inside other people\'s messages are not rewritten.',
        'It is refused while you are under legal hold, or if you are the only owner.',
      ] },
    ],
  },
  {
    slug: 'what-admins-see',
    title: 'What admins can see',
    category: 'data',
    summary: 'Plain answers about privacy.',
    keywords: 'privacy private dm export admin visibility email',
    body: [
      { ul: [
        'Other members cannot read your direct messages, or private channels you are not in.',
        'Your email address is visible to admins and to you, and to no other member.',
        'Admins can export the workspace’s chat data. That file includes private channels and direct messages. Treat admin access accordingly.',
        'Admins can see who flagged what, the audit log, and which messages are under legal hold.',
        'Admins cannot read your saved items, reminders or notification settings.',
      ] },
    ],
  },
  {
    slug: 'slow-start',
    title: 'Relay is slow to open or says it is connecting',
    category: 'help',
    summary: 'The server sleeps when nobody uses it.',
    keywords: 'slow connecting loading wake sleep offline',
    body: [
      { p: 'On a free host the Relay server goes to sleep after about 15 idle minutes. The first visit can take up to a minute while it wakes. The page keeps retrying on its own; you do not need to refresh.' },
      { p: 'If it still does not connect after two minutes, check your internet connection and try again.' },
    ],
  },
  {
    slug: 'no-alerts',
    title: 'I am not getting alerts',
    category: 'help',
    summary: 'A short checklist.',
    keywords: 'notifications desktop alerts not working permission',
    body: [
      { ol: [
        'Allow notifications for the site when your browser asks, or in the browser\'s site settings.',
        'Check the bell at the top right: if a moon is on your avatar, Do Not Disturb is on.',
        'Check the channel\'s level. Muted channels never alert.',
        'Desktop alerts need Relay open in a tab. When it is closed, email notifications cover mentions and DMs if your server has them set up.',
      ] },
    ],
  },
  {
    slug: 'cannot-edit',
    title: 'I cannot post, edit or change something',
    category: 'help',
    summary: 'The usual reasons.',
    keywords: 'permission denied cannot post edit canvas list pin read-only',
    body: [
      { ul: [
        'Join the channel. Canvases, lists and pins can only be changed by its members.',
        'The channel may be admins-only for posting. That also blocks editing your older messages there.',
        'An information barrier may separate you from the person you are messaging.',
        'You may be a guest, who can use only the channels they were added to.',
        'A workflow you did not publish can be changed only by its creator or an admin.',
        'Cannot message someone directly? Connect with them first (see Connections), and check that your role allows direct messages.',
      ] },
    ],
  },
];

export const articleBySlug = (slug: string): Article | undefined => ARTICLES.find((a) => a.slug === slug);

// Text of one block, for searching.
const blockText = (b: Block): string => ('p' in b ? b.p : 'h' in b ? b.h : 'note' in b ? b.note : 'ul' in b ? b.ul.join(' ') : b.ol.join(' '));

// The articles before and after this one in its category, in the order the help center lists them.
export function neighbours(a: Article): { prev?: Article; next?: Article } {
  const list = ARTICLES.filter((x) => x.category === a.category);
  const i = list.indexOf(a);
  return { prev: list[i - 1], next: list[i + 1] };
}

// The headings of an article with the id each one gets on the page, so a link can point at it.
export const headingId = (text: string): string => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const headingsOf = (a: Article): { id: string; text: string }[] => a.body.flatMap((b) => ('h' in b ? [{ id: headingId(b.h), text: b.h }] : []));

// ---------- Search ----------

export interface SearchHit {
  article: Article;
  // The line to show under the title: the summary, or the sentence that matched when the title and summary did not.
  excerpt: string;
  // The words as they are spelled in the articles, for marking. A typo is listed as the word it was read as.
  words: string[];
}

const tokens = (text: string): string[] => text.toLowerCase().replace(/[’']/g, '').split(/[^a-z0-9]+/).filter(Boolean);
// Small words in a typed question ("how do I leave a workspace") that say nothing about the subject.
const SMALL = new Set('an and are at be by can do does for from get how in is it me my of on or the to we what when where which who why with you your'.split(' '));

// The words that count in a query. A query of only small words ("who can") is searched as typed.
export function queryWords(query: string): string[] {
  const all = [...new Set(tokens(query))].filter((w) => w.length > 1);
  const telling = all.filter((w) => !SMALL.has(w));
  return telling.length ? telling : all;
}

// How many edits turn one word into the other, where swapping two neighbouring letters is one edit. Stops past `max`.
export function editDistance(a: string, b: string, max = 2): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let before: number[] = [], row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      const same = a[i - 1] === b[j - 1] ? 0 : 1;
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + same);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) next[j] = Math.min(next[j], before[j - 2] + 1);
    }
    before = row; row = next;
  }
  return row[b.length];
}

const WEIGHT = { title: 12, keys: 8, summary: 5, body: 2 };
type Field = keyof typeof WEIGHT;
type Indexed = { a: Article; fields: Record<Field, string[]> };
const cache = new WeakMap<Article, Indexed>();
function indexOf(a: Article): Indexed {
  let x = cache.get(a);
  if (!x) cache.set(a, x = { a, fields: { title: tokens(a.title), keys: tokens(a.keywords ?? ''), summary: tokens(a.summary), body: tokens(a.body.map(blockText).join(' ')) } });
  return x;
}

// How well a word typed fits a word in an article: the word itself, the start of it (still typing), or inside it.
const fit = (typed: string, word: string): number => (word === typed ? 1 : word.startsWith(typed) ? 0.7 : typed.length > 3 && word.includes(typed) ? 0.4 : 0);

// The words a typo most likely meant: the closest ones the articles use. One slip in a short word, two in a long one,
// and never in the first letter, which people rarely miss.
function corrections(typed: string, index: Indexed[]): string[] {
  const max = typed.length < 4 ? 0 : typed.length < 8 ? 1 : 2;
  if (!max) return [];
  let best = max, found = new Set<string>();
  for (const { fields } of index) for (const w of Object.values(fields).flat()) {
    if (w[0] !== typed[0] || w.length < 4) continue;
    // The start of a longer word counts too, so results do not vanish halfway through typing it.
    const d = Math.min(editDistance(typed, w, best), typed.length > 5 && w.length > typed.length ? editDistance(typed, w.slice(0, typed.length), best) : best + 1);
    if (d < best) { best = d; found = new Set([w]); } else if (d === best) found.add(w);
  }
  return [...found];
}

function search(query: string, articles: Article[], every: boolean): SearchHit[] {
  const index = articles.map(indexOf);
  const typed = queryWords(query);
  const known = (w: string) => index.some(({ fields }) => Object.values(fields).some((ws) => ws.some((x) => fit(w, x) >= 0.7)));
  // Each word typed is looked for as it is. One that no article uses, or starts a word with, is read as a typo first
  // ("sing in"), and only then looked for inside longer words.
  const terms = typed.map((w) => {
    const meant = known(w) ? [] : corrections(w, index);
    return meant.length ? { any: meant, worth: 0.6, least: 0.7 } : { any: [w], worth: 1, least: 0 };
  });
  const phrase = tokens(query).join(' ');
  const hits: { hit: SearchHit; score: number; i: number }[] = [];
  index.forEach(({ a, fields }, i) => {
    let score = 0, matched = 0;
    for (const t of terms) {
      let word = 0;
      for (const f of Object.keys(WEIGHT) as Field[]) word += WEIGHT[f] * Math.max(0, ...fields[f].map((x) => Math.max(0, ...t.any.map((w) => fit(w, x)).filter((n) => n >= t.least))));
      if (word > 0) matched += 1;
      score += word * t.worth;
    }
    if (!matched || (every && matched < terms.length)) return;
    if (typed.length > 1 && fields.title.join(' ').includes(phrase)) score += WEIGHT.title;
    const words = [...new Set(terms.flatMap((t) => t.any))];
    hits.push({ hit: { article: a, excerpt: excerptOf(a, words), words }, score: every ? score : score + matched * 100, i });
  });
  return hits.sort((x, y) => y.score - x.score || x.i - y.i).map((h) => h.hit);
}

function excerptOf(a: Article, words: string[]): string {
  const count = (text: string) => { const ws = tokens(text); return words.filter((w) => ws.some((x) => fit(w, x) > 0)).length; };
  if (count(`${a.title} ${a.summary}`) > 0) return a.summary;
  let best = a.summary, most = 0;
  const lines = a.body.flatMap((b) => ('ul' in b ? b.ul : 'ol' in b ? b.ol : [blockText(b)]));
  for (const line of lines.flatMap((l) => l.split(/(?<=[.?!])\s+/))) { const n = count(line); if (n > most) { best = line; most = n; } }
  return best.replace(/`/g, '');
}

// Words in the title count most, then the keywords and summary, then the body. Every word that counts has to appear
// somewhere in the article, so adding words narrows the results.
export const findArticles = (query: string, articles: Article[] = ARTICLES): SearchHit[] => search(query, articles, true);
export const searchArticles = (query: string, articles: Article[] = ARTICLES): Article[] => findArticles(query, articles).map((h) => h.article);

// For a query nothing matches in full: the articles that match most of it.
export const closestArticles = (query: string, limit = 3): SearchHit[] => search(query, ARTICLES, false).slice(0, limit);

// Cuts a text into pieces, with the matched words flagged so they can be marked. The start of a word is enough;
// a match inside a word marks just that part.
export function markWords(text: string, words: string[]): { text: string; hit: boolean }[] {
  const pick = [...words].sort((a, b) => b.length - a.length);
  if (!pick.length) return [{ text, hit: false }];
  // Words are only letters and digits (tokens), so they are safe inside a pattern.
  const re = new RegExp(`(\\b(?:${pick.join('|')})|${pick.filter((w) => w.length > 3).join('|') || '(?!)'})`, 'gi');
  return text.split(re).map((t, i) => ({ text: t, hit: i % 2 === 1 })).filter((p) => p.text);
}
