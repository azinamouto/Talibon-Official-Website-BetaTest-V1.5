import { type BudgetData, formatBudgetNumber } from './budgetData';
import { useBudgetCount, useBudgetInView } from './useBudgetMotion';
import styles from './BudgetView.module.css';

function Stat({ label, value, suffix = '', prefix = '', integer = false, entered, reduced }: {
  label: string; value: number; suffix?: string; prefix?: string; integer?: boolean; entered: boolean; reduced: boolean;
}) {
  const display = useBudgetCount(value, entered, reduced);
  const format = (number: number) => prefix + formatBudgetNumber(integer ? Math.round(number) : Math.round(number * 100) / 100) + suffix;
  return <article className={styles.panel}>
    <span className={styles.srOnly}>{format(value)}</span>
    <div className={styles.statValue} aria-hidden="true">{format(display)}</div>
    <p className={styles.statLabel}>{label}</p>
  </article>;
}
export default function BudgetStats({ data }: { data: BudgetData }) {
  const { ref, entered, reduced } = useBudgetInView<HTMLElement>();
  const published = data.status === 'published';
  const posted = data.documents.filter(doc => doc.href).length;
  const stats = [
    { label: 'Total annual budget', value: data.totalBudgetMillions ?? 0, prefix: '₱', suffix: 'M' },
    { label: 'Social services share', value: data.allocation.find(a => a.label.toLowerCase() === 'social services')?.percent ?? 0, suffix: '%' },
    { label: 'Disaster risk fund', value: data.disasterFundPercent ?? 0, suffix: '%' },
    { label: 'Documents posted', value: posted, suffix: ' / ' + data.documents.length, integer: true },
  ];
  return <section ref={ref} className={styles.band} aria-labelledby="budget-glance">
    <div className={styles.inner + ' ' + styles.reveal} data-entered={entered}>
      <h2 id="budget-glance">Budget at a glance</h2>
      <p className={styles.lead}>{published ? 'Key figures from the approved budget.' : 'Key figures will appear here once the approved budget is posted.'}</p>
      <div className={styles.statsGrid}>
        {stats.map(stat => published
          ? <Stat key={stat.label} {...stat} entered={entered} reduced={reduced} />
          : <article key={stat.label} className={styles.panel + ' ' + styles.pendingStat}>
              <div className={styles.statValue} aria-hidden="true">—</div><span className={styles.srOnly}>To be posted</span>
              <p className={styles.statLabel}>{stat.label}</p>
            </article>)}
      </div>
    </div>
  </section>;
}
