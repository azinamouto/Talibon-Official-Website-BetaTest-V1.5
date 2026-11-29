import type { PointerEvent } from 'react';
import styles from './CitizenCharterPage.module.css';

export default function CharterDocumentCover({ pdfUrl }: { pdfUrl: string }) {
  function tilt(event: PointerEvent<HTMLAnchorElement>) {
    if (event.pointerType !== 'mouse' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    event.currentTarget.style.setProperty('--cover-y', `${x * 16}deg`);
    event.currentTarget.style.setProperty('--cover-x', `${-y * 12}deg`);
  }
  function reset(event: PointerEvent<HTMLAnchorElement>) {
    event.currentTarget.style.removeProperty('--cover-x');
    event.currentTarget.style.removeProperty('--cover-y');
  }
  return (
    <div className={styles.coverStage}>
      <a href={pdfUrl} target="_blank" rel="noopener noreferrer"
        aria-label="Open the 2025 Citizen's Charter PDF" className={styles.coverLink}
        onPointerMove={tilt} onPointerLeave={reset} onPointerCancel={reset}>
        <span className={`${styles.sheet} ${styles.backSheet}`} aria-hidden="true" />
        <span className={`${styles.sheet} ${styles.middleSheet}`} aria-hidden="true" />
        <span className={styles.frontSheet}>
          <span className={styles.coverHeader}>
            <img src={`${import.meta.env.BASE_URL}images/talibon-official-seal.png`} alt="Municipal seal of Talibon" width="34" height="34" />
            <span>Municipality of Talibon</span>
          </span>
          <span className={styles.coverBody}>
            <span className={styles.coverEdition}>2025 edition</span>
            <span className={styles.coverTitle}>Citizen's Charter</span>
            <span className={styles.coverLines} aria-hidden="true"><span /><span /><span /><span /></span>
          </span>
          <span className={styles.coverFooter}><span>Official publication</span><span>PDF</span></span>
        </span>
        <span className={styles.coverHint} aria-hidden="true">Click to open PDF</span>
      </a>
    </div>
  );
}
