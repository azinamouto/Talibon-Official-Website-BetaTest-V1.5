import { Shield, Heart, Flame, Building, TriangleAlert, Truck } from "lucide-react";
import styles from "./EmergencyHotlines.module.css";

const hotlines = [
  { name: "Police", number: "0927 400 8033", icon: Shield },
  { name: "MSWDO", number: "0916 284 0885", icon: Heart },
  { name: "Fire", number: "0936 062 0305", icon: Flame },
  { name: "DILG", number: "0906 188 086", icon: Building },
  { name: "MDRRMO", number: "0926 383 3744", icon: TriangleAlert },
  { name: "R2TMC", number: "0906 819 5569", icon: Truck },
];

export default function EmergencyHotlines() {
  return (
    <section id="emergency" aria-label="Emergency hotlines" className={styles.bar}>
      <div className={styles.list}>
        {hotlines.map(({ name, number, icon: Icon }) => (
          <a key={name} href={`tel:${number.replace(/\D/g, "")}`} className={styles.hotline} aria-label={`Call ${name} at ${number}`}>
            <Icon size={13} aria-hidden="true" />
            <span>{name}: {number}</span>
          </a>
        ))}
      </div>
    </section>
  );
}
