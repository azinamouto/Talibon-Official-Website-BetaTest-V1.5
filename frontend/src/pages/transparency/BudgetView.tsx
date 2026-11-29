import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { normalizeBudgetData } from './budgetData';
import BudgetStats from './BudgetStats';
import BudgetCharts from './BudgetCharts';
import BudgetDocuments from './BudgetDocuments';
import styles from './BudgetView.module.css';

export default function BudgetView({ data: source }: { data: unknown }) {
  const data = useMemo(() => normalizeBudgetData(source), [source]);
  const published = data.status === 'published';
  return <div className={styles.page} data-budget-state={data.status}>
    <section className={styles.hero} aria-labelledby="budget-title">
      <div className={styles.inner}>
        <nav className={styles.breadcrumb} aria-label="Breadcrumb">
          <Link to="/">Home</Link><span aria-hidden="true"> / </span>
          <Link to="/#transparency">Transparency</Link><span aria-hidden="true"> / </span>
          <span aria-current="page">Budget and finances</span>
        </nav>
        <h1 id="budget-title">Budget and finances</h1>
        <p className={styles.intro}>{published
          ? 'The approved annual budget and financial appropriations of the Municipality of Talibon.'
          : 'Approved budget documents are not yet available. This page will show the annual budget and financial appropriations once they are posted.'}</p>
        <dl className={styles.infoGrid}>
          <div><dt>Office in charge</dt><dd>Municipal Budget Office</dd></div>
          <div><dt>Compliance standard</dt><dd>DILG Full Disclosure Policy</dd></div>
          <div><dt>Publication status</dt><dd><span className={styles.statusDot} data-pending={!published} aria-hidden="true" />{published ? 'Published' : 'To be posted'}</dd></div>
        </dl>
      </div>
    </section>
    <BudgetStats data={data} />
    <BudgetCharts data={data} />
    <BudgetDocuments data={data} />
  </div>;
}
