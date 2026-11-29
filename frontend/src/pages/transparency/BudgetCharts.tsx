import { useState } from 'react';
import { type BudgetData, formatBudgetNumber } from './budgetData';
import { useBudgetInView } from './useBudgetMotion';
import styles from './BudgetView.module.css';

const colors = ['#0032a0', '#2f5fd0', '#6e93e6', '#aebfee', '#001f6b'];
const circumference = 2 * Math.PI * 70;
const pendingLabel = 'Figures will appear here once the approved budget is posted.';

function PendingChart({ donut = false }: { donut?: boolean }) {
  return <div className={styles.ghostChart}>
    <div className={styles.ghostContent} aria-hidden="true">
      {donut ? <div className={styles.donutLayout}>
        <svg viewBox="0 0 200 200" className={styles.donut}><circle cx="100" cy="100" r="70" fill="none" stroke="#e3e9f6" strokeWidth="28" /></svg>
        <div className={styles.ghostLegend}>{Array.from({length:5},(_,i)=><span key={i} />)}</div>
      </div> : <div className={styles.ghostBars}>{['45%','60%','75%','88%','95%'].map((height,i)=><span key={i} style={{height}} />)}</div>}
    </div>
    <p className={styles.ghostOverlay}>{pendingLabel}</p>
  </div>;
}
function AllocationChart({ data, entered }: { data: BudgetData; entered: boolean }) {
  const [hovered, setHovered] = useState<number | null>(null);
  const [focused, setFocused] = useState<number | null>(null);
  const active = hovered ?? focused;
  const total = data.totalBudgetMillions!;
  const selected = active === null ? null : data.allocation[active];
  let offset = 0;
  return <>
    <div className={styles.donutLayout}>
      <div className={styles.donutWrap}>
        <svg viewBox="0 0 200 200" className={styles.donut} role="group" aria-label="Budget allocation chart" aria-describedby="budget-allocation-table">
          {data.allocation.map((item, index) => {
            const length = item.percent / 100 * circumference;
            const dashOffset = -offset;
            offset += length;
            return <circle key={item.label} cx="100" cy="100" r="70" fill="none" stroke={colors[index % colors.length]} strokeWidth="28"
              transform="rotate(-90 100 100)" strokeDasharray={`${entered ? Math.max(0,length - 2) : 0} ${circumference - (entered ? Math.max(0,length - 2) : 0)}`}
              strokeDashoffset={dashOffset} opacity={active !== null && active !== index ? .3 : 1}
              className={styles.segment} tabIndex={0} role="img"
              aria-label={`${item.label}: ${formatBudgetNumber(item.percent)} percent, ${formatBudgetNumber(total * item.percent / 100)} million pesos`}
              onMouseEnter={()=>setHovered(index)} onMouseLeave={()=>setHovered(null)}
              onFocus={()=>setFocused(index)} onBlur={()=>setFocused(null)} />;
          })}
        </svg>
        <div className={styles.donutCenter} aria-hidden="true">
          <strong>{selected ? formatBudgetNumber(selected.percent) + '%' : '₱' + formatBudgetNumber(total) + 'M'}</strong>
          <span>{selected ? '₱' + formatBudgetNumber(total * selected.percent / 100) + 'M' : 'Total budget'}</span>
        </div>
      </div>
      <div className={styles.legend}>
        {data.allocation.map((item,index)=><button type="button" key={item.label} className={styles.legendRow}
          data-active={active === index} onMouseEnter={()=>setHovered(index)} onMouseLeave={()=>setHovered(null)}
          onFocus={()=>setFocused(index)} onBlur={()=>setFocused(null)}
          aria-label={`${item.label}: ${formatBudgetNumber(item.percent)} percent, ${formatBudgetNumber(total * item.percent / 100)} million pesos`}>
          <span className={styles.swatch} style={{background:colors[index % colors.length]}} aria-hidden="true" />
          <span>{item.label}</span><span className={styles.legendPercent}>{formatBudgetNumber(item.percent)}%</span>
        </button>)}
      </div>
    </div>
    <table id="budget-allocation-table" className={styles.srOnly}>
      <caption>Approved budget allocation, in millions of pesos</caption>
      <thead><tr><th scope="col">Sector</th><th scope="col">Percent</th><th scope="col">Million pesos</th></tr></thead>
      <tbody>{data.allocation.map(item=><tr key={item.label}><th scope="row">{item.label}</th><td>{item.percent}%</td><td>{formatBudgetNumber(total * item.percent / 100)}</td></tr>)}</tbody>
    </table>
  </>;
}
function AnnualChart({ data, entered }: { data: BudgetData; entered: boolean }) {
  const max = Math.max(...data.budgetByYear.map(item=>item.millions));
  return <>
    <div className={styles.bars} role="group" aria-label="Annual budget chart" aria-describedby="budget-history-table">
      {data.budgetByYear.map(item=><div className={styles.barColumn} key={item.year}>
        <div className={styles.barTrack}>
          <div className={styles.bar} data-current={item.year === data.year} tabIndex={0} role="img"
            aria-label={`FY ${item.year}: ${formatBudgetNumber(item.millions)} million pesos`}
            style={{height:`${entered ? item.millions / max * 100 : 0}%`}}>
            <span className={styles.barValue} aria-hidden="true">₱{formatBudgetNumber(item.millions)}M</span>
          </div>
        </div>
        <span className={styles.barYear}>FY {item.year}</span>
      </div>)}
    </div>
    <table id="budget-history-table" className={styles.srOnly}>
      <caption>Annual approved budgets, in millions of pesos</caption>
      <thead><tr><th scope="col">Fiscal year</th><th scope="col">Million pesos</th></tr></thead>
      <tbody>{data.budgetByYear.map(item=><tr key={item.year}><th scope="row">{item.year}</th><td>{item.millions}</td></tr>)}</tbody>
    </table>
  </>;
}
export default function BudgetCharts({ data }: { data: BudgetData }) {
  const { ref, entered } = useBudgetInView<HTMLElement>();
  const published = data.status === 'published';
  return <section ref={ref} className={styles.band + ' ' + styles.chartBand} aria-label="Budget charts">
    <div className={styles.inner + ' ' + styles.chartGrid + ' ' + styles.reveal} data-entered={entered}>
      <article className={styles.panel}>
        <h2 className={styles.chartTitle}>Where the budget goes</h2>
        <p className={styles.chartLead}>Share of the annual budget by sector.</p>
        {published ? <AllocationChart data={data} entered={entered} /> : <PendingChart donut />}
      </article>
      <article className={styles.panel}>
        <h2 className={styles.chartTitle}>Annual budget by year</h2>
        <p className={styles.chartLead}>Total approved budget, in millions of pesos.</p>
        {published ? <AnnualChart data={data} entered={entered} /> : <PendingChart />}
      </article>
    </div>
  </section>;
}
