import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import BarangayLogo from '../../../components/BarangayLogo';
import type { BarangayProfile } from './barangayPresentation';
import s from './BarangayProfilesContent.module.css';

export function ProfileSeal({ profile, large = false }: { profile: BarangayProfile; large?: boolean }) {
  return <span className={`${s.seal} ${large ? s.largeSeal : ''}`}><BarangayLogo name={profile.name} className={s.sealImage} fallback={<span className={s.initial} aria-hidden="true">{profile.name.charAt(0)}</span>} /></span>;
}
export function ProfileType({ location }: { location?: BarangayProfile['location'] }) {
  return location ? <span className={`${s.type} ${location === 'Island' ? s.island : ''}`}>{location}</span> : null;
}
export default function BarangayProfilePanel({ profile, origin, onClosed }: { profile: BarangayProfile | null; origin: HTMLButtonElement | null; onClosed: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [closing, setClosing] = useState(false);
  useEffect(() => {
    if (!profile || !dialog.current) return;
    const element = dialog.current;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    setClosing(false);
    element.showModal(); closeButton.current?.focus();
    return () => { clearTimeout(timer.current); element.close(); document.body.style.overflow = overflow; };
  }, [profile]);
  function close() {
    if (closing) return;
    setClosing(true);
    const finish = () => { dialog.current?.close(); onClosed(); origin?.focus({ preventScroll: true }); };
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) finish();
    else timer.current = setTimeout(finish, 380);
  }
  function trapFocus(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.key !== 'Tab') return;
    const focusable = [...(dialog.current?.querySelectorAll<HTMLElement>('button,a[href],input,select,textarea,[tabindex]:not([tabindex="-1"])') ?? [])].filter(element => !element.hasAttribute('disabled'));
    const first = focusable[0], last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
  }
  function backdrop(event: MouseEvent<HTMLDialogElement>) {
    if (event.target !== event.currentTarget) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) close();
  }
  const value = (text?: string) => <dd className={text ? undefined : s.missing}>{text || 'Not yet available'}</dd>;
  return <dialog ref={dialog} className={s.panel} aria-modal="true" aria-labelledby="barangay-panel-name" data-closing={closing} onCancel={event => { event.preventDefault(); close(); }} onClick={backdrop} onKeyDown={trapFocus}>
    {profile && <div className={s.panelContent}>
      <header className={s.panelHeader}>
        <button ref={closeButton} type="button" className={s.close} aria-label="Close barangay profile" onClick={close}>×</button>
        <ProfileSeal profile={profile} large /><h2 id="barangay-panel-name">{profile.name}</h2><ProfileType location={profile.location} />
      </header>
      <div className={s.panelBody}><dl>
        <div><dt>Barangay captain</dt>{value(profile.captain)}</div><div><dt>Office hours</dt>{value(profile.officeHours)}</div>
        <div><dt>Area</dt>{value(profile.location ? `${profile.location} barangay of Talibon` : undefined)}</div><div><dt>Contact</dt>{value(profile.contact)}</div>
        {profile.address && <div><dt>Office address</dt>{value(profile.address)}</div>}{profile.population && <div><dt>Population</dt><dd>{profile.population.toLocaleString('en-US')}</dd></div>}
      </dl><button type="button" className={s.outline} onClick={close}>Back to all barangays</button></div>
    </div>}
  </dialog>;
}
