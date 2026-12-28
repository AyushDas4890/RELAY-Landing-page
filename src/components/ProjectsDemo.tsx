// The Projects demo: one set of tasks and five views of it. A status changed in any view shows in all of them,
// because they all read the same list. The rules for moving work along are in workspaceDemo.ts.
import { Fragment, useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { LayoutGroup, motion, useReducedMotion } from 'motion/react';
import { Avatar } from '@astryxdesign/core/Avatar';
import { Button } from '@astryxdesign/core/Button';
import { useMediaQuery } from '@astryxdesign/core/hooks';
import { STAGES, STATUSES, advance, nextStatus, pipelineOf, type Status, type Task } from '../workspaceDemo.ts';
import { Icon, type IconName } from './Icon.tsx';

type View = 'table' | 'board' | 'calendar' | 'timeline' | 'pipeline';
const VIEWS: [View, string][] = [['table', 'Table'], ['board', 'Board'], ['calendar', 'Calendar'], ['timeline', 'Timeline'], ['pipeline', 'Pipeline']];
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
const LONG_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

const TASKS: Task[] = [
  { id: 'pricing', title: 'Pricing page', owner: 'Priya Nair', status: 'In progress', start: 0, end: 2, stage: 0 },
  { id: 'notes', title: 'Release notes', owner: 'Ken Ito', status: 'To do', start: 2, end: 3, stage: 1 },
  { id: 'qa', title: 'QA pass', owner: 'Sam Ortiz', status: 'To do', start: 3, end: 4, stage: 2 },
  { id: 'email', title: 'Launch email', owner: 'Maya Chen', status: 'Done', start: 4, end: 4, stage: 2 },
];
// Sub-items sit under their parent row in the table.
interface Sub { id: string; parent: string; title: string; owner: string; status: Status }
const SUBS: Sub[] = [
  { id: 'hero', parent: 'pricing', title: 'Hero copy', owner: 'Priya Nair', status: 'Done' },
  { id: 'plans', parent: 'pricing', title: 'Plan table', owner: 'Ken Ito', status: 'In progress' },
];

// One colour and one mark per status, the same in every view.
const LOOK: Record<Status, { tint: string; icon: IconName }> = {
  'To do': { tint: 'tone-sand', icon: 'circle' },
  'In progress': { tint: 'tone-sun', icon: 'circleDot' },
  Done: { tint: 'tone-leaf', icon: 'checkCircle' },
};
const first = (name: string) => name.split(' ')[0];

// A status you can click. `compact` shows only the mark, where the space is tight.
export function StatusTag({ title, status, onChange, compact }: { title: string; status: Status; onChange: () => void; compact?: boolean }) {
  const next = nextStatus(status);
  return (
    <button type="button" className={`wk-tag ${LOOK[status].tint}${compact ? ' is-compact' : ''}`} aria-label={`${title}: ${status}. Change to ${next}`} title={`${status}. Click for ${next}`} onClick={onChange}>
      <Icon n={LOOK[status].icon} size={compact ? 18 : 14} />{!compact && status}
    </button>
  );
}

const Name = ({ t, fresh }: { t: { id: string; title: string; status: Status }; fresh: string | null }) => (
  <span className={`wk-name${t.status === 'Done' ? ' is-done' : ''}${fresh === t.id ? ' is-fresh' : ''}`}>{t.title}</span>
);

const stop = (e: ReactPointerEvent) => e.stopPropagation();

// A card on the board. A mouse drags it to another column; the two arrows do the same for touch and keyboard.
function BoardCard({ t, fresh, onMove, onOver, onDrop }: { t: Task; fresh: string | null; onMove: (dir: -1 | 1) => void; onOver: (x: number, y: number) => void; onDrop: (x: number, y: number) => void }) {
  const reduce = useReducedMotion();
  const touch = useMediaQuery('(pointer: coarse)');
  const [dragging, setDragging] = useState(false);
  const i = STATUSES.indexOf(t.status);
  return (
    <motion.div layout={!dragging && !reduce} layoutId={`board-${t.id}`} className={`wk-card ${LOOK[t.status].tint}${touch ? '' : ' is-draggable'}`} style={{ zIndex: dragging ? 5 : 1 }}
      drag={!touch} dragSnapToOrigin dragMomentum={false}
      onDragStart={() => setDragging(true)}
      onDrag={(e) => { if ('clientX' in e) onOver(e.clientX, e.clientY); }}
      onDragEnd={(e) => { setDragging(false); if ('clientX' in e) onDrop(e.clientX, e.clientY); }}
      whileDrag={{ rotate: reduce ? 0 : 2, scale: reduce ? 1 : 1.03, cursor: 'grabbing' }}
      transition={{ type: 'spring', stiffness: 420, damping: 38 }}>
      <Name t={t} fresh={fresh} />
      <span className="wk-owner"><Avatar name={t.owner} size={20} tooltip={false} /> {first(t.owner)}</span>
      <span className="wk-moves" onPointerDownCapture={stop}>
        {([-1, 1] as const).map((dir) => {
          const to = STATUSES[i + dir];
          return <button key={dir} type="button" data-move={`${t.id}:${dir}`} disabled={!to} aria-label={to ? `Move ${t.title} to ${to}` : `${t.title} cannot move further`} onClick={() => onMove(dir)}><Icon n={dir < 0 ? 'back' : 'chevron'} size={16} /></button>;
        })}
      </span>
    </motion.div>
  );
}

export function ProjectsDemo() {
  const uid = useId();
  const reduce = useReducedMotion();
  const [view, setView] = useState<View>('table');
  const [tasks, setTasks] = useState(TASKS);
  const [subs, setSubs] = useState(SUBS);
  const [open, setOpen] = useState(true);
  const [fresh, setFresh] = useState<string | null>(null);
  const [said, setSaid] = useState('');
  const [over, setOver] = useState<Status | null>(null);
  const [refocus, setRefocus] = useState<{ id: string; dir: number } | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const cols = useRef<Partial<Record<Status, HTMLDivElement | null>>>({});

  const change = (id: string, next: Task, say: string) => {
    setTasks((all) => all.map((t) => (t.id === id ? next : t)));
    setFresh(id);
    setSaid(say);
  };
  const setStatus = (t: Task, status: Status) => { if (status !== t.status) change(t.id, { ...t, status }, `${t.title} is now ${status}, in all five views.`); };
  const cycle = (t: Task) => setStatus(t, nextStatus(t.status));
  const forward = (t: Task) => {
    const next = advance(t);
    change(t.id, next, next.stage !== t.stage ? `${t.title} is waiting for ${STAGES[next.stage]} to accept it.` : `${t.title} is now ${next.status}, in all five views.`);
    setRefocus({ id: t.id, dir: 1 });
  };
  const columnAt = (x: number, y: number) => STATUSES.find((s) => {
    const r = cols.current[s]?.getBoundingClientRect();
    return r && x >= r.left && x <= r.right && y >= r.top - 32 && y <= r.bottom + 32;
  }) ?? null;

  // A card that moves is drawn again in its new column; focus follows it so the same key moves it on.
  useEffect(() => {
    if (!refocus) return;
    const panel = root.current?.querySelector('[role="tabpanel"]:not([inert])');
    const el = panel?.querySelector<HTMLElement>(`[data-move="${refocus.id}:${refocus.dir}"]:not(:disabled)`)
      ?? panel?.querySelector<HTMLElement>(`[data-move^="${refocus.id}:"]:not(:disabled)`)
      ?? panel?.querySelector<HTMLElement>(`[data-card="${refocus.id}"]`);
    el?.focus({ preventScroll: true });
  }, [refocus]);

  const onTabKey = (e: KeyboardEvent) => {
    const i = VIEWS.findIndex(([v]) => v === view);
    const to = { ArrowRight: (i + 1) % VIEWS.length, ArrowLeft: (i + VIEWS.length - 1) % VIEWS.length, Home: 0, End: VIEWS.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    setView(VIEWS[to][0]);
    document.getElementById(`${uid}tab-${VIEWS[to][0]}`)?.focus();
  };
  const restart = () => {
    setTasks(TASKS); setSubs(SUBS); setOpen(true); setFresh(null); setSaid('');
    document.getElementById(`${uid}tab-${view}`)?.focus();
  };
  const changed = tasks !== TASKS || subs !== SUBS;

  const render: Record<View, () => React.ReactNode> = {
    table: () => (
      <table className="wk-table is-wide">
        <thead><tr><th scope="col">Task</th><th scope="col" className="wk-owner-col">Owner</th><th scope="col">Status</th><th scope="col">Due</th></tr></thead>
        <tbody>
          {tasks.map((t) => {
            const mine = subs.filter((s) => s.parent === t.id);
            return (
              <Fragment key={t.id}>
                <tr>
                  <td><span className="wk-cell"><Name t={t} fresh={fresh} />
                    {mine.length > 0 && <button type="button" className="wk-subs" aria-expanded={open} aria-label={`${mine.length} sub-items of ${t.title}`} onClick={() => setOpen(!open)}><span className={`wk-caret ${open ? 'is-open' : ''}`}><Icon n="chevron" size={12} /></span>{mine.length}</button>}</span>
                    <small className="wk-owner-in">{first(t.owner)}</small></td>
                  <td className="wk-owner-col">{first(t.owner)}</td>
                  <td><StatusTag title={t.title} status={t.status} onChange={() => cycle(t)} /></td><td>{DAYS[t.end]}</td>
                </tr>
                {open && mine.map((s) => (
                  <tr key={s.id} className="wk-sub">
                    <td><Name t={s} fresh={fresh} /><small className="wk-owner-in">{first(s.owner)}</small></td>
                    <td className="wk-owner-col">{first(s.owner)}</td>
                    <td><StatusTag title={s.title} status={s.status} onChange={() => { const status = nextStatus(s.status); setSubs((all) => all.map((x) => (x.id === s.id ? { ...x, status } : x))); setFresh(s.id); setSaid(`${s.title} is now ${status}. It is a sub-item of ${t.title}.`); }} /></td><td>{DAYS[t.end]}</td>
                  </tr>
                ))}
              </Fragment>
            );
          })}
        </tbody>
        <tfoot><tr><td colSpan={4}><span><Icon n="repeat" size={16} /> A row template adds “Weekly update” here every Monday</span></td></tr></tfoot>
      </table>
    ),
    board: () => (
      <LayoutGroup id={`${uid}board`}>
        <div className="wk-board">
          {STATUSES.map((s) => {
            const here = tasks.filter((t) => t.status === s);
            return (
              <div key={s} ref={(el) => { cols.current[s] = el; }} className={`wk-col${over === s ? ' is-over' : ''}`} role="group" aria-label={`${s}, ${here.length}`}>
                <span className="wk-col-name" aria-hidden><Icon n={LOOK[s].icon} size={16} /> {s} <small>{here.length}</small></span>
                {here.map((t) => (
                  <BoardCard key={t.id} t={t} fresh={fresh}
                    onMove={(dir) => { setStatus(t, STATUSES[STATUSES.indexOf(t.status) + dir]); setRefocus({ id: t.id, dir }); }}
                    onOver={(x, y) => setOver(columnAt(x, y))}
                    onDrop={(x, y) => { const to = columnAt(x, y); setOver(null); if (to) setStatus(t, to); }} />
                ))}
                {here.length === 0 && <span className="wk-empty">No tasks</span>}
              </div>
            );
          })}
        </div>
      </LayoutGroup>
    ),
    calendar: () => (
      <div className="wk-cal">
        {DAYS.map((d, i) => {
          const due = tasks.filter((t) => t.end === i);
          return (
            <div key={d} className="wk-day" role="group" aria-label={`${LONG_DAYS[i]}, ${due.length} due`}><span className="wk-day-name" aria-hidden>{d}</span>
              <div className="wk-day-items">
                {due.map((t) => <div key={t.id} className={`wk-chip ${LOOK[t.status].tint}`}><StatusTag compact title={t.title} status={t.status} onChange={() => cycle(t)} /><Name t={t} fresh={fresh} /></div>)}
              </div>
            </div>
          );
        })}
      </div>
    ),
    timeline: () => (
      <div className="wk-timeline">
        <div className="wk-tl-row is-head" aria-hidden><span /><div className="wk-tl-days">{DAYS.map((d) => <span key={d}>{d}</span>)}</div></div>
        {tasks.map((t) => (
          <div key={t.id} className="wk-tl-row" role="group" aria-label={`${t.title}, ${LONG_DAYS[t.start]}${t.end > t.start ? ` to ${LONG_DAYS[t.end]}` : ''}`}>
            <span className="wk-tl-name"><Name t={t} fresh={fresh} /> <small>{first(t.owner)}</small></span>
            <div className="wk-tl-days">
              <span className={`wk-bar ${LOOK[t.status].tint}${t.start === t.end ? ' is-short' : ''}`} style={{ gridColumn: `${t.start + 1} / ${t.end + 2}` }}><StatusTag compact title={t.title} status={t.status} onChange={() => cycle(t)} /><small aria-hidden>{t.status}</small></span>
            </div>
          </div>
        ))}
      </div>
    ),
    pipeline: () => (
      <LayoutGroup id={`${uid}line`}>
        <div className="wk-line-view">
          {STAGES.map((st, i) => {
            const here = tasks.filter((t) => pipelineOf(t).stage === i);
            return (
              <div key={st} className="wk-station" style={{ '--k': i } as CSSProperties} role="group" aria-label={`Stage ${i + 1}, ${st}, ${here.length}`}>
                <span className="wk-col-name" aria-hidden>{i + 1}. {st} <small>{here.length}</small></span>
                {here.map((t) => {
                  const at = pipelineOf(t);
                  return (
                    <motion.div key={t.id} layout={!reduce} layoutId={`line-${t.id}`} transition={{ type: 'spring', stiffness: 420, damping: 38 }} className={`wk-card is-stop ${LOOK[t.status].tint}`} data-card={t.id} tabIndex={-1}>
                      <Name t={t} fresh={fresh} />
                      <small>{at.state} · {first(t.owner)}</small>
                      {at.action && <button type="button" className="wk-act" data-move={`${t.id}:1`} aria-label={`${at.action}${at.action === 'Hand off' ? ` to ${STAGES[at.stage + 1]}` : ''}: ${t.title}`} onClick={() => forward(t)}>{at.action}</button>}
                    </motion.div>
                  );
                })}
                {here.length === 0 && <span className="wk-empty">Nothing here</span>}
              </div>
            );
          })}
        </div>
      </LayoutGroup>
    ),
  };

  return (
    <div className="wk-demo" ref={root}>
      <div className="wk-views">
        <div className="wk-tabs" role="tablist" aria-label="View" onKeyDown={onTabKey}>
          {VIEWS.map(([v, label]) => <button key={v} type="button" role="tab" id={`${uid}tab-${v}`} aria-selected={v === view} aria-controls={`${uid}panel-${v}`} tabIndex={v === view ? 0 : -1} onClick={() => setView(v)}>{label}</button>)}
        </div>
        {/* Every view stays in the layout, stacked in one cell, so the page keeps its height when the view changes. */}
        <div className="wk-stack">
          {VIEWS.map(([v]) => <div key={v} role="tabpanel" id={`${uid}panel-${v}`} aria-labelledby={`${uid}tab-${v}`} inert={v !== view} className={v === view ? 'is-on' : undefined}>{render[v]()}</div>)}
        </div>
      </div>
      <div className="wk-foot">
        <span role="status">{said || 'Change a status or move a card, then switch the view.'}</span>
        {changed && <Button size="sm" variant="ghost" label="Start over" onClick={restart} />}
      </div>
    </div>
  );
}
