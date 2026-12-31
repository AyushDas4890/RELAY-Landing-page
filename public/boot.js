// Runs before the page paints. It lives in its own file so the Content-Security-Policy in vercel.json can refuse
// inline scripts. A snippet pasted into index.html will not run: put it here.

// Google tag (GTM-KDVRDZZX). Fetched only for visitors who allowed analytics cookies (src/cookies.ts), once the page
// has loaded and gone idle, so it never competes with the first paint. A password reset link carries its token in the
// address and the tag reports addresses, so a page like that gets no tag and nothing in dataLayer.
window.dataLayer = window.dataLayer || [];
function gtag() { dataLayer.push(arguments); }
(function () {
  var path = location.pathname;
  try { path = decodeURIComponent(path); } catch (e) { /* a malformed address is compared as it is */ }
  if (/^\/+reset(\/|$)/i.test(path) || /[?&#]token=/i.test(location.href)) return;
  var loaded = false;
  function load() {
    if (loaded) return;
    loaded = true;
    gtag('js', new Date());
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtm.js?id=GTM-KDVRDZZX';
    document.head.appendChild(s);
  }
  window.addEventListener('relay:cookies-accepted', load);
  var choice = null;
  try { choice = localStorage.getItem('relay.cookies'); } catch (e) { /* storage blocked: not asked, so not allowed */ }
  if (choice !== 'yes') return;
  window.addEventListener('load', function () {
    // Safari has no requestIdleCallback.
    if (window.requestIdleCallback) requestIdleCallback(load, { timeout: 4000 });
    else setTimeout(load, 1500);
  });
})();

// Paint the stored theme and density before React mounts (mirrors useAppearance in src/appearance.ts).
(function () {
  var d = document.documentElement, t = 'system', n = 'comfortable';
  // Retired themes, by whether they were dark (same lists as migrateTheme in src/appearance.ts).
  var dark = ['notion-dark', 'minimal-dark', 'plum', 'moonlight', 'chrome', 'midnight', 'aurora', 'sunset'];
  var light = ['notion', 'minimal', 'overcast', 'meadow', 'switchboard', 'daylight'];
  try {
    var s = localStorage;
    t = s.getItem('relay.theme') || 'system';
    if (s.getItem('relay.density') === 'compact') n = 'compact';
  } catch (e) {}
  if (dark.indexOf(t) >= 0) t = 'apple-dark';
  else if (light.indexOf(t) >= 0) t = 'apple';
  else if (t !== 'apple' && t !== 'apple-dark') t = 'system';
  if (t === 'system') t = window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'apple-dark' : 'apple';
  d.setAttribute('data-theme', t);
  d.setAttribute('data-density', n);
})();

// The page's first words are in the HTML (build/pages.ts) and show at once. Where the opening animation is about to play
// they would flash before it, so they stay hidden there (same rule as introWanted in src/routes.ts).
(function () {
  if (location.pathname !== '/' || location.hash || window.innerWidth < 721) return;
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  try { if (sessionStorage.getItem('relay.introSeen')) return; } catch (e) { return; }
  document.documentElement.setAttribute('data-intro', '');
})();
