import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import "../../../src/index.css";
import HomeTouristGallery, { touristSpots } from "../../../src/pages/HomeTouristGallery";
import home from "../../../src/pages/HomeSections.module.css";

const requested = Math.min(8, Math.max(2, Number(new URLSearchParams(location.search).get("count")) || 2));
// Capacity checks repeat the two existing records; these are not additional destinations.
const spots = Array.from({ length: requested }, (_, index) => ({ ...touristSpots[index % touristSpots.length] }));
createRoot(document.getElementById("root")!).render(<MemoryRouter><main>
  <div id={home.bands} className={home.home}>
    <HomeTouristGallery spots={spots} />
    <section id="social-updates" aria-label="Following section" style={{ height: 120 }} />
  </div>
</main></MemoryRouter>);
