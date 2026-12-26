import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ARTICLES, CATEGORIES, articleBySlug, closestArticles, editDistance, findArticles, headingsOf, markWords, neighbours, queryWords, searchArticles, type Block } from './help.ts';

const texts = (b: Block): string[] => ('p' in b ? [b.p] : 'h' in b ? [b.h] : 'note' in b ? [b.note] : 'ul' in b ? b.ul : b.ol);

test('every article has a unique url-safe slug, a real category, a summary and a body', () => {
  const slugs = ARTICLES.map((a) => a.slug);
  assert.equal(new Set(slugs).size, slugs.length);
  for (const a of ARTICLES) {
    assert.match(a.slug, /^[a-z0-9]+(-[a-z0-9]+)*$/, a.slug);
    assert.ok(CATEGORIES.some((c) => c.id === a.category), `${a.slug}: unknown category`);
    assert.ok(a.title.trim() && a.summary.trim() && a.body.length > 0, a.slug);
  }
});

test('every category has at least one article', () => {
  for (const c of CATEGORIES) assert.ok(ARTICLES.some((a) => a.category === c.id), c.id);
});

test('no empty text blocks, and backticks are always paired so code spans render', () => {
  for (const a of ARTICLES) {
    for (const t of a.body.flatMap(texts)) {
      assert.ok(t.trim(), `${a.slug}: empty block`);
      assert.equal((t.match(/`/g) ?? []).length % 2, 0, `${a.slug}: unpaired backtick in "${t.slice(0, 40)}"`);
    }
  }
});

test('articleBySlug finds an article and nothing else', () => {
  assert.equal(articleBySlug('huddles')?.title, 'Huddles: voice and screen sharing');
  assert.equal(articleBySlug('nope'), undefined);
  assert.equal(articleBySlug(''), undefined);
});

test('search ranks title matches first and ignores case and punctuation', () => {
  assert.equal(searchArticles('HUDDLES!')[0].slug, 'huddles');
  assert.equal(searchArticles('delete account')[0].slug, 'delete-account');
});

test('every word typed must match, so more words narrow the results', () => {
  const wide = searchArticles('email');
  const narrow = searchArticles('email 15 minutes');
  assert.ok(wide.length >= narrow.length && narrow.length > 0);
  assert.equal(narrow[0].slug, 'email-notifications');
  assert.deepEqual(searchArticles('email zzzzqq'), []);
});

test('search finds articles through their keywords and ignores empty queries', () => {
  assert.ok(searchArticles('gdpr').some((a) => a.slug === 'delete-account'));
  assert.deepEqual(searchArticles(''), []);
  assert.deepEqual(searchArticles('   '), []);
  assert.deepEqual(searchArticles('a'), []);
});

test('a title match ranks above articles that only mention the word', () => {
  assert.equal(searchArticles('calendar')[0].slug, 'calendar');
  assert.equal(searchArticles('search')[0].slug, 'search');
  assert.equal(searchArticles('workflow')[0].slug, 'workflows');
  assert.equal(searchArticles('roles')[0].slug, 'roles');
  // The three searches the help home suggests, and an abbreviation that only the keywords carry.
  assert.equal(searchArticles('invite people')[0].slug, 'create-workspace');
  assert.equal(searchArticles('mute a channel')[0].slug, 'notification-levels');
  assert.equal(searchArticles('reset password')[0].slug, 'sign-in');
  assert.equal(searchArticles('dm')[0].slug, 'direct-messages');
});

test('a slip in a word still finds the article', () => {
  assert.equal(searchArticles('hudle')[0].slug, 'huddles');
  assert.equal(searchArticles('calender')[0].slug, 'calendar');
  assert.equal(searchArticles('notifcation')[0].category, 'notify');
  assert.equal(searchArticles('delete acocunt')[0].slug, 'delete-account');
  assert.equal(searchArticles('sing in')[0].slug, 'sign-in');
});

test('typos are read within reason: short words, first letters and nonsense are left alone', () => {
  assert.deepEqual(searchArticles('xzq'), []);
  assert.deepEqual(searchArticles('zuddle'), []);
  assert.deepEqual(searchArticles('hippopotamus'), []);
});

test('a typed question is read by its subject', () => {
  assert.deepEqual(queryWords('How do I leave a workspace?'), ['leave', 'workspace']);
  assert.equal(searchArticles('How do I leave a workspace?')[0].slug, 'leave-workspace');
  assert.deepEqual(queryWords('who can'), ['who', 'can']);
});

test('results keep coming while a word is being typed', () => {
  for (const q of ['hu', 'hud', 'hudd', 'huddl', 'huddles']) assert.ok(searchArticles(q).some((a) => a.slug === 'huddles'), q);
});

test('editDistance counts a swap of two letters as one edit', () => {
  assert.equal(editDistance('form', 'from'), 1);
  assert.equal(editDistance('huddle', 'huddle'), 0);
  assert.equal(editDistance('canvas', 'canvases'), 2);
  assert.ok(editDistance('a', 'abcdef') > 2);
});

test('a hit shows the sentence that matched when the title and summary do not', () => {
  const hit = findArticles('hear yourself')[0];
  assert.equal(hit.article.slug, 'huddles');
  assert.match(hit.excerpt, /hear yourself/);
  assert.equal(findArticles('huddles')[0].excerpt, articleBySlug('huddles')!.summary);
});

test('closestArticles offers partial matches when no article has every word', () => {
  assert.deepEqual(findArticles('huddle zzzzqq'), []);
  assert.equal(closestArticles('huddle zzzzqq')[0].article.slug, 'huddles');
  assert.deepEqual(closestArticles('zzzzqq'), []);
});

test('markWords flags the matched words and keeps the text whole', () => {
  const parts = markWords('Huddles: voice and screen sharing', ['huddle', 'screen']);
  assert.deepEqual(parts.filter((p) => p.hit).map((p) => p.text), ['Huddle', 'screen']);
  assert.equal(parts.map((p) => p.text).join(''), 'Huddles: voice and screen sharing');
  // A short word is marked only where a word starts with it.
  assert.deepEqual(markWords('Admins and dms', ['dm']).filter((p) => p.hit).map((p) => p.text), ['dm']);
  assert.deepEqual(markWords('Plain', []), [{ text: 'Plain', hit: false }]);
});

test('previous and next stay inside the category and mirror each other', () => {
  for (const a of ARTICLES) {
    const { prev, next } = neighbours(a);
    for (const n of [prev, next]) assert.ok(!n || n.category === a.category, a.slug);
    if (next) assert.equal(neighbours(next).prev, a);
  }
});

test('headings in one article have ids that differ and work in a link', () => {
  for (const a of ARTICLES) {
    const ids = headingsOf(a).map((h) => h.id);
    assert.equal(new Set(ids).size, ids.length, a.slug);
    for (const id of ids) assert.match(id, /^[a-z0-9]+(-[a-z0-9]+)*$/, a.slug);
  }
});
