import { useEffect, useRef } from 'react';
import type { LucideIcon } from 'lucide-react';
import styles from './CitizenCharterPage.module.css';

type Props = {
  id: string;
  title: string;
  lead: string;
  items: { title: string; description: string; icon: LucideIcon }[];
  principles?: boolean;
};
export default function CharterInfoSection({ id, title, lead, items, principles = false }: Props) {
  const content = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = content.current;
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!element || preference.matches || !window.IntersectionObserver) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        element.removeAttribute('data-reveal');
        observer.disconnect();
      }
    }, { threshold: 0.12 });
    // Hide only offscreen content; unsupported browsers retain visible content.
    if (element.getBoundingClientRect().top >= window.innerHeight) {
      element.setAttribute('data-reveal', 'pending');
      observer.observe(element);
    }
    function reveal() {
      if (preference.matches) {
        element?.removeAttribute('data-reveal');
        observer.disconnect();
      }
    }
    preference.addEventListener('change', reveal);
    return () => { observer.disconnect(); preference.removeEventListener('change', reveal); };
  }, []);
  return (
    <section aria-labelledby={id} className={`${styles.infoSection} ${principles ? styles.principles : ''}`}>
      <div ref={content} className={`${styles.inner} ${styles.reveal}`}>
        <h2 id={id}>{title}</h2>
        <p className={styles.lead}>{lead}</p>
        <div className={`${styles.cardGrid} ${principles ? styles.principleGrid : ''}`}>
          {items.map(({ title: cardTitle, description, icon: Icon }) => (
            <article key={cardTitle} className={styles.card}>
              <span className={styles.iconChip}><Icon size={22} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" /></span>
              <h3>{cardTitle}</h3>
              <p>{description}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
