import PublishedAttachments from '../components/PublishedAttachments';
import { validReportingChart } from '../components/ReportingChart';
import type { OfficialEntry } from '../components/admin/OfficialEditor';
import type { PublicAttachment } from '../services/publicApi';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Users } from 'lucide-react';
import { executiveApi } from '../services/api';
import s from './OrganizationalChartPage.module.css';
interface Official {
  name: string;
  role: string;
  image_url?: string;
}
interface OrganizationalChart {
  nodes?: OfficialEntry[];
  attachments?: PublicAttachment[];
  mayor: Official;
  level2: Official[];
  departments: Official[];
}

function isOfficial(value: unknown): value is Official {
  if (!value || typeof value !== 'object') return false;
  const record = value as Record<string, unknown>;
  return typeof record.name === 'string' && typeof record.role === 'string' &&
    (record.image_url === undefined || typeof record.image_url === 'string');
}

function isOrganizationalChart(value: unknown): value is OrganizationalChart {
  if (!value || typeof value !== 'object') return false;
  const record = value as Record<string, unknown>;
  if (record.attachments !== undefined && (!Array.isArray(record.attachments) || record.attachments.some(item =>
    !item || !['photo', 'document'].includes(item.kind) ||
    !['id', 'title', 'caption', 'alt_text', 'download_url', 'preview_url'].every(key => typeof item[key] === 'string')))) return false;
  if(record.nodes!==undefined)return validReportingChart(record.nodes);
  return isOfficial(record.mayor) &&
    Array.isArray(record.level2) && record.level2.every(isOfficial) &&
    Array.isArray(record.departments) && record.departments.every(isOfficial);
}

const DEPARTMENT_LOGOS: Record<string, string> = {
  "Office Of Municipal Agriculturist": "http://talibon.gov.ph/wp-content/uploads/2025/10/1.png",
  "Municipal Treasury Office": "http://talibon.gov.ph/wp-content/uploads/2025/10/10.png",
  "Municipal Planning And Development Office": "http://talibon.gov.ph/wp-content/uploads/2025/10/7.png",
  "Municipal Accounting Office": "http://talibon.gov.ph/wp-content/uploads/2025/10/3.png",
  "Municipal Economic Development & Investment Promotions Office": "http://talibon.gov.ph/wp-content/uploads/2025/10/3.png",
  "Municipal Public Employment Office": "http://talibon.gov.ph/wp-content/uploads/2025/10/5.png",
  "Municipal Social Welfare And Development Office": "http://talibon.gov.ph/wp-content/uploads/2025/10/8.png",
  "Municipal Market Administration Office": "http://talibon.gov.ph/wp-content/uploads/2025/10/6.png",
  "Talibon Traffic Management Unit": "http://talibon.gov.ph/wp-content/uploads/2025/10/9.png",
  "Municipal Internal Auditing Unit": "http://talibon.gov.ph/wp-content/uploads/2025/10/4.png",
  "Municipal General Services Office": "https://talibon.gov.ph/wp-content/uploads/2022/01/General-Services.png",
  "Municipal Human Resource Management Office": "https://talibon.gov.ph/wp-content/uploads/2022/01/HRMO.png",
  "Office Of The Municipal Civil Registrar": "https://talibon.gov.ph/wp-content/uploads/2022/01/LCR.png",
  "Municipal Assessor's Office": "https://talibon.gov.ph/wp-content/uploads/2022/01/Assessor.png",
  "Municipal Budget Office": "https://talibon.gov.ph/wp-content/uploads/2022/01/Budget-Office.png",
  "Municipal Engineering Office": "https://talibon.gov.ph/wp-content/uploads/2022/01/Engineering-Office.png",
  "Municipal Health Office": "https://talibon.gov.ph/wp-content/uploads/2022/01/Health-Office.png",
  "Municipal Disaster Risk Reduction And Management Office": "https://talibon.gov.ph/wp-content/uploads/2022/01/DRRMO.png",
  "Municipal Information Technology Office": "https://talibon.gov.ph/wp-content/uploads/2022/01/ITO.png",
  "Municipal Tourism Office": "https://talibon.gov.ph/wp-content/uploads/2022/01/Tourism-Office.png",
};

