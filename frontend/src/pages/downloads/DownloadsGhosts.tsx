import type { CSSProperties } from 'react';
import s from './DownloadsContent.module.css';

export default function DownloadsGhosts({ kind, title, message, loading = false }: { kind: 'files' | 'collections' | 'photos'; title?: string; message: string; loading?: boolean }) {
  return <div className={`${s.ghosts} ${s[kind + 'Ghosts'] ?? ''}`}>
    <div className={s.ghostGrid} aria-hidden="true">{Array.from({ length: kind === 'photos' ? 12 : 3 }, (_, index) => <div key={index} className={s.ghost} style={{ '--ghost-delay': `${index * 80}ms` } as CSSProperties}>
      <span /><div><span /><span /></div>
    </div>)}</div>
    <div className={s.ghostMessage} role={loading ? 'status' : undefined}>{title && <h3>{title}</h3>}<p>{message}</p></div>
  </div>;
}
