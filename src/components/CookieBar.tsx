import { useEffect, useRef, useState } from 'react';
import { chooseCookies, cookieChoice, COOKIES_ASK, type CookieChoice } from '../cookies.ts';

// Asks once about analytics cookies, without covering or blocking the page. "Cookie settings" in the footer
// brings it back.
export function CookieBar() {
  const [open, setOpen] = useState(() => cookieChoice() === null);
  const bar = useRef<HTMLElement>(null);
  const asked = useRef(false);
  useEffect(() => {
    const ask = () => { asked.current = true; setOpen(true); bar.current?.focus(); };
    window.addEventListener(COOKIES_ASK, ask);
    return () => window.removeEventListener(COOKIES_ASK, ask);
  }, []);
  // Focus moves here only when the visitor asked for it, never on arrival.
  useEffect(() => { if (open && asked.current) bar.current?.focus(); }, [open]);
  if (!open) return null;
  const choose = (choice: CookieChoice) => { setOpen(false); chooseCookies(choice); };
  const now = cookieChoice();
  return (
    <section ref={bar} className="cookie-bar" aria-label="Cookies" tabIndex={-1}>
      <p>
        <b>Can we use analytics cookies?</b> They tell us, through Google, which pages people visit. The site works the same either way.
        {now && ` Right now they are ${now === 'yes' ? 'on' : 'off'}.`}
      </p>
      <button type="button" onClick={() => choose('no')}>No thanks</button>
      <button type="button" onClick={() => choose('yes')}>Allow</button>
    </section>
  );
}
