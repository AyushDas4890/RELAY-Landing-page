/** Names and what they mean, on ruled lines beside a heading that stays in view. */
export function Ledger({ title, text, rows }: { title: string; text?: string; rows: { title: string; text: string; code?: string }[] }) {
  return (
    <div className="ledger">
      <div className="ledger-head"><h2 className="t2">{title}</h2>{text && <p className="lede">{text}</p>}</div>
      <dl>{rows.map((r) => <div key={r.title}><dt>{r.title}{r.code && <code>{r.code}</code>}</dt><dd>{r.text}</dd></div>)}</dl>
    </div>
  );
}
