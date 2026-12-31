// The site's own buttons. The primary one is built like the logo: a block with one loose pixel held by its corner,
// which hops to the other corner when you reach for it (site.css).
import type { MouseEvent, ReactNode } from 'react';

type Props = { children: ReactNode; kind?: 'primary' | 'quiet'; className?: string } & ({ href: string; onClick?: never } | { href?: never; onClick: (e: MouseEvent) => void });

export function Cta({ children, kind = 'primary', className, href, onClick }: Props) {
  const inside = <>{kind === 'primary' && <i aria-hidden />}{children}</>;
  const name = `cta is-${kind}${className ? ` ${className}` : ''}`;
  return href !== undefined ? <a className={name} href={href}>{inside}</a> : <button type="button" className={name} onClick={onClick}>{inside}</button>;
}
