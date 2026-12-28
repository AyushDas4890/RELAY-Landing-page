// Which help articles go with which page. The page lists its guides, and each guide of a product page links back to it.
// Titles are repeated here so the product pages do not have to carry every article; guides.test.ts keeps them in step.
import { PAGES } from './routes.ts';

export const GUIDES_TITLE = 'Read the guides';

type Guide = [slug: string, title: string];
export const GUIDES: Record<string, Guide[]> = {
  '/overview': [['channels', 'Channels: public and private'], ['direct-messages', 'Direct messages'], ['threads', 'Threads'], ['formatting', 'Formatting, mentions and slash commands'], ['notification-levels', 'Notification levels and Do Not Disturb']],
  '/docs': [['pages', 'Pages: write docs, wikis and notes'], ['share-pages', 'Share a page or publish it'], ['page-history', 'Comments, history and verified pages'], ['whiteboards', 'Whiteboards'], ['import-export', 'Import and export pages']],
  '/projects': [['databases', 'Databases: tables, boards and other views'], ['automations-forms', 'Automations, buttons and forms'], ['calendar', 'Calendar'], ['pipelines', 'Pipelines: hand work between teams'], ['my-tasks', 'My tasks'], ['lists', 'Lists']],
  '/huddles': [['huddles', 'Huddles: voice and screen sharing']],
  '/workflows': [['workflows', 'Workflows'], ['reminders', 'Reminders and scheduled messages']],
  '/search': [['search', 'Search']],
  '/security': [['what-admins-see', 'What admins can see'], ['roles', 'Roles and permissions'], ['groups-barriers', 'User groups and information barriers'], ['retention-export', 'Retention, legal hold and exports'], ['delete-account', 'Delete your account']],
};

/** The product page a guide belongs to, if it has one. */
export const productPageOf = (slug: string) => PAGES.find((p) => GUIDES[p.path]?.some(([s]) => s === slug));
