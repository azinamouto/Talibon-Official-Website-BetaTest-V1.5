import { render, screen, fireEvent, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import BudgetView from '../../src/pages/transparency/BudgetView';
import { normalizeBudgetData } from '../../src/pages/transparency/budgetData';
import { publishedBudgetFixture as fixture } from '../fixtures/budget/publishedBudget';

function mount(data: unknown) { return render(<MemoryRouter><BudgetView data={data} /></MemoryRouter>); }
describe('budget publication safety', () => {
  it.each([
    null, {}, { annualBudget: '350', documents: fixture.documents },
    { ...fixture, status: 'to-be-posted' },
    { ...fixture, totalBudgetMillions: undefined },
    { ...fixture, totalBudgetMillions: Infinity },
    { ...fixture, disasterFundPercent: undefined },
    { ...fixture, allocation: [{label:'Social services',percent:34}] },
    { ...fixture, allocation: [{label:'Social services',percent:100},{label:'Social services',percent:0}] },
    { ...fixture, budgetByYear: [] },
    { ...fixture, budgetByYear: [{year:2026,millions:349}] },
  ])('withholds figures for unapproved or incomplete data %#', data => {
    const normalized = normalizeBudgetData(data);
    expect(normalized.status).toBe('to-be-posted');
    expect(normalized.totalBudgetMillions).toBeNull();
    expect(normalized.allocation).toEqual([]);
    mount(data);
    expect(screen.getByRole('heading',{name:'Budget and finances',level:1})).toBeVisible();
    expect(screen.getByText(/Key figures will appear here/)).toBeVisible();
    expect(screen.queryByText(/₱/)).not.toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(screen.getAllByRole('button',{name:/Download PDF/})).toHaveLength(3);
    for(const button of screen.getAllByRole('button',{name:/Download PDF/})) expect(button).toBeDisabled();
  });
  it('uses approved API figures and preserves actual document destinations', () => {
    mount(fixture);
    const stats = screen.getByRole('region',{name:'Budget at a glance'});
    expect(within(stats).getAllByText('₱350M').length).toBeGreaterThan(0);
    expect(screen.getByRole('link',{name:'Download PDF: Approved annual budget'})).toHaveAttribute('href','/api/media/fixture-budget/download');
    expect(screen.getByRole('link',{name:'View full disclosure policy'})).toHaveAttribute('href','/transparency/disclosure');
    expect(screen.getByRole('link',{name:'Browse public downloads'})).toHaveAttribute('href','/downloads');
    expect(screen.getAllByRole('table')).toHaveLength(2);
  });
  it('uses keyboard focus to expose sector amounts and reset the donut', () => {
    mount(fixture);
    const legend = screen.getByRole('button',{name:'Social services: 34 percent, 119 million pesos'});
    fireEvent.focus(legend);
    expect(legend).toHaveAttribute('data-active','true');
    expect(screen.getByText('₱119M')).toBeVisible();
    const economic = screen.getByRole('button',{name:'Economic services: 18 percent, 63 million pesos'});
    fireEvent.mouseEnter(economic);
    fireEvent.mouseLeave(economic);
    expect(legend).toHaveAttribute('data-active','true');
    fireEvent.blur(legend);
    expect(legend).toHaveAttribute('data-active','false');
    expect(screen.getByText('Total budget')).toBeVisible();
  });
  it('keeps missing downloads disabled and rejects executable link schemes', () => {
    mount({...fixture,documents:[{title:'Approved annual budget',href:'javascript:alert(1)'}]});
    for(const button of screen.getAllByRole('button',{name:/Download PDF/})) expect(button).toBeDisabled();
    expect(screen.queryByRole('link',{name:/Download PDF/})).not.toBeInTheDocument();
  });
  it('preserves every CMS document attachment without double-counting a legacy URL', () => {
    const normalized = normalizeBudgetData({...fixture,documents:[{
      title:'Approved annual budget',file_url:'/old.pdf',
      attachments:[
        {kind:'document',download_url:'/first.pdf',title:'Approved budget'},
        {kind:'document',download_url:'/support.pdf',caption:'Supporting statement'},
        {kind:'photo',download_url:'/photo.png'},
      ],
    }]});
    expect(normalized.documents.filter(doc=>doc.href).map(doc=>doc.href)).toEqual(['/first.pdf','/support.pdf']);
  });
});
