// A channel as a small window: what the interactive parts of the site (FirstMinute.tsx, Teams.tsx, Tryouts.tsx) happen in.
import { useEffect, useRef, type ReactNode } from 'react';
import { Avatar } from '@astryxdesign/core/Avatar';
import { BotFace } from './Robot.tsx';
import { Icon } from './Icon.tsx';
import '../tryouts.css';

export function Room({ channel, title, aside, children, foot }: { channel: string; title?: ReactNode; aside?: ReactNode; children: ReactNode; foot?: ReactNode }) {
  return (
    <div className="room">
      <div className="room-head">{title}<b># {channel}</b>{aside && <span>{aside}</span>}</div>
      {children}
      {foot && <div className="room-foot">{foot}</div>}
    </div>
  );
}

/** The conversation. New lines are read out, and the feed keeps its newest line in view. */
export function Feed({ children, count }: { children: ReactNode; count: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { const el = ref.current; if (el) el.scrollTop = el.scrollHeight; }, [count]);
  return <div className="room-feed" ref={ref} role="log" aria-label="Conversation">{children}</div>;
}

/** One message. Without a name it is a line from the channel itself, such as somebody joining. */
export function Line({ who, children, tag }: { who?: string; children: ReactNode; tag?: string }) {
  if (!who) return <p className="room-event">{children}</p>;
  return (
    <div className={`room-line${who === 'Relay Bot' ? ' is-bot' : ''}`}>
      {who === 'Relay Bot' ? <BotFace size={28} /> : <Avatar name={who} size="sm" tooltip={false} />}
      <div><b>{who}</b>{tag && <small>{tag}</small>}<p>{children}</p></div>
    </div>
  );
}

export function Composer({ label, placeholder, value, onChange, onSend, max = 80 }: { label: string; placeholder: string; value: string; onChange: (v: string) => void; onSend: () => void; max?: number }) {
  return (
    <form className="room-composer" onSubmit={(e) => { e.preventDefault(); onSend(); }}>
      <input type="text" aria-label={label} placeholder={placeholder} value={value} maxLength={max} autoComplete="off" onChange={(e) => onChange(e.target.value)} />
      <button type="submit" aria-label="Send" disabled={!value.trim()}><Icon n="send" size={18} /></button>
    </form>
  );
}
