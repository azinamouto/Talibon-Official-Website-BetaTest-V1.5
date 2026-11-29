import { useRef, type ReactNode } from "react";
import { Mail, Phone, Users, MapPin, Award, Ruler } from "lucide-react";
import HomeScrollControls from "./HomeScrollControls";
import HomeWeatherCard from "./HomeWeatherCard";
import MayorQuote from "./MayorQuote";
import { Link } from "react-router-dom";
import HomeStat from "./HomeStat";
import HomeEServices from "./HomeEServices";
import HomeInvestment from "./HomeInvestment";
import HomeTouristSpots from "./HomeTouristSpots";
import PublicMapCanvas from "../components/PublicMapCanvas";
import s from "./HomeSections.module.css";

const facebook = "https://www.facebook.com/TalibonOfficialPage";
const maps = "https://www.google.com/maps?q=" + encodeURIComponent("Talibon Municipal Hall, Poblacion, Talibon, Bohol, Philippines");
const mayor = "Hon. Janette Aurestila-Garcia";
const documents = [
  ["Annual budget", "Approved budget documents, appropriation ordinances, and allocation summaries.", "/transparency/budget"],
  ["Bids and public offerings", "Invitations to bid, abstracts of bids, notices of award, and contracts.", "/transparency/biddings"],
  ["Annual procurement plan", "Consolidated plan and updates, including all procurement activities.", "/transparency/disclosure"],
  ["Full disclosure policy", "DILG Full Disclosure Policy and SGLG compliance reports.", "/transparency/disclosure"],
];

function FacebookLink({ children, className }: { children: ReactNode; className?: string }) {
  return <a href={facebook} target="_blank" rel="noopener noreferrer" className={className}>{children}</a>;
}

function Band({ id, title, description, link, children }: {
  id: string; title: string; description?: string; link?: ReactNode; children: ReactNode;
}) {
  return <section id={id} aria-labelledby={id + "-heading"}><div className={s.inner}>
    <header><div><h2 id={id + "-heading"}>{title}</h2>{description && <p>{description}</p>}</div>{link}</header>
    {children}
  </div></section>;
}

export default function HomeSections() {
  const bands = useRef<HTMLDivElement>(null);
  return <div id={s.bands} className={s.home} ref={bands}>
    <section id="about" aria-labelledby="mayor-heading"><div className={s.inner}>
      <div className={s.mayor}>
        <img src={import.meta.env.BASE_URL + "images/mayor-janette.webp"} alt="Municipal Mayor Janette Aurestila-Garcia" loading="lazy" />
        <div><h2 id="mayor-heading">A message from the Mayor</h2>
          <MayorQuote>As the home of the late President Carlos P. Garcia, we carry a legacy of greatness. As Bohol’s Seafood Capital, we invite you to experience the bounty of our seas and the warmth of our community. Together, let us continue to build a brighter, more prosperous future for every Talibongnon.</MayorQuote>
          <strong>{mayor}</strong><p>Municipal Mayor of Talibon, Bohol</p>
          <Link to="/about/history">Read Talibon’s history</Link>
        </div>
      </div>
      <div className={s.pair}>
        <article className={s.panel}><h3>Vision</h3><p>To be a premier center of commerce and eco-tourism in Northern Bohol.</p></article>
        <article className={s.panel}><h3>Mission</h3><p>Empowering citizens through sustainable development and digital governance.</p></article>
      </div>
    </div></section>
    <HomeEServices />
    <Band id="glance" title="Talibon at a glance" link={<Link to="/about/profile">View Statistics</Link>}>
      <div className={s.stats}>
        <HomeStat target={71450} label="Population" detail="2024 Census" icon={<Users size={22} />} />
        <HomeStat target={25} label="Barangays" detail="Administrative Units" icon={<MapPin size={22} />} />
        <HomeStat target="1st Class" label="Municipality" detail="Income Classification" icon={<Award size={22} />} />
        <HomeStat target={140.46} label="Land Area" detail="Total Municipal Area" icon={<Ruler size={22} />} digits={2} unit=" km²" />
      </div>
    </Band>
    <Band id="weather" title="Weather and map of Talibon">
      <div className={s.location}><HomeWeatherCard />
      <figure id="location" className={s.map}>
        <PublicMapCanvas points={[{ id: 'talibon', name: 'Talibon, Bohol', position: [10.1506, 124.3323] }]} className={s.interactiveMap} label="Explore Talibon map" />
        <figcaption><MapPin size={14} aria-hidden="true" />
          <a href={maps} target="_blank" rel="noopener noreferrer" aria-label="Open in Maps">Municipal Hall, Poblacion, Talibon, Bohol 6325</a>
        </figcaption>
      </figure></div>
    </Band>
    <Band id="leadership" title="Municipal leadership" link={<Link to="/executive/chart">View all officials</Link>}>
      <div className={s.pair}>
        {/* TODO: replace with official data */}
        {[[mayor, "Municipal Mayor", "mayor@talibon.gov.ph", "+63 38 515 9001"], ["Name unavailable", "Municipal Vice Mayor", "Email unavailable", "Phone unavailable"]].map(([name, role, email, phone]) =>
          <article key={role} className={s.official}><span>{role}</span><h3>{name}</h3>
            <p><Mail size={16} aria-hidden="true" />{email}</p>
            <p><Phone size={16} aria-hidden="true" />{phone}</p>
          </article>)}
      </div>
      <p className={s.note}>Looking for an office? <Link to="/about/departments">See municipal offices and departments</Link></p>
    </Band>
    <Band id="transparency" title="Transparency and accountability" description="Official reports, budget allocations, and procurement activities of the Municipal Government of Talibon.">
      <div className={s.documents}>{documents.map(([title, description, path]) =>
        <Link key={title} to={path} className={s.panel}><h3>{title}</h3><p>{description}</p><span>View documents</span></Link>)}</div>
    </Band>
    <HomeInvestment />
    <HomeTouristSpots />
    <Band id="social-updates" title="Latest updates" link={<FacebookLink>View all</FacebookLink>}>
      <div className={s.updates}><div><h3>Real-time updates, straight from our page</h3>
        <p>Follow the Talibon Official Page for the latest announcements, advisories, events, and community updates as they happen.</p>
        <ul><li>Official announcements and advisories</li><li>Events and community programs</li><li>Posted in real time, as it happens</li></ul>
        <FacebookLink className={s.cta}>Visit our Facebook page</FacebookLink>
      </div><div className={s.feed}>
        <iframe title="Timeline of the Talibon Official Facebook Page" loading="lazy" height="700" src={"https://www.facebook.com/plugins/page.php?href=" + encodeURIComponent(facebook) + "&tabs=timeline&small_header=false&adapt_container_width=true&width=440&height=700"} />
        <p>Can’t see the feed? <FacebookLink>Open it on Facebook</FacebookLink></p>
      </div></div>
    </Band>
    <HomeScrollControls bands={bands} />
  </div>;
}