type DisplayNode = Official & { id: string; office?: string; children: DisplayNode[] };
function structure(data: OrganizationalChart): DisplayNode[] {
  if (data.nodes) {
    const entries = new Map(data.nodes.map(node => [node.id, { id: node.id, name: node.name, role: node.role, office: node.office, image_url: node.image_url, children: [] } as DisplayNode]));
    const roots: DisplayNode[] = [];
    data.nodes.forEach(node => { const entry = entries.get(node.id)!; if (node.reportsTo) entries.get(node.reportsTo)!.children.push(entry); else roots.push(entry); });
    return roots;
  }
  // Legacy records do not identify individual parents for the two office arrays.
  // Keep every supplied office under the executive without inventing those links.
  return [{ ...data.mayor, id: 'legacy-executive', children: [...data.level2, ...data.departments].map((office, index) => ({ ...office, id: `legacy-office-${index}`, children: [] })) }];
}
function Avatar({ node, root = false }: { node: DisplayNode; root?: boolean }) {
  const [failed, setFailed] = useState<string>();
  const source = node.image_url || (!root ? DEPARTMENT_LOGOS[node.role] : undefined);
  const initials = (node.name.trim() || node.role.trim()).split(/\s+/).slice(0, 2).map(part => part.charAt(0)).join('').toUpperCase();
  return <span className={`${s.avatar} ${root ? s.rootAvatar : ''}`}>
    {source && source !== failed ? <img src={source} alt={node.image_url ? `${node.name} portrait` : `${node.role} logo`} referrerPolicy="no-referrer" loading="lazy" onError={() => setFailed(source)} /> : <span aria-hidden="true">{initials || <Users size={23} />}</span>}
  </span>;
}
function OfficeIdentity({ node, root = false }: { node: DisplayNode; root?: boolean }) {
  return <><Avatar node={node} root={root} /><h3>{root ? node.role : node.office || node.role}</h3>{node.office && node.office !== node.role && <p className={s.position}>{root ? node.office : node.role}</p>}<p className={s.person}>{node.name}</p></>;
}
function SubUnits({ entries }: { entries: DisplayNode[] }) {
  return <ul className={s.subunits}>{entries.map(entry => <li key={entry.id}>
    <div className={s.subunit}><Avatar node={entry} /><div><strong>{entry.office || entry.role}</strong>{entry.office && entry.office !== entry.role && <span>{entry.role}</span>}<span>{entry.name}</span></div></div>
    {entry.children.length > 0 && <SubUnits entries={entry.children} />}
  </li>)}</ul>;
}
function ChartTree({ roots }: { roots: DisplayNode[] }) {
  return <ul className={s.tree} aria-label="Organizational reporting relationships">{roots.map(root => <li key={root.id} className={s.rootBranch}>
    <article className={s.rootNode} data-has-children={root.children.length > 0}><OfficeIdentity node={root} root /></article>
    {root.children.length > 0 && <ul className={s.branches}>{root.children.map(child => <li key={child.id}>
      <article className={s.officeNode}><OfficeIdentity node={child} />{child.children.length > 0 && <SubUnits entries={child.children} />}</article>
    </li>)}</ul>}
  </li>)}</ul>;
}
function ChartSkeleton() {
  return <div role="status" aria-label="Loading organizational chart" className={s.chartScroll}>
    <span className={s.srOnly}>Loading organizational chart</span>
    <div className={s.skeletonTree} aria-hidden="true"><div className={`${s.skeleton} ${s.skeletonRoot}`}><span /><i /><i /></div><div className={s.skeletonBranches}>{[0, 1, 2, 3, 4].map(index => <div className={s.skeleton} key={index}><span /><i /><i /><i /></div>)}</div></div>
  </div>;
}
function chartDocument(data: OrganizationalChart | null) {
  return data?.attachments?.find(attachment => {
    if (attachment.kind !== 'document' || !attachment.download_url.trim() || attachment.download_url.trim() === '#') return false;
    try { return ['http:', 'https:'].includes(new URL(attachment.download_url, window.location.origin).protocol); } catch { return false; }
  });
}

