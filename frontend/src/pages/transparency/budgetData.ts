export type BudgetStatus = 'to-be-posted' | 'published';
export interface BudgetDocument { title: string; description: string; href: string | null }
export interface BudgetData {
  status: BudgetStatus;
  year: number | null;
  totalBudgetMillions: number | null;
  allocation: { label: string; percent: number }[];
  budgetByYear: { year: number; millions: number }[];
  documents: BudgetDocument[];
  disasterFundPercent: number | null;
}
export const requiredBudgetDocuments: BudgetDocument[] = [
  { title: 'Approved annual budget', description: 'The approved budget of the municipality.', href: null },
  { title: 'Appropriation ordinance', description: 'The ordinance that authorizes the budget.', href: null },
  { title: 'Budget allocation summary', description: 'A summary of how the budget is allocated.', href: null },
];
// TODO: replace with approved figures from the Municipal Budget Office
// No fiscal values are supplied locally. The existing budget API is the sole source.
export const pendingBudget: BudgetData = {
  status: 'to-be-posted', year: null, totalBudgetMillions: null,
  allocation: [], budgetByYear: [], disasterFundPercent: null,
  documents: requiredBudgetDocuments,
};
const record = (value: unknown): Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
const percent = (value: unknown): value is number => finite(value) && value >= 0 && value <= 100;
const year = (value: unknown): value is number => Number.isInteger(value) && Number(value) > 0;

function documentHref(value: unknown): string | null {
  if (typeof value !== 'string' || !value.trim() || value.trim().startsWith('#')) return null;
  try {
    const url = new URL(value, 'https://talibon.gov.ph');
    return ['https:', 'http:'].includes(url.protocol) ? value : null;
  } catch { return null; }
}
function documentsFromApi(value: unknown): BudgetDocument[] {
  const supplied: BudgetDocument[] = [];
  for (const item of Array.isArray(value) ? value : []) {
    const doc = record(item);
    if (typeof doc.title !== 'string' || !doc.title.trim()) continue;
    const attachments = Array.isArray(doc.attachments) ? doc.attachments.map(record).filter(a => a.kind === 'document' && documentHref(a.download_url)) : [];
    const description = typeof doc.description === 'string' ? doc.description : '';
    if (attachments.length) {
      for (const [index, attachment] of attachments.entries()) {
        supplied.push({
          title: index === 0 ? doc.title : String(attachment.caption || attachment.title || doc.title),
          description, href: documentHref(attachment.download_url),
        });
      }
    } else {
      supplied.push({ title: doc.title, description, href: documentHref(doc.href ?? doc.file_url ?? doc.url) });
    }
  }
  const remaining = [...supplied];
  const required = requiredBudgetDocuments.map(template => {
    const index = remaining.findIndex(doc => doc.title.trim().toLowerCase() === template.title.toLowerCase());
    if (index < 0) return { ...template };
    const [doc] = remaining.splice(index, 1);
    return { ...template, href: doc.href, description: doc.description || template.description };
  });
  return [...required, ...remaining];
}

/** Fail closed: document presence and legacy amount strings never authorize fiscal figures. */
export function normalizeBudgetData(input: unknown): BudgetData {
  const raw = record(input);
  const documents = documentsFromApi(raw.documents);
  const allocation = Array.isArray(raw.allocation) ? raw.allocation.map(record) : [];
  const history = Array.isArray(raw.budgetByYear) ? raw.budgetByYear.map(record) : [];
  const valid = raw.status === 'published' && year(raw.year)
    && finite(raw.totalBudgetMillions) && raw.totalBudgetMillions > 0
    && percent(raw.disasterFundPercent)
    && allocation.length > 0
    && allocation.every(a => typeof a.label === 'string' && a.label.trim() && percent(a.percent))
    && new Set(allocation.map(a => String(a.label).trim().toLowerCase())).size === allocation.length
    && allocation.some(a => String(a.label).trim().toLowerCase() === 'social services')
    && Math.abs(allocation.reduce((sum, a) => sum + Number(a.percent), 0) - 100) < 0.01
    && history.length > 0 && history.every(b => year(b.year) && finite(b.millions) && b.millions >= 0)
    && new Set(history.map(b => b.year)).size === history.length
    && history.some(b => b.year === raw.year && b.millions === raw.totalBudgetMillions);
  if (!valid) return { ...pendingBudget, documents };
  return {
    status: 'published', year: raw.year as number, totalBudgetMillions: raw.totalBudgetMillions as number,
    disasterFundPercent: raw.disasterFundPercent as number, documents,
    allocation: allocation.map(a => ({ label: String(a.label).trim(), percent: Number(a.percent) })),
    budgetByYear: history.map(b => ({ year: Number(b.year), millions: Number(b.millions) })).sort((a,b) => a.year - b.year),
  };
}
export const formatBudgetNumber = (value: number) => new Intl.NumberFormat('en-PH', { maximumFractionDigits: 2 }).format(value);
