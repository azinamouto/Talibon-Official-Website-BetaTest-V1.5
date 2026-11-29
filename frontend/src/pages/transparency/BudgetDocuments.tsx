import { FileText, ClipboardList, ChartColumn } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { BudgetData } from './budgetData';
import { useBudgetInView } from './useBudgetMotion';
import styles from './BudgetView.module.css';

const icons = [FileText, ClipboardList, ChartColumn];
export default function BudgetDocuments({ data }: { data: BudgetData }) {
  const { ref, entered } = useBudgetInView<HTMLElement>();
  const published = data.status === 'published';
  return <section ref={ref} className={styles.band} aria-labelledby="budget-documents">
    <div className={styles.inner + ' ' + styles.reveal} data-entered={entered}>
      <h2 id="budget-documents">Budget documents</h2>
      <p className={styles.lead}>{published ? 'Download the approved budget documents.' : 'These documents will be available to download once they are posted.'}</p>
      <div className={styles.documentList}>
        {data.documents.map((doc,index)=>{
          const Icon = icons[index] ?? FileText;
          const available = published && !!doc.href;
          return <article key={doc.title + index} className={styles.panel + ' ' + styles.documentRow} data-available={available}>
            <span className={styles.iconChip}><Icon size={22} strokeWidth={1.8} aria-hidden="true" /></span>
            <div><h3>{doc.title}</h3><p className={styles.documentDescription}>{doc.description}</p></div>
            <span className={styles.statusPill} data-available={available}>{available ? 'Available' : 'To be posted'}</span>
            {available
              ? <a href={doc.href!} target="_blank" rel="noopener noreferrer" className={styles.outlineButton} aria-label={`Download PDF: ${doc.title}`}>Download PDF</a>
              : <button type="button" disabled className={styles.outlineButton} aria-label={`Download PDF: ${doc.title}, to be posted`}>Download PDF</button>}
          </article>;
        })}
      </div>
      <div className={styles.actions}>
        <Link to="/transparency/disclosure" className={styles.solidButton}>View full disclosure policy</Link>
        <Link to="/downloads" className={styles.outlineButton}>Browse public downloads</Link>
      </div>
    </div>
  </section>;
}
