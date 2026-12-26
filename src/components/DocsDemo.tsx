// The Docs demo: a small page that works like one in Relay. Every line can be edited, "/" opens the block menu,
// Enter and Backspace split and join lines, to-dos tick and toggles open. The rules are in workspaceDemo.ts.
import { useCallback, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode, type SyntheticEvent } from 'react';
import { Avatar } from '@astryxdesign/core/Avatar';
import { Button } from '@astryxdesign/core/Button';
import { VisuallyHidden } from '@astryxdesign/core/VisuallyHidden';
import { BLOCK_MENU, addBlock, chooseBlock, editBlock, isLine, joinBlock, matchBlocks, nextStatus, slashQuery, splitBlock, typeText, type BlockKind, type Doc, type DocBlock, type Status } from '../workspaceDemo.ts';
import { Icon, type IconName } from './Icon.tsx';
import { StatusTag } from './ProjectsDemo.tsx';

const ICONS: Record<BlockKind, IconName> = { text: 'text', heading: 'heading', todo: 'checkSquare', bullet: 'bullets', toggle: 'toggle', callout: 'bulb', quote: 'quote', code: 'code', table: 'layout', divider: 'divider' };
const LABEL = Object.fromEntries(BLOCK_MENU.map((b) => [b.kind, b.label])) as Record<BlockKind, string>;

const TITLE = 'Launch plan';
const START: Omit<DocBlock, 'id'>[] = [
  { kind: 'text', text: 'We ship v2 on Friday. This page is the plan, and it stays up to date.' },
  { kind: 'heading', text: 'Before launch' },
  { kind: 'todo', text: 'Agree the pricing page copy', done: true },
  { kind: 'todo', text: 'Finish the release notes' },
  { kind: 'todo', text: 'Send the launch email' },
  { kind: 'toggle', text: 'Why Friday?', open: false, detail: 'QA signs off on Thursday, so there is a night to spare if something turns up.' },
  { kind: 'callout', text: 'Pricing stays the same as v1.' },
  { kind: 'text', text: '' },
];
const startDoc = (next = 0): Doc => ({ blocks: START.map((b, k) => ({ ...b, id: next + k })), next: next + START.length, caret: null });

// The buttons put words in the block, so one tap shows what it looks like.
const BUTTONS: { kind: BlockKind; fill: Partial<DocBlock> }[] = [
  { kind: 'heading', fill: { text: 'Launch day' } },
  { kind: 'todo', fill: { text: 'Book the launch review' } },
  { kind: 'toggle', fill: { text: 'What if QA finds a bug?', detail: 'We hold the release and say so in #product-team the same day.' } },
  { kind: 'callout', fill: { text: 'Support has the FAQ from Thursday.' } },
  { kind: 'table', fill: {} },
  { kind: 'divider', fill: {} },
];

// A text field as tall as its words. The hidden copy in ::after sets the height, the textarea fills it.
function Line({ id, value, label, placeholder, onText, ...rest }: {
  id?: string; value: string; label: string; placeholder?: string; onText: (value: string, caret: number) => void;
} & Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, 'onChange' | 'value' | 'id' | 'placeholder'>) {
  return (
    <span className="wk-line" data-text={`${value || placeholder || ''} `}>
      <textarea {...rest} id={id} rows={1} value={value} placeholder={placeholder} aria-label={label} onChange={(e) => onText(e.target.value, e.target.selectionStart)} />
    </span>
  );
}

function TableBlock() {
  const [rows, setRows] = useState<{ title: string; owner: string; status: Status }[]>([
    { title: 'Pricing page', owner: 'Priya', status: 'In progress' },
    { title: 'Release notes', owner: 'Ken', status: 'To do' },
    { title: 'Launch email', owner: 'Maya', status: 'To do' },
  ]);
  return (
    <table className="wk-table">
      <thead><tr><th scope="col">Task</th><th scope="col">Owner</th><th scope="col">Status</th></tr></thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.title}><td>{r.title}</td><td>{r.owner}</td>
            <td><StatusTag title={r.title} status={r.status} onChange={() => setRows((all) => all.map((x) => (x === r ? { ...x, status: nextStatus(x.status) } : x)))} /></td></tr>
        ))}
      </tbody>
    </table>
  );
}

