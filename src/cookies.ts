// The visitor's answer about analytics cookies. public/boot.js reads the same key and fetches the Google tag only
// after a yes, so nothing is measured before someone has chosen.
export type CookieChoice = 'yes' | 'no';
export const COOKIE_KEY = 'relay.cookies';
// boot.js listens for this to fetch the tag straight away; the footer sends the other one to ask again.
export const COOKIES_ACCEPTED = 'relay:cookies-accepted';
export const COOKIES_ASK = 'relay:cookies-ask';

export function cookieChoice(): CookieChoice | null {
  try {
    const v = localStorage.getItem(COOKIE_KEY);
    return v === 'yes' || v === 'no' ? v : null;
  } catch {
    return null; // Storage is blocked: nothing is remembered, so nothing is measured either.
  }
}

// The names Google's tags use, out of a document.cookie string.
export const analyticsCookies = (all: string): string[] =>
  all.split(';').map((c) => c.split('=')[0].trim()).filter((n) => /^_(ga|gid|gat|gcl)/.test(n));

export function chooseCookies(choice: CookieChoice): void {
  const before = cookieChoice();
  try {
    localStorage.setItem(COOKIE_KEY, choice);
  } catch (err) {
    console.warn('cookie choice could not be saved', err);
  }
  if (choice === 'yes') {
    window.dispatchEvent(new Event(COOKIES_ACCEPTED));
    return;
  }
  for (const name of analyticsCookies(document.cookie))
    for (const domain of ['', `; domain=${location.hostname}`, `; domain=.${location.hostname}`]) document.cookie = `${name}=; path=/; max-age=0${domain}`;
  // A tag that is already running stops only when the page starts again.
  if (before === 'yes') location.reload();
}
