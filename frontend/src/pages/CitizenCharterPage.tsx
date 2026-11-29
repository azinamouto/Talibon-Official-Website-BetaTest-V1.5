import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Star, Clock, ClipboardList, List, Shield, CheckCircle2, Zap } from 'lucide-react';
import CharterDocumentCover from './CharterDocumentCover';
import CharterInfoSection from './CharterInfoSection';
import styles from './CitizenCharterPage.module.css';

const contents = [
  { title: 'Service standards', description: 'The commitments the municipality makes to its citizens.', icon: Star },
  { title: 'Processing times', description: 'How long each municipal service takes.', icon: Clock },
  { title: 'Requirements', description: 'What you need to bring or submit.', icon: ClipboardList },
  { title: 'Procedures', description: 'The steps to follow for each service.', icon: List },
];
const principles = [
  { title: 'Transparency', description: 'Ensuring open and honest communication between the LGU and the people of Talibon.', icon: Shield },
  { title: 'Accountability', description: 'Holding our government officials responsible for the quality of services provided.', icon: CheckCircle2 },
  { title: 'Efficiency', description: 'Streamlining processes to serve our citizens faster and more effectively.', icon: Zap },
];

export default function CitizenCharterPage() {
  const pdfUrl = "http://talibon.gov.ph/wp-content/uploads/2026/02/2025-CITIZENS-CHARTER-FINALE.pdf";
  useEffect(() => { window.scrollTo(0, 0); }, []);
  return (
    <div className={styles.page}>
      <section className={styles.hero} aria-labelledby="charter-title">
        <div className={`${styles.inner} ${styles.heroGrid}`}>
          <div className={styles.heroCopy}>
            <nav aria-label="Breadcrumb" className={styles.breadcrumb}>
              <Link to="/">Home</Link><span aria-hidden="true"> / </span>
              <span aria-current="page">Citizen's Charter</span>
            </nav>
            <h1 id="charter-title">Citizen's Charter</h1>
            <span className={styles.edition}>2025 edition</span>
            <p className={styles.intro}>The Citizen's Charter is an official document of commitments made by the Municipal Government of Talibon to its citizens, detailing public service standards, processing times, requirements, and procedures for all municipal services.</p>
            <a href={pdfUrl} target="_blank" rel="noopener noreferrer" className={styles.pdfButton}>
              View PDF <ArrowUpRight size={18} strokeWidth={1.8} aria-hidden="true" />
            </a>
          </div>
          <div className={styles.coverEntrance}><CharterDocumentCover pdfUrl={pdfUrl} /></div>
        </div>
      </section>
      <CharterInfoSection id="charter-inside" title="What's inside" lead="Standards, timelines, requirements, and procedures for every municipal service." items={contents} />
      <CharterInfoSection id="charter-principles" title="Principles behind the Charter" lead="The values that guide how the municipality serves its citizens." items={principles} principles />
    </div>
  );
}
