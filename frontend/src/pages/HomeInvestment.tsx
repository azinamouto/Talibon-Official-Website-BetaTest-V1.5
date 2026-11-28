import s from "./HomeSections.module.css";

const sectors = [
  ["Seafood and fisheries", "Bohol’s Seafood Capital, anchored by the seafood terminal and eco-agri hub."],
  ["Eco-agriculture", "Agricultural support, livestock, and crop programs from the municipal government."],
  ["Tourism and hospitality", "Ecotourism and heritage destinations, including the Danajon Bank double barrier reef."],
];

const guide = "#"; // TODO: set destination
const contact = "#"; // TODO: set destination

export default function HomeInvestment() {
  return <section id="investment" aria-labelledby="investment-heading">
    <div className={s.inner}>
      <header>
        <div><h2 id="investment-heading">Invest in Talibon</h2>
          <p>A growing center for seafood and fisheries, eco-agriculture, and tourism in Northern Bohol.</p>
        </div>
        <a href={guide}>Investment guide</a>
      </header>
      <div className={s.stats}>{sectors.map(([title, description]) =>
        <article className={s.panel} key={title}><h3>{title}</h3><p>{description}</p></article>
      )}</div>
      <a className={s.cta} style={{ marginTop: 28 }} href={contact}>Talk to us about investing</a>
    </div>
  </section>;
}