interface Menu { id: number; from: number; to: number; query: string }

export function DocsDemo() {
  const uid = useId();
  const [doc, setDoc] = useState(startDoc);
  const [title, setTitle] = useState(TITLE);
  const [changed, setChanged] = useState(false);
  const [focused, setFocused] = useState<number | null>(null);
  const [menu, setMenu] = useState<Menu | null>(null);
  const [active, setActive] = useState(0);
  const [up, setUp] = useState(false);
  const [said, setSaid] = useState('');
  const page = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const lastLine = useRef<number | null>(null);
  // The "/" that Escape closed the menu for; it stays closed until that "/" is gone.
  const shut = useRef('');

  const fieldId = (id: number) => `${uid}line-${id}`;
  const field = useCallback((id: number) => document.getElementById(`${uid}line-${id}`) as HTMLTextAreaElement | null, [uid]);
  const apply = (next: Doc) => { setDoc(next); setChanged(true); };

  useLayoutEffect(() => {
    if (!doc.caret) return;
    const el = field(doc.caret.id);
    if (!el) return;
    el.focus();
    if (doc.caret.at === 'all') el.select(); else el.setSelectionRange(doc.caret.at, doc.caret.at);
  }, [doc.caret, field]);

  const options = menu ? matchBlocks(menu.query) : [];
  const optionId = (k: BlockKind) => `${uid}option-${k}`;
  const picked = options[Math.min(active, options.length - 1)];

  // The menu opens above the line when there is no room under it (short window, phone keyboard).
  const openAt = menu?.id;
  useLayoutEffect(() => {
    if (openAt === undefined) return;
    const line = field(openAt)?.getBoundingClientRect();
    const height = list.current?.offsetHeight ?? 0;
    if (line) setUp(line.bottom + height + 12 > (window.visualViewport?.height ?? window.innerHeight) && line.top > height + 72);
  }, [openAt, field]);
  useLayoutEffect(() => {
    // Scrolls the list itself, never the page.
    const box = list.current, el = box?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!box || !el) return;
    if (el.offsetTop < box.scrollTop) box.scrollTop = el.offsetTop - 4;
    else if (el.offsetTop + el.offsetHeight > box.scrollTop + box.clientHeight) box.scrollTop = el.offsetTop + el.offsetHeight - box.clientHeight + 4;
  }, [active, menu]);

  const readSlash = (b: DocBlock, value: string, caret: number) => {
    const q = b.kind === 'code' ? null : slashQuery(value, caret);
    if (!q) { shut.current = ''; if (menu) setMenu(null); return; }
    if (shut.current === `${b.id}:${q.from}`) return;
    if (menu && menu.id === b.id && menu.query === q.query && menu.from === q.from) return;
    const found = matchBlocks(q.query);
    setMenu({ id: b.id, from: q.from, to: caret, query: q.query });
    setActive(0);
    setSaid(found.length ? `${found.length} block${found.length === 1 ? '' : 's'}. ${found[0].label}. Use the arrow keys, then Enter.` : `No block called ${q.query}`);
  };

  const choose = (kind: BlockKind) => {
    if (!menu) return;
    apply(chooseBlock(doc, menu.id, kind, menu.from, menu.to));
    setMenu(null);
    setSaid(`${LABEL[kind]} added`);
  };

  // A mouse click carries on typing in the new block. A tap or a key press leaves focus on the button, so a phone
  // keyboard does not jump up and several blocks can be added in a row.
  const add = (kind: BlockKind, fill: Partial<DocBlock>, e: MouseEvent) => {
    const next = addBlock(doc, lastLine.current, kind, fill);
    const type = e.detail > 0 && !window.matchMedia('(pointer: coarse)').matches;
    apply(type ? next : { ...next, caret: null });
    lastLine.current = next.caret?.id ?? null;
    setMenu(null);
    setSaid(`${LABEL[kind]} added`);
  };

  const step = (id: number, dir: -1 | 1) => {
    const lines = [...(page.current?.querySelectorAll<HTMLTextAreaElement>('.wk-doc textarea') ?? [])];
    const to = lines[lines.findIndex((el) => el.id === fieldId(id)) + dir];
    if (!to) return false;
    to.focus();
    const end = dir < 0 ? to.value.length : 0;
    to.setSelectionRange(end, end);
    return true;
  };

  const onKey = (b: DocBlock, e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.nativeEvent.isComposing) return;
    const el = e.currentTarget, from = el.selectionStart, bare = !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey;
    if (menu && options.length) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const next = (Math.min(active, options.length - 1) + (e.key === 'ArrowDown' ? 1 : options.length - 1)) % options.length;
        setActive(next);
        return;
      }
      if (e.key === 'Enter' || (e.key === 'Tab' && !e.shiftKey)) { e.preventDefault(); choose(picked.kind); return; }
    }
    if (menu && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); shut.current = `${b.id}:${menu.from}`; setMenu(null); setSaid('Block menu closed'); return; }
    if (e.key === 'Enter' && b.kind !== 'code') {
      e.preventDefault();
      apply(splitBlock(el.selectionEnd > from ? editBlock(doc, b.id, { text: b.text.slice(0, from) + b.text.slice(el.selectionEnd) }) : doc, b.id, from));
    } else if (e.key === 'Backspace' && from === 0 && el.selectionEnd === 0) {
      const next = joinBlock(doc, b.id);
      if (next !== doc) { e.preventDefault(); apply(next); }
    } else if (bare && (e.key === 'ArrowUp' || e.key === 'ArrowDown') && from === el.selectionEnd) {
      // Between lines only when the caret has nowhere left to go inside this one.
      const single = el.scrollHeight < 2 * parseFloat(getComputedStyle(el).lineHeight);
      const dir = e.key === 'ArrowUp' ? -1 : 1;
      if ((single || from === (dir < 0 ? 0 : el.value.length)) && step(b.id, dir)) e.preventDefault();
    }
  };

  const last = doc.blocks[doc.blocks.length - 1];
  const line = (b: DocBlock, placeholder?: string) => {
    const open = menu?.id === b.id;
    const combo = open && options.length > 0;
    return (
      <Line id={fieldId(b.id)} value={b.text} label={b.kind === 'text' ? 'Text. Type / for blocks' : LABEL[b.kind]}
        placeholder={placeholder ?? (b.kind === 'text' ? (b === last || focused === b.id ? 'Type / for blocks' : undefined) : LABEL[b.kind])}
        onText={(value, caret) => { apply(typeText(doc, b.id, value, caret)); readSlash(b, value, caret); }}
        onSelect={(e: SyntheticEvent<HTMLTextAreaElement>) => { const el = e.currentTarget; if (el.selectionStart === el.selectionEnd) readSlash(b, el.value, el.selectionStart); }}
        onKeyDown={(e) => onKey(b, e)}
        onFocus={() => { setFocused(b.id); lastLine.current = b.id; }}
        onBlur={() => { setFocused(null); setMenu(null); }}
        // The line is a plain text field until "/" makes it the search box of a list.
        {...(combo ? { role: 'combobox', 'aria-expanded': true, 'aria-controls': `${uid}menu`, 'aria-activedescendant': optionId(picked.kind), 'aria-autocomplete': 'list' as const } : {})} />
    );
  };

  const body = (b: DocBlock): ReactNode => {
    switch (b.kind) {
      case 'todo': return (
        <div className={`wk-todo${b.done ? ' is-done' : ''}`}>
          <input type="checkbox" checked={!!b.done} aria-label={`Done: ${b.text || 'to-do'}`} onChange={() => apply(editBlock({ ...doc, caret: null }, b.id, { done: !b.done }))} />
          {line(b)}
        </div>
      );
      case 'toggle': return (
        <div className="wk-toggle">
          <button type="button" aria-expanded={!!b.open} aria-label={`Details for ${b.text || 'toggle'}`} onClick={() => apply(editBlock({ ...doc, caret: null }, b.id, { open: !b.open }))}>
            <span className={`wk-caret ${b.open ? 'is-open' : ''}`}><Icon n="chevron" size={16} /></span>
          </button>
          {line(b)}
          {b.open && <div className="wk-detail"><Line value={b.detail ?? ''} label={`Details of ${b.text || 'toggle'}`} placeholder="Add the detail here" onText={(detail) => apply(editBlock({ ...doc, caret: null }, b.id, { detail }))} /></div>}
        </div>
      );
      case 'bullet': return <div className="wk-bullet"><span aria-hidden />{line(b)}</div>;
      case 'callout': return <div className="wk-callout"><Icon n="bulb" size={18} />{line(b)}</div>;
      case 'table': return <TableBlock />;
      case 'divider': return <hr className="wk-hr" />;
      default: return line(b);
    }
  };

  const restart = () => {
    setDoc(startDoc(doc.next)); setTitle(TITLE); setChanged(false); setMenu(null); setSaid('The page is back to how it started');
    lastLine.current = null;
    page.current?.focus({ preventScroll: true });
  };

  return (
    <div className="wk-demo">
      <div className="wk-page" ref={page} tabIndex={-1} role="group" aria-label="Example page. Every line can be edited">
        <div className="wk-crumbs" aria-hidden>
          <span><Icon n="building" size={14} /> Product</span><span>/</span><span>{title.trim() || 'Untitled'}</span>
          <span className="wk-here"><Avatar name="Maya Chen" size={24} tooltip={false} /><Avatar name="Ken Ito" size={24} tooltip={false} /></span>
        </div>
        <div className="wk-head">
          <span className="wk-icon" aria-hidden><Icon n="compass" size={26} /></span>
          <input className="wk-title" value={title} maxLength={60} placeholder="Untitled" aria-label="Page title" onChange={(e) => { setTitle(e.target.value); setChanged(true); }}
            onKeyDown={(e) => { const first = doc.blocks.find((b) => isLine(b.kind)); if ((e.key === 'Enter' || e.key === 'ArrowDown') && first) { e.preventDefault(); field(first.id)?.focus(); } }} />
        </div>
        <div className="wk-doc">
          {doc.blocks.map((b) => (
            <div key={b.id} className={`wk-b is-${b.kind}${b === last && b.kind === 'text' && !b.text && focused !== b.id ? ' is-waiting' : ''}${menu?.id === b.id ? ' has-menu' : ''}`}>
              {body(b)}
              {menu?.id === b.id && (
                <div className={`wk-menu${up ? ' is-up' : ''}`} ref={list} onMouseDown={(e) => e.preventDefault()}>
                  {options.length > 0 ? (
                    <div role="listbox" id={`${uid}menu`} aria-label="Blocks">
                      {options.map((o, k) => (
                        <div key={o.kind} id={optionId(o.kind)} role="option" aria-selected={o === picked} className="wk-option" onMouseMove={() => { if (o !== picked) setActive(k); }} onClick={() => choose(o.kind)}>
                          <span className="wk-option-icon"><Icon n={ICONS[o.kind]} size={18} /></span>
                          <span><b>{o.label}</b><small>{o.hint}</small></span>
                        </div>
                      ))}
                    </div>
                  ) : <p className="wk-none">No block called “{menu.query}”</p>}
                </div>
              )}
            </div>
          ))}
        </div>
        {/* A click on the empty paper under the text goes to the last line, as in the app. */}
        <div className="wk-rest" aria-hidden onClick={() => { if (last && isLine(last.kind)) { field(last.id)?.focus(); } }} />
      </div>
      <div className="wk-picker" role="group" aria-label="Add a block">
        {BUTTONS.map((b) => <Button key={b.kind} size="sm" variant="secondary" label={LABEL[b.kind]} icon={<Icon n={ICONS[b.kind]} size={14} />} onClick={(e) => add(b.kind, b.fill, e)} />)}
        {changed && <Button size="sm" variant="ghost" label="Start over" onClick={restart} />}
      </div>
      <VisuallyHidden as="div" role="status">{said}</VisuallyHidden>
    </div>
  );
}