const OrganizationalChartPage = () => {
  const [data, setData] = useState<OrganizationalChart | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    setData(null);
    executiveApi.getChart(controller.signal).then(result => {
      if (controller.signal.aborted) return;
      // The public endpoint returns {} when no chart has been published.
      if (result && typeof result === 'object' && !Array.isArray(result) && Object.keys(result).length === 0) setData(null);
      else if (isOrganizationalChart(result)) setData(result);
      else setError('The organizational chart response is invalid.');
    }).catch(() => {
      if (!controller.signal.aborted) setError('The organizational chart is temporarily unavailable.');
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [attempt]);

  const roots = data ? structure(data) : [];
  const document = chartDocument(data);
  const sample = !!data && (Reflect.get(data, 'is_sample') === true || Reflect.get(data, 'is_placeholder') === true);
  return <main className={s.page}>
    <div className={s.hero}><div className={`${s.container} ${s.heroGrid}`}>
      <div>
        <nav className={s.breadcrumb} aria-label="Breadcrumb"><Link to="/">Home</Link><span aria-hidden="true"> / </span><span>About</span><span aria-hidden="true"> / </span><span aria-current="page">Organizational Chart</span></nav>
        <h1>Organizational Chart</h1><span className={s.badge}>Municipal Government of Talibon</span>
        <p className={s.intro}>See how the Municipal Government is organized, from the Local Chief Executive to each office and department that serves the community.</p>
        {document ? <a className={s.download} href={document.download_url} target="_blank" rel="noopener noreferrer" aria-label="Download chart (PDF), opens in a new tab">Download chart (PDF) <ArrowUpRight size={17} aria-hidden="true" /></a> : !data && <button type="button" className={s.download} disabled aria-disabled="true">Chart coming soon</button>}
      </div>
      <div className={s.illustration} aria-hidden="true"><div className={s.paper}>
        <div className={s.paperHeader}><span>T</span>Municipality of Talibon</div><div className={s.paperBody}><span className={s.structureLabel}>Structure</span><strong>Organizational Chart</strong><div className={s.miniTree}><span className={s.miniRoot} /><div><span /><span /><span /></div></div></div><div className={s.paperFooter}><span>Official structure</span><span>Updated</span></div>
      </div></div>
    </div></div>
    <div className={s.sectionHeading}><div className={s.container}><h2 id="municipal-offices-heading">Municipal offices</h2><p>The Local Chief Executive and the offices that deliver municipal services.</p>{sample && <span className={s.sample}>Sample data</span>}</div></div>
    {loading ? <div className={s.chartBand}><div className={s.container}><ChartSkeleton /></div></div> : error ? <div className={s.emptyBand}><div className={s.container}><div className={s.emptyPanel} role="alert"><span className={s.iconTile}><Users size={30} aria-hidden="true" /></span><h2>Organizational chart unavailable</h2><p>{error}</p><button className={s.outline} type="button" onClick={() => setAttempt(value => value + 1)}>Retry</button></div></div></div> : !data ? <div className={s.emptyBand}><div className={s.container}><section className={s.emptyPanel} aria-labelledby="chart-unpublished-heading"><span className={s.iconTile}><Users size={30} aria-hidden="true" /></span><h2 id="chart-unpublished-heading">Organizational chart not published yet</h2><p>The municipal structure is currently being updated. Please check back later.</p><Link className={s.outline} to="/">Back to home</Link></section></div></div> : <section className={s.chartBand} aria-labelledby="municipal-offices-heading"><div className={s.container}>
      <div className={s.chartScroll} role="region" aria-label="Organizational chart. Scroll horizontally to explore all offices." tabIndex={0}><ChartTree roots={roots} /></div>
      <div className={s.legend}><span><i className={s.executiveSwatch} aria-hidden="true" />Chief Executive</span><span><i className={s.officeSwatch} aria-hidden="true" />Office / Department</span><span className={s.mobileHint}>Scroll sideways on small screens <span aria-hidden="true">&rarr;</span></span></div>
    </div></section>}
    {!!data?.attachments?.length && <div className={`${s.container} ${s.attachments}`}><PublishedAttachments attachments={data.attachments} /></div>}
  </main>;
};
export default OrganizationalChartPage;
