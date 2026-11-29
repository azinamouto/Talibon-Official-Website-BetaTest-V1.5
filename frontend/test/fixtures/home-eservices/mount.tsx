import { createRoot } from "react-dom/client";
import "../../../src/index.css";
import HomeEServices from "../../../src/pages/HomeEServices";
import home from "../../../src/pages/HomeSections.module.css";

createRoot(document.getElementById("root")!).render(
  <main><div id={home.bands} className={home.home}><HomeEServices /></div></main>
);
