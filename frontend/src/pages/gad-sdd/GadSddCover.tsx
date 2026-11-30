import type { PointerEvent } from 'react';
import communityTogether from '../../assets/home-gad-sdd/community-together.jpg';
import communitySteps from '../../assets/home-gad-sdd/community-steps.jpg';
import charter from '../CitizenCharterPage.module.css';
import s from './GadSddPage.module.css';

export default function GadSddCover({ url }: { url: string }) {
  function tilt(event: PointerEvent<HTMLElement>) {
    if (event.pointerType !== 'mouse' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - .5;
    const y = (event.clientY - bounds.top) / bounds.height - .5;
    event.currentTarget.style.setProperty('--cover-y', `${x * 16}deg`);
    event.currentTarget.style.setProperty('--cover-x', `${-y * 12}deg`);
  }
  function reset(event: PointerEvent<HTMLElement>) {
    event.currentTarget.style.removeProperty('--cover-y'); event.currentTarget.style.removeProperty('--cover-x');
  }
  const contents = <>
    <span className={`${charter.sheet} ${charter.backSheet}`} aria-hidden="true" />
    <span className={`${charter.sheet} ${charter.middleSheet}`} aria-hidden="true" />
    <span className={`${charter.frontSheet} ${s.front}`} aria-hidden="true">
      <span className={s.browserBar}><span className={s.dots}><i /><i /><i /></span><span className={s.address}>GAD-SDD</span></span>
      <span className={s.coverBody}><span className={s.coverTitle}>GAD-SDD</span><span className={s.coverSubtitle}>Separate platform</span>
        <span className={s.photos}><img src={communityTogether} alt="" decoding="async" /><img src={communitySteps} alt="" decoding="async" /></span>
      </span>
      <span className={`${charter.coverFooter} ${s.coverFooter}`}><span>Talibon</span><span>Opens in a new tab</span></span>
    </span>
    {url && <span className={charter.coverHint} aria-hidden="true">Click to open GAD-SDD</span>}
  </>;
  return <div className={`${charter.coverStage} ${s.stage}`}>
    {url ? <a href={url} target="_blank" rel="noopener noreferrer" aria-label="Open the GAD-SDD platform in a new tab" className={`${charter.coverLink} ${s.cover}`} onPointerMove={tilt} onPointerLeave={reset} onPointerCancel={reset}>{contents}</a>
      : <div className={`${charter.coverLink} ${s.cover} ${s.inactiveCover}`} data-platform-preview aria-hidden="true">{contents}</div>}
  </div>;
}
