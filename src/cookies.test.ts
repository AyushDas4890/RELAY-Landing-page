import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyticsCookies } from './cookies.ts';

test('only Google’s cookies are removed when someone says no', () => {
  assert.deepEqual(analyticsCookies('_ga=GA1.1; _ga_ABC=GS1; session=x; _gid=1; my_ga=2; _gcl_au=3'), ['_ga', '_ga_ABC', '_gid', '_gcl_au']);
  assert.deepEqual(analyticsCookies(''), []);
});
