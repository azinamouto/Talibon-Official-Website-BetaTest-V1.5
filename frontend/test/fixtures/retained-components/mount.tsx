import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { AppConfigProvider } from '../../../src/contexts/AppConfigContext';
import { UIProvider } from '../../../src/contexts/UIContext';
import { LanguageProvider } from '../../../src/contexts/LanguageContext';
import { StaffAuthProvider } from '../../../src/contexts/StaffAuthContext';
import '../../../src/index.css';
import About from '../../../src/components/About';
import Services from '../../../src/components/Services';
import Tourism from '../../../src/components/Tourism';
import PopularServices from '../../../src/components/PopularServices';
import MunicipalOffices from '../../../src/components/MunicipalOffices';
import BarangaySelector from '../../../src/components/BarangaySelector';
import CitizensCharterSection from '../../../src/components/CitizensCharterSection';
import TransparencyGovernance from '../../../src/components/TransparencyGovernance';
import ConnectWithTalibon from '../../../src/components/ConnectWithTalibon';
import NewsTodaySection from '../../../src/components/NewsTodaySection';

const router = createBrowserRouter([{ path: '*', element: <main>
  <About /><NewsTodaySection /><PopularServices /><BarangaySelector /><MunicipalOffices />
  <Services /><CitizensCharterSection /><TransparencyGovernance /><Tourism /><ConnectWithTalibon />
</main> }]);

createRoot(document.getElementById('root')!).render(<AppConfigProvider><UIProvider><LanguageProvider>
  <StaffAuthProvider><RouterProvider router={router} /></StaffAuthProvider>
</LanguageProvider></UIProvider></AppConfigProvider>);
