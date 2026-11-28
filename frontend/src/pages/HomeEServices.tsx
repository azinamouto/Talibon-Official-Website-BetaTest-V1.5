import styles from "./HomeSections.module.css";

const services = [
  ["Online permits", "Business and building permit applications."],
  ["Online payments", "Real property and business tax."],
  ["Document requests", "Certificates delivered without the queue."],
];

export default function HomeEServices() {
  return (
    <section id="popular-services" aria-labelledby="eservices-heading" className={styles.teaser}>
      <div className={styles.inner}>
        <div className={styles.teaserPanel}>
          <div className={styles.teaserTitle}>
            <h2 id="eservices-heading">E-services</h2>
            <span>Coming soon</span>
          </div>
          <p className={styles.teaserIntro}>Apply, pay, and request documents online. Until launch, please visit the municipal hall for these services.</p>
          <ul className={styles.teaserItems}>
            {services.map(([title, description]) => (
              <li key={title}><h3>{title}</h3><p>{description}</p></li>
            ))}
          </ul>
          <p className={styles.teaserClosing}>Follow our announcements to know when e-services go live.</p>
        </div>
      </div>
    </section>
  );
}
