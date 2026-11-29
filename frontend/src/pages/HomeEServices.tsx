import home from "./HomeSections.module.css";
import styles from "./HomeEServices.module.css";
import HomeEServicesConstruction from "./HomeEServicesConstruction";

const services = [
  ["Online permits", "Business and building permit applications."],
  ["Online payments", "Real property and business tax."],
  ["Document requests", "Certificates delivered without the queue."],
];

export default function HomeEServices() {
  return (
    <section id="popular-services" aria-labelledby="eservices-heading" className={home.teaser}>
      <div className={home.inner}>
        <div className={styles.panel}>
          <div className={styles.text}>
            <div className={styles.title}>
              <h2 id="eservices-heading">E-services</h2>
              <span className={styles.tag}><span className={styles.dot} aria-hidden="true" />Coming soon</span>
            </div>
            <p className={styles.introCopy}>Apply, pay, and request documents online. Until launch, please visit the municipal hall for these services.</p>
            <ul className={styles.items}>
              {services.map(([title, description]) => (
                <li key={title}><h3>{title}</h3><p>{description}</p></li>
              ))}
            </ul>
            <p className={styles.closing}>Follow our announcements to know when e-services go live.</p>
          </div>
          <div className={styles.illustration}><HomeEServicesConstruction /></div>
        </div>
      </div>
    </section>
  );
}
