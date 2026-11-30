// Test-only configured link. No sample URL is part of the production entry.
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { GadSddContent } from '../../src/pages/gad-sdd/GadSddPage';
import '../../src/index.css';
createRoot(document.getElementById('root')!).render(<MemoryRouter><GadSddContent configuredUrl="https://example.test/gad-platform"/></MemoryRouter>);
