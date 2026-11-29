import { useRef } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import "../../../src/index.css";
import HomeMayorSection from "../../../src/pages/HomeMayorSection";
import HomeScrollControls from "../../../src/pages/HomeScrollControls";
import home from "../../../src/pages/HomeSections.module.css";

function Fixture() {
  const bands = useRef<HTMLDivElement>(null);
  return <MemoryRouter><main>
    <div aria-hidden="true" style={{ height: 1100 }} />
    <div id={home.bands} className={home.home} ref={bands}>
      <HomeMayorSection />
      <HomeScrollControls bands={bands} />
    </div>
  </main></MemoryRouter>;
}
createRoot(document.getElementById("root")!).render(<Fixture />);
