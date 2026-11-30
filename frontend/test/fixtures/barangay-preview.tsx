// Test-only preview of the proposed page binding; not an application route or build entry.
import { createRoot } from 'react-dom/client';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import BarangayProfilesPage from '../../src/pages/about/BarangayProfilesPage';
import BarangaysView from '../../src/pages/about/BarangaysView';
import '../../src/index.css';
const empty = new URLSearchParams(location.search).has('empty');
createRoot(document.getElementById('root')!).render(<MemoryRouter initialEntries={['/about/barangays']}><Routes><Route path="/about/barangays" element={empty ? <main><BarangaysView data={[]} /></main> : <BarangayProfilesPage />} /></Routes></MemoryRouter>);
