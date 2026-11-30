import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { GAD_SDD_URL } from './config';
import GadSddCover from './GadSddCover';
import charter from '../CitizenCharterPage.module.css';
import s from './GadSddPage.module.css';

const steps = [
  ['Select Open GAD-SDD', 'Use the button at the top of this page.'],
  ['It opens in a new tab', 'You will leave the Talibon municipal website, and this page stays open.'],
  ['Come back anytime', 'Close the tab or return here to keep exploring the municipal website.'],
];
function platformUrl(value: string) {
  try { const url = new URL(value.trim()); return ['https:','http:'].includes(url.protocol) ? value.trim() : ''; }
  catch { return ''; }
}
function OpenPlatform({ url, blue = false }: { url: string; blue?: boolean }) {
  const className = `${charter.pdfButton} ${s.open} ${blue ? s.blue : ''}`;
  const content = <>Open GAD-SDD <ArrowUpRight size={18} strokeWidth={1.8} aria-hidden="true" /></>;
  return url ? <a className={className} href={url} target="_blank" rel="noopener noreferrer" aria-label="Open GAD-SDD in a new tab">{content}</a>
    : <button className={className} type="button" disabled aria-disabled="true">{content}</button>;
}

// TODO: add full name of GAD-SDD if desired
export function GadSddContent({ configuredUrl }: { configuredUrl: string }) {
  const url = platformUrl(configuredUrl);
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    const previousTitle = document.title;
    document.title = 'GAD-SDD | Municipality of Talibon';
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const targets = root.current?.querySelectorAll<HTMLElement>('[data-gad-reveal]');
    let observer: IntersectionObserver | undefined;
    const show = () => { targets?.forEach(target=>target.removeAttribute('data-reveal')); observer?.disconnect(); };
    if (media.matches || typeof IntersectionObserver === 'undefined') show();
    else {
      observer = new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.removeAttribute('data-reveal');observer?.unobserve(entry.target);}}),{threshold:.12});
      targets?.forEach(target=>{if(target.getBoundingClientRect().top>=innerHeight){target.setAttribute('data-reveal','pending');observer?.observe(target);}});
    }
    const motionChange=()=>{if(media.matches)show();};
    media.addEventListener('change',motionChange);
    return ()=>{observer?.disconnect();media.removeEventListener('change',motionChange);document.title=previousTitle;};
  },[]);
  return <main ref={root} className={`${charter.page} ${s.page}`}>
    <div className={`${charter.hero} ${s.hero}`}>
      <div className={`${charter.inner} ${charter.heroGrid}`}>
        <div className={`${charter.heroCopy} ${s.heroCopy}`}>
          <nav className={charter.breadcrumb} aria-label="Breadcrumb"><Link to="/">Home</Link><span aria-hidden="true"> / </span><span aria-current="page">GAD-SDD</span></nav>
          <h1>GAD-SDD</h1><span className={charter.edition}>External platform</span>
          <p className={`${charter.intro} ${s.intro}`}>Mainstreaming gender-responsive governance through data.</p>
          <p className={s.note}>{url ? 'GAD-SDD is a separate platform with its own site. It opens in a new tab.' : 'The GAD-SDD link will be available soon.'}</p>
          <OpenPlatform url={url} />
        </div>
        <div className={charter.coverEntrance}><GadSddCover url={url} /></div>
      </div>
    </div>
    <section className={charter.infoSection} aria-labelledby="gad-how-to-open">
      <div className={`${charter.inner} ${charter.reveal}`} data-gad-reveal>
        <h2 id="gad-how-to-open">How to open GAD-SDD</h2><p className={charter.lead}>GAD-SDD runs on its own site, separate from the Talibon municipal website.</p>
        <div className={`${charter.cardGrid} ${s.steps}`}>
          {steps.map(([title,description],index)=><article key={title} className={`${charter.card} ${s.step}`} tabIndex={0}>
            <span className={charter.iconChip} aria-hidden="true">{index+1}</span><h3>{title}</h3><p>{description}</p>
          </article>)}
        </div>
      </div>
    </section>
    <section className={`${charter.infoSection} ${charter.principles}`} aria-labelledby="gad-about">
      <div className={`${charter.inner} ${charter.reveal}`} data-gad-reveal>
        <h2 id="gad-about">About GAD-SDD</h2><p className={charter.lead}>The platform behind this page.</p>
        <p className={s.statement}>Mainstreaming gender-responsive governance through data.</p><OpenPlatform url={url} blue />
      </div>
    </section>
  </main>;
}
export default function GadSddPage() { return <GadSddContent configuredUrl={GAD_SDD_URL} />; }
