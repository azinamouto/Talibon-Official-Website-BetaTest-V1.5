import { ArrowUpRight } from 'lucide-react';
import { GAD_SDD_URL } from './gad-sdd/config';
import s from './HomeGadSdd.module.css';
import communityTogether from '../assets/home-gad-sdd/community-together.jpg';
import communitySteps from '../assets/home-gad-sdd/community-steps.jpg';

const information = [
  ['What is GAD?', "GAD stands for Gender and Development. It is the government's approach to making sure programs, policies, and services work fairly for women, men, and all members of the community."],
  ['What is GAD-SDD?', 'A separate platform that supports gender-responsive governance through data, so decisions can be guided by evidence.'],
  ['How to access it', 'Select Open GAD-SDD above. It opens in a new tab on its own site, and this page stays open for you to return to.'],
];

function platformUrl(value: string) {
  try {
    const url = new URL(value.trim());
    return ['https:', 'http:'].includes(url.protocol) ? url.href : '';
  } catch { return ''; }
}

export default function HomeGadSdd() {
  const url = platformUrl(GAD_SDD_URL);
  return <section className={s.section} aria-labelledby="home-gad-sdd-heading">
    <div className={s.container}>
      <div className={s.topRow}>
        <div className={s.copy}>
          <span className={s.badge}>External platform</span>
          <h2 id="home-gad-sdd-heading">GAD-SDD</h2>
          <p className={s.tagline}>Mainstreaming gender-responsive governance through data.</p>
          <div className={s.actions}>
            {url ? <a className={s.button} href={url} target="_blank" rel="noopener noreferrer" aria-describedby="home-gad-sdd-hint">Open GAD-SDD <ArrowUpRight size={18} aria-hidden="true" /></a>
              : <button type="button" className={s.button} disabled aria-disabled="true" aria-describedby="home-gad-sdd-hint">Link coming soon</button>}
            <span id="home-gad-sdd-hint" className={s.hint}>{url ? 'Opens in a new tab' : 'The GAD-SDD link will be available soon.'}</span>
          </div>
        </div>
        <div className={s.illustration} aria-hidden="true">
          <div className={s.window}>
            <div className={s.titleBar}><span className={s.dots}><i /><i /><i /></span><span className={s.address}>GAD-SDD</span></div>
            <div className={s.windowBody}>
              <strong>GAD-SDD</strong><span className={s.subtitle}>Separate platform</span>
              <div className={s.photos}>
                <img src={communityTogether} alt="" loading="lazy" decoding="async" />
                <img src={communitySteps} alt="" loading="lazy" decoding="async" />
              </div>
            </div>
            <div className={s.windowFooter}><span>Talibon</span><span>Opens in a new tab</span></div>
          </div>
        </div>
      </div>
      <div className={s.cards}>{information.map(([title, body], index) => <article className={s.card} key={title}>
        <span className={s.number} aria-hidden="true">{index + 1}</span><h3>{title}</h3><p>{body}</p>
      </article>)}</div>
    </div>
  </section>;
}
