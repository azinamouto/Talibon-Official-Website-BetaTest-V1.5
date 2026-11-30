import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import BarangaysView from '../../src/pages/about/BarangaysView';
import { BARANGAY_REFERENCE } from '../../src/data/barangayDirectory';
import { directoryWithPublished, profilesFrom } from '../../src/pages/about/barangays/barangayPresentation';
beforeEach(() => { vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() })); });
function mount(data = BARANGAY_REFERENCE) { return render(<MemoryRouter><BarangaysView data={data} /></MemoryRouter>); }
it.each(['Zamora','Burgos','Suba','San Pedro','San Jose','San Isidro','San Carlos','San Agustin','Sag','Rizal','Poblacion','Nocnocan','Mahanay','Magsaysay','Calituban','Busalian','Balintawak','Bagacay'])('reuses the existing seal for %s',name => {
  mount([{ name, location: 'Mainland' }]);
  expect(screen.getByRole('img',{name:`Barangay ${name} official seal`})).toHaveAttribute('src',expect.stringContaining(`${name.toLowerCase().replace(/ /g,'-')}.png`));
});
it('derives the 25/17/8 counts from verified data without sample officials', () => {
  mount();
  expect(screen.getByRole('img',{name:'17 mainland and 8 island barangays'})).toBeInTheDocument();
  expect(screen.getAllByRole('button',{name:/^View profile of /})).toHaveLength(6);
  expect(screen.getAllByText('Not yet available')).toHaveLength(12);
  expect(screen.queryByText(/Hon\./)).not.toBeInTheDocument();
  expect(profilesFrom(BARANGAY_REFERENCE)).toHaveLength(25);
});
it('combines name search and type filtering and resets show more',async () => {
  const user=userEvent.setup();mount();
  await user.click(screen.getByRole('button',{name:'Show more'}));
  expect(screen.getAllByRole('button',{name:/^View profile of /})).toHaveLength(12);
  await user.click(screen.getByRole('button',{name:'Island 8'}));
  await user.type(screen.getByRole('searchbox'),'CAL');
  expect(screen.getAllByRole('button',{name:/^View profile of /})).toHaveLength(1);
  expect(document.querySelector('mark')).toHaveTextContent('Cal');
  await user.clear(screen.getByRole('searchbox'));await user.type(screen.getByRole('searchbox'),'not found');
  expect(screen.getByText('No barangay matches "not found" in island')).toBeVisible();
  await user.click(screen.getByRole('button',{name:'Clear search and filters'}));
  expect(screen.getByRole('searchbox')).toHaveValue('');
  expect(screen.getAllByRole('button',{name:/^View profile of /})).toHaveLength(6);
});
it('preserves published fields and restores focus after closing the profile',async () => {
  const user=userEvent.setup();
  const records=directoryWithPublished([{id:'published',name:'Bagacay',captain_name:'Published captain',office_hours:'Published hours',contact_number:'Published contact',office_address:'Published address',population:123}]);
  render(<MemoryRouter><BarangaysView data={records} /></MemoryRouter>);
  const card=screen.getByRole('button',{name:'View profile of Bagacay'});await user.click(card);
  const dialog=screen.getByRole('dialog',{name:'Bagacay'});
  expect(within(dialog).getByRole('button',{name:'Close barangay profile'})).toHaveFocus();
  ['Published captain','Published hours','Published contact','Published address','123','Mainland barangay of Talibon'].forEach(value=>expect(within(dialog).getByText(value)).toBeVisible());
  await user.click(within(dialog).getByRole('button',{name:'Back to all barangays'}));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();expect(card).toHaveFocus();
});
it('renders the empty design without inventing names or summary figures', () => {
  mount([]);
  expect(screen.getByRole('searchbox')).toBeDisabled();
  expect(screen.getByRole('button',{name:'All 0'})).toBeDisabled();
  expect(screen.getAllByText('—')).toHaveLength(3);
  expect(screen.getByText('No content available at this time.')).toBeVisible();
  expect(screen.queryByRole('button',{name:/^View profile of /})).not.toBeInTheDocument();
});
it('does not manufacture metadata or an unknown location',()=>{
  const profiles=profilesFrom([{name:'Published place',captain:'Not specified',office_hours:'N/A'}]);
  expect(profiles[0].location).toBeUndefined();expect(profiles[0].captain).toBeUndefined();expect(profiles[0].officeHours).toBeUndefined();
  expect(directoryWithPublished([])).toHaveLength(25);
});
