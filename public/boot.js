// Runs before the page paints. It lives in its own file so the Content-Security-Policy in vercel.json can refuse
// inline scripts. A snippet pasted into index.html will not run: put it here.

// Google tag (GTM-KDVRDZZX); index.html loads the tag itself.
window.dataLayer = window.dataLayer || [];
function gtag() { dataLayer.push(arguments); }
gtag('js', new Date());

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
