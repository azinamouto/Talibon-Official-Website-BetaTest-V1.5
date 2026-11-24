import { ABOUT_NAV_LINKS } from "../data/aboutNavigation";
import { m as motion, AnimatePresence } from "motion/react";
import { Menu, X, Globe, ChevronDown, ArrowUpRight, Phone, Mail, MapPin, Search, Bell, Clock, LogIn, LayoutDashboard, LogOut, User, Volume2, VolumeX } from "lucide-react";
import { useState, useEffect, useRef, lazy, Suspense } from "react";
import { Link, useLocation } from "react-router-dom";
import { HashLink } from "react-router-hash-link";
import { useStaffAuth } from "../contexts/StaffAuthContext";
import { useLanguage } from "../contexts/LanguageContext";
import { useUI } from "../contexts/UIContext";
import { useIsScrolled } from "../hooks/useIsScrolled";
import NavigationClock from './NavigationClock';
import { canPrefetchCode } from '../lib/routePrefetch';
import ErrorBoundary from './ErrorBoundary';

const loadSearch = () => import('./GlobalSearch');
const GlobalSearch = lazy(loadSearch);
const preloadSearch = () => { if (canPrefetchCode()) void loadSearch().catch(() => undefined); };

function SearchFallback({ failed = false, onClose }: { failed?: boolean; onClose: () => void }) {
  const dialog = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialog.current?.querySelector<HTMLButtonElement>('button')?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus();
    };
  }, []);
  return <div ref={dialog} role="dialog" aria-modal="true" aria-label="Site search"
    className="fixed inset-0 z-[105] bg-brand-text/40 flex items-start justify-center pt-24 px-4"
    onKeyDown={event => {
      if (event.key === 'Escape') { event.stopPropagation(); onClose(); }
      if (event.key === 'Tab') {
        const buttons = dialog.current?.querySelectorAll<HTMLButtonElement>('button');
        if (!buttons?.length) return;
        const next = event.shiftKey ? buttons[buttons.length - 1] : buttons[0];
        const edge = event.shiftKey ? buttons[0] : buttons[buttons.length - 1];
        if (document.activeElement === edge) { event.preventDefault(); next.focus(); }
      }
    }}>
    <div className="bg-white rounded-xl p-6 shadow-xl">
      <p role={failed ? 'alert' : 'status'}>{failed ? 'Search is unavailable. Reload the page to try again.' : 'Loading search…'}</p>
      <button type="button" className="mt-4 px-4 py-2 border rounded-lg" onClick={onClose}>Close search</button>
      {failed && <button type="button" className="mt-4 ml-2 px-4 py-2 border rounded-lg" onClick={() => window.location.reload()}>Reload page</button>}
    </div>
  </div>;
}

export default function Navbar() {
  const { language, setLanguage, t } = useLanguage();
  const { staff, signOut } = useStaffAuth();
  const { isNavigationOpen: isOpen, setNavigationOpen: setIsOpen } = useUI();
  const [isAudioMuted, setIsAudioMuted] = useState(true);

  useEffect(() => {
    const handleAudioSync = (e: Event) => {
      const customEvt = e as CustomEvent;
      if (typeof customEvt.detail?.muted === 'boolean') {
        setIsAudioMuted(customEvt.detail.muted);
      }
    };
    window.addEventListener('hero-audio-sync', handleAudioSync);
    return () => window.removeEventListener('hero-audio-sync', handleAudioSync);
  }, []);

  const toggleAudio = () => {
    const nextMuted = !isAudioMuted;
    setIsAudioMuted(nextMuted);
    window.dispatchEvent(new CustomEvent('hero-audio-toggle', { detail: { muted: nextMuted } }));
  };
  const location = useLocation();
  
  const handleHomeClick = (e: React.MouseEvent) => {
    if (location.pathname === "/") {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };
  
  const isScrolled = useIsScrolled(80);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchMounted, setSearchMounted] = useState(false);

  const isUserAuthenticated = staff !== null;

  const getSubLinks = (_sectionName: string, defaultLinks: any[]) => defaultLinks;

  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [mobileSubMenu, setMobileSubMenu] = useState<string | null>(null);
  const topNavLinks = [
    { name: t('home'), href: "/", isHash: false },
    { 
      name: t('about'), 
      href: "#",
      subLinks: getSubLinks("ABOUT", ABOUT_NAV_LINKS)
    },
    { 
      name: "Local Government", 
      href: "#",
      subLinks: [
        { name: "Executive Mandate", href: "/executive/mandate" },
        { name: "Legislative Mandate", href: "/legislative/mandate" },
        { name: "Organizational Chart", href: "/executive/chart" },
        { name: "Departments & Offices", href: "/about/departments" },
      ]
    },
    { name: "Citizen's Charter", href: "/transparency/charter", isHash: false },
    { name: "E-SERVICES", href: "/#popular-services", isHash: true },
  ];

  const secondaryNavLinks = [
    { 
      name: t('transparency'), 
      href: "/transparency/disclosure",
      subLinks: getSubLinks("TRANSPARENCY", [
        { name: "Full Disclosure Policy", href: "/transparency/disclosure" },
        { name: "Infrastructure Projects", href: "/transparency/infrastructure" },
        { name: "Finance Reports", href: "/transparency/finance" },
        { name: "Executive Orders", href: "/transparency/orders" },
        { name: "Budget", href: "/transparency/budget" },
        { name: "Biddings", href: "/transparency/biddings" },
      ])
    },
    { name: "BARANGAY PROFILES", href: "/about/barangays" },
    { name: "GAD-IMS", href: "/executive/gad-ims" },
    { name: "DOWNLOADABLES", href: "/downloads" },
    { 
      name: t('tourism'), 
      href: "#",
      subLinks: getSubLinks("TOURISM", [
        { name: "Interactive Map", href: "/tourism/map" },
        { name: "Tourist Spots", href: "/tourism/spots" },
        { name: "Festivities", href: "/tourism/festivities" },
        { name: "Local Delicacies", href: "/tourism/delicacies" },
      ])
    },
    { 
      name: "NEWS & UPDATES", 
      href: "/news/updates",
      subLinks: getSubLinks("NEWS", [
        { name: "Articles", href: "/news/articles" },
        { name: "Advisories", href: "/news/advisories" },
        { name: "Updates", href: "/news/updates" },
        { name: "Gallery", href: "/news/gallery" },
        { name: "Events", href: "/news/events" },
      ])
    },
    { name: "SOCIAL MEDIA", href: "https://web.facebook.com/TalibonOfficialPage?_rdc=1&_rdr#", isExternal: true },
  ];

  return (
    <motion.header 
      animate="visible"
      className="fixed top-0 left-0 right-0 z-50 pointer-events-auto shadow-2xl bg-[url('https://phillexevansnotebook.wordpress.com/wp-content/uploads/2019/01/20180410_153642.jpg')] bg-cover bg-center flex flex-col transition-all duration-300 ease-in-out"
    >
      {/* Immersive Overlay */}
      <div className="absolute inset-0 bg-brand-bg/92 backdrop-blur-[1.5px] -z-10" />

      {/* Tier 1: Utility Navigation */}
      <div className="bg-brand-bg/50 border-b border-brand-border backdrop-blur-md relative z-30">
        <div className="site-container h-7 sm:h-8 flex justify-between lg:grid lg:grid-cols-[1fr_auto_1fr] items-center text-[9px] sm:text-[11px]">
          <div className="hidden lg:block" aria-hidden="true" />
          <div className="flex items-center gap-2 sm:gap-4 xl:gap-6 divide-x divide-brand-border/60">
            <div className="flex items-center gap-2 sm:gap-3">
              <Link to="/" onClick={handleHomeClick} className="font-extrabold text-brand-text hover:text-brand-primary transition-colors tracking-tight text-[10px] sm:text-xs">GOVPH</Link>
              <a 
                href="mailto:official@talibon.gov.ph" 
                className="hidden sm:flex items-center gap-1 text-brand-text hover:text-brand-primary font-semibold transition-colors text-[9px] sm:text-[11px]"
                title="Official Municipal Contact Email"
              >
                <Mail size={11} className="text-brand-primary shrink-0" />
                <span>official@talibon.gov.ph</span>
              </a>
            </div>
            
            <nav className="hidden lg:flex items-center gap-4 xl:gap-8 pl-2 sm:pl-4 xl:pl-6">
              {topNavLinks.map((link) => (
                <div 
                  key={link.name} 
                  className="relative h-7 sm:h-8 flex items-center"
                  onMouseEnter={() => link.subLinks && setActiveDropdown(link.name)}
                  onMouseLeave={() => setActiveDropdown(null)}
                >
                  {link.subLinks ? (
                    <div className="flex flex-col h-full justify-center">
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveDropdown(activeDropdown === link.name ? null : link.name);
                        }}
                        className="text-brand-text hover:text-brand-primary font-semibold flex items-center gap-0.5 transition-colors text-[9px] sm:text-[11px]"
                      >
                        {link.name} <ChevronDown size={11} className={activeDropdown === link.name ? 'rotate-180' : ''} />
                      </button>
                      
                      <AnimatePresence>
                        {activeDropdown === link.name && (
                          <motion.div
                            initial={{ opacity: 0, y: 4, scale: 0.98 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 4, scale: 0.98 }}
                            transition={{ duration: 0.15 }}
                            className="absolute top-full left-0 w-56 bg-white shadow-2xl border border-brand-border/80 py-2 z-[100] rounded-xl overflow-hidden mt-0.5"
                          >
                            {link.subLinks.map((sub) => (
                              <Link
                                key={sub.name}
                                to={sub.href}
                                target={sub.isExternal ? "_blank" : undefined}
                                rel={sub.isExternal ? "noopener noreferrer" : undefined}
                                className="block px-3.5 py-1.5 hover:bg-brand-bg text-brand-text hover:text-brand-primary transition-all text-[11px] font-semibold"
                              >
                                {sub.name}
                              </Link>
                            ))}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  ) : link.isHash ? (
                    <HashLink 
                      to={link.href} 
                      scroll={(el) => {
                        const yOffset = -130;
                        const y = el.getBoundingClientRect().top + window.pageYOffset + yOffset;
                        window.scrollTo({ top: y, behavior: 'smooth' });
                      }}
                      className="text-brand-text hover:text-brand-primary font-semibold transition-colors text-[9px] sm:text-[11px]"
                    >
                      {link.name}
                    </HashLink>
                  ) : (
                    <Link to={link.href} onClick={link.href === "/" ? handleHomeClick : undefined} className="text-brand-text hover:text-brand-primary font-semibold transition-colors text-[9px] sm:text-[11px]">
                      {link.name}
                    </Link>
                  )}
                </div>
              ))}
            </nav>

            <div className="hidden sm:flex items-center gap-3 pl-2 sm:pl-4 xl:pl-6 border-l border-brand-border/60">
              {isUserAuthenticated && staff ? (
                <div className="flex items-center gap-3">
                  {/* Administrator Identity Badge */}
                  <div className="flex items-center gap-1.5">
                    <div className="w-6 h-6 rounded-full bg-blue-50 border border-blue-100 text-blue-600 font-extrabold flex items-center justify-center text-[10px] shadow-sm">
                      {staff?.role.charAt(0).toUpperCase()}
                    </div>
                    <div className="flex flex-col text-left">
                      <span className="text-[9px] font-black text-brand-text tracking-tight leading-none">
                        Staff
                      </span>
                      <span className="text-[7px] font-black text-brand-primary uppercase tracking-widest mt-0.5 leading-none">
                        {staff?.role.replace("_", " ")}
                      </span>
                    </div>
                  </div>

                  <Link to="/admin" className="flex items-center gap-1 text-brand-primary font-extrabold uppercase tracking-widest hover:opacity-85 transition-colors text-[9px]">
                    <LayoutDashboard size={11} />
                    DASHBOARD
                  </Link>
                  <button onClick={() => signOut()} className="flex items-center gap-1 text-brand-muted font-extrabold uppercase tracking-widest hover:text-red-600 transition-colors text-[9px]">
                    <LogOut size={11} />
                    LOGOUT
                  </button>
                </div>
              ) : (
                <Link to="/login" className="flex items-center gap-1 sm:gap-1.5 text-red-600 font-black uppercase tracking-wider hover:opacity-80 transition-all text-[9px] sm:text-[10px]">
                  <LogIn size={12} className="shrink-0" />
                  <span>ADMIN LOGIN</span>
                </Link>
              )}
            </div>
          </div>

          <div className="flex items-center justify-self-end gap-2 sm:gap-3 text-brand-text font-semibold text-[9px] sm:text-[10px]">
            <div className="hidden min-[1600px]:block whitespace-nowrap"><NavigationClock /></div>
            <div className="flex items-center gap-2 sm:gap-2.5 pl-2 sm:pl-3 border-l border-brand-border/60">
              <button 
                onClick={() => setLanguage(language === 'en' ? 'ceb' : 'en')}
                className="flex items-center gap-1 px-2 py-0.5 bg-brand-primary/5 hover:bg-brand-primary/10 text-brand-primary rounded-full transition-all text-[8px] sm:text-[9px] font-black tracking-widest uppercase border border-brand-primary/10"
              >
                <Globe size={11} />
                {language === 'en' ? 'EN' : 'CEB'}
              </button>
              <button 
                onClick={toggleAudio}
                title={isAudioMuted ? "Unmute Audio" : "Mute Audio"}
                aria-label={isAudioMuted ? "Unmute Audio" : "Mute Audio"}
                className="hover:text-brand-primary text-brand-text transition-colors p-0.5 flex items-center justify-center"
              >
                {!isAudioMuted ? (
                  <Volume2 size={14} className="text-brand-primary animate-pulse" />
                ) : (
                  <VolumeX size={14} className="text-brand-text/70 hover:text-brand-text" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Tier 2: Branding Header */}
      <div className={`bg-transparent relative z-10 transition-all duration-300 ease-in-out overflow-hidden ${
        isScrolled 
          ? "h-0 py-0 opacity-0 pointer-events-none border-none" 
          : "py-1.5 sm:py-2"
      }`}>
        <div className="site-container flex items-center justify-between">
          {/* Left Section: Logos */}
          <div className="flex items-center gap-2 sm:gap-3 w-1/4">
            <Link to="/" onClick={handleHomeClick} className="flex items-center gap-2 sm:gap-3 group">
              <div className="p-1 bg-white rounded-full shadow-md border border-brand-primary/20 group-hover:border-brand-primary transition-all duration-300">
                <img 
                  src="http://talibon.gov.ph/wp-content/uploads/2025/09/Talibon-Official-Seal-v4-2003-to-2023-.png" 
                  alt="Talibon Seal" 
                  className="object-contain transition-all duration-300 rounded-full group-hover:rotate-6 w-11 h-11 sm:w-13 sm:h-13" 
                  referrerPolicy="no-referrer"
                />
              </div>
              <img 
                src="https://upload.wikimedia.org/wikipedia/commons/thumb/b/b1/Bagong_Pilipinas_logo.png/1920px-Bagong_Pilipinas_logo.png" 
                alt="Bagong Pilipinas" 
                className="hidden xl:block object-contain h-7 sm:h-8" 
                referrerPolicy="no-referrer" 
              />
            </Link>
          </div>

          {/* Middle Section: Centered Text */}
          <Link to="/" onClick={handleHomeClick} className="flex-1 flex flex-col items-center text-center px-2 transition-transform hover:scale-[1.01]">
            <div className="flex flex-col items-center">
              <div className="flex items-center gap-1.5 mb-0.5">
                <div className="px-2.5 py-0.5 bg-gradient-to-r from-amber-400 via-yellow-300 to-yellow-100 text-slate-950 text-[8px] font-black rounded-full tracking-widest shadow-2xs font-display" style={{ fontFamily: "'Outfit', sans-serif" }}>#TALIBOOM</div>
              </div>
              <h1 className="font-black text-yellow-400 filter drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] tracking-tighter leading-none mb-0.5 text-base sm:text-xl lg:text-[26px]" style={{ fontFamily: "'Outfit', sans-serif" }}>MUNICIPALITY OF TALIBON</h1>
              <div className="flex items-center gap-1.5">
                <p className="text-yellow-400 font-black tracking-[0.2em] uppercase text-[8px] sm:text-[10px] lg:text-[11px] leading-none filter drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)] font-display" style={{ fontFamily: "'Outfit', sans-serif" }}>BOHOL'S SEAFOOD CAPITAL 🦀</p>
              </div>
            </div>
          </Link>

          {/* Right Section: Province of Bohol Seal & Carlos P. Garcia Portrait */}
          <div className="flex items-center justify-end gap-2 sm:gap-3 w-1/4">
            <Link to="/" onClick={handleHomeClick} className="flex items-center justify-end gap-2 sm:gap-3 group">
              <img 
                src="https://upload.wikimedia.org/wikipedia/commons/thumb/b/b0/Bohol_Province_Seal.png/500px-Bohol_Province_Seal.png" 
                alt="Province of Bohol Official Seal" 
                className="hidden xl:block object-contain h-7 sm:h-8" 
              />
              <div className="p-1 bg-white rounded-full shadow-md border border-brand-primary/20 group-hover:border-brand-primary transition-all duration-300">
                <img 
                  src={`${import.meta.env.BASE_URL}images/carlos-p-garcia.webp`}
                  alt="Pres. Carlos P. Garcia" 
                  width="256" height="362" decoding="async"
                  className="object-cover object-[center_15%] transition-all duration-300 rounded-full group-hover:scale-105 w-11 h-11 sm:w-13 sm:h-13" 
                />
              </div>
            </Link>
          </div>
        </div>
      </div>

      {/* Tier 3: Secondary Navigation (Blue -> Light Blue -> White Gradient Bar) */}
      <div className={`bg-[linear-gradient(90deg,#0284C7_0%,#38BDF8_50%,#FFFFFF_100%)] backdrop-blur-md border-none relative z-20 transition-all duration-300 ${
        isScrolled ? "shadow-md" : ""
      }`}>
        <div className="site-container flex items-center justify-between relative transition-all duration-300">
          
          {/* Left: Mini Seal & Title (Visible when scrolled) */}
          <div className="flex items-center gap-1.5 min-w-[100px] lg:min-w-[140px]">
            <AnimatePresence>
              {isScrolled && (
                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.2 }}
                >
                  <Link 
                    to="/" 
                    onClick={handleHomeClick} 
                    className="flex items-center gap-1.5 py-1 hover:opacity-85 transition-opacity cursor-pointer group"
                    title="Back to top"
                  >
                    <img 
                      src="http://talibon.gov.ph/wp-content/uploads/2025/09/Talibon-Official-Seal-v4-2003-to-2023-.png" 
                      alt="Talibon Seal" 
                      className="w-6 h-6 object-contain rounded-full bg-white p-0.5 shadow-xs group-hover:scale-105 transition-transform" 
                      referrerPolicy="no-referrer"
                    />
                    <span className="text-white text-[10px] font-black tracking-widest uppercase font-display hidden sm:inline-block">
                      TALIBON
                    </span>
                  </Link>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Center: Navigation Links */}
          <div className="hidden lg:flex items-center justify-center flex-1">
            {secondaryNavLinks.map((link) => (
              <div 
                key={link.name} 
                className="relative group/secondary"
                onMouseEnter={() => link.subLinks && setActiveDropdown(link.name)}
                onMouseLeave={() => setActiveDropdown(null)}
              >
                <div className="flex flex-col">
                  {link.subLinks ? (
                    <div className="flex items-center">
                      <Link 
                        to={link.href} 
                        className={`pl-2.5 sm:pl-3 ${link.href === '#' ? 'pointer-events-none' : ''} py-1 sm:py-1.5 text-slate-950 font-black text-[9px] sm:text-[10px] tracking-wider hover:bg-slate-900/10 transition-all duration-300 drop-shadow-2xs`}
                      >
                        {link.name}
                      </Link>
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveDropdown(activeDropdown === link.name ? null : link.name);
                        }}
                        className="pr-2.5 sm:pr-3 py-1 sm:py-1.5 text-slate-950 hover:bg-slate-900/10 transition-all duration-300"
                      >
                        <ChevronDown size={12} className={activeDropdown === link.name ? 'rotate-180' : ''} />
                      </button>
                    </div>
                  ) : (
                    <Link 
                      to={link.href} 
                      target={link.isExternal ? "_blank" : undefined}
                      onClick={link.href === "/" ? handleHomeClick : undefined}
                      className="px-2.5 sm:px-3 py-1 sm:py-1.5 text-slate-950 font-black text-[9px] sm:text-[10px] tracking-wider hover:bg-slate-900/10 transition-all duration-300 block drop-shadow-2xs"
                    >
                      {link.name}
                    </Link>
                  )}
                  
                  <AnimatePresence>
                    {activeDropdown === link.name && link.subLinks && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.98, y: 4 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.98, y: 4 }}
                        transition={{ duration: 0.15 }}
                        className="absolute top-full left-1/2 -translate-x-1/2 w-56 bg-white shadow-2xl border border-brand-border/80 py-2 z-[100] rounded-xl overflow-hidden mt-0.5"
                      >
                        {link.subLinks.map((sub) => (
                          <Link
                            key={sub.name}
                            to={sub.href}
                            className="block px-4 py-2 hover:bg-brand-primary/5 text-brand-text hover:text-brand-primary transition-all text-[11px] font-bold tracking-tight"
                          >
                            {sub.name}
                          </Link>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            ))}
          </div>

          {/* Right: Search and Mobile Hamburger Buttons */}
          <div className="flex items-center gap-1.5 justify-end min-w-[100px] lg:min-w-[140px]">
            <button 
              onClick={() => { setSearchMounted(true); setIsSearchOpen(true); }}
              onPointerEnter={event => { if (event.pointerType === 'mouse') preloadSearch(); }}
              onFocus={preloadSearch}
              className="hover:bg-slate-900/10 rounded-full text-slate-950 transition-all hover:scale-110 active:scale-95 flex items-center justify-center border border-slate-900/10 p-1 sm:p-1.5"
              title="Search"
            >
              <Search size={14} className="stroke-[2.5]" />
            </button>
            <button 
              onClick={() => setIsOpen(!isOpen)}
              aria-label="Open navigation"
              aria-expanded={isOpen}
              aria-controls="mobile-navigation"
              className="lg:hidden hover:bg-slate-900/10 rounded-full text-slate-950 transition-all hover:scale-110 active:scale-95 flex items-center justify-center border border-slate-900/10 p-1 sm:p-1.5"
              title="Menu"
            >
              {isOpen ? <X size={18} className="stroke-[2.5]" /> : <Menu size={18} className="stroke-[2.5]" />}
            </button>
          </div>

        </div>
      </div>

      {/* Mobile Menu Overlay */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            id="mobile-navigation"
            initial={{ opacity: 0, x: "100%" }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: "100%" }}
            className="fixed inset-0 z-[100] bg-brand-bg lg:hidden overflow-y-auto"
          >
            <div className="p-6 h-full flex flex-col">
              <div className="flex justify-between items-center mb-8">
                <Link to="/" onClick={(e) => { setIsOpen(false); handleHomeClick(e); }}>
                  <img src="http://talibon.gov.ph/wp-content/uploads/2025/09/Talibon-Official-Seal-v4-2003-to-2023-.png" alt="Seal" className="h-16" />
                </Link>
                <button aria-label="Close navigation" onClick={() => setIsOpen(false)} className="p-2 border border-brand-primary rounded-xl text-brand-primary"><X size={24} /></button>
              </div>

              <div className="space-y-4">
                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Main Menu</p>
                {topNavLinks.map(link => (
                  <div key={link.name}>
                    {link.subLinks ? (
                      <>
                        <button 
                          onClick={() => setMobileSubMenu(mobileSubMenu === link.name ? null : link.name)}
                          className="w-full text-left py-2 text-lg font-black text-brand-text flex justify-between items-center"
                        >
                          {link.name} <ChevronDown size={18} />
                        </button>
                        {mobileSubMenu === link.name && (
                          <div className="pl-4 py-2 space-y-2 border-l-2 border-brand-primary/20">
                            {link.subLinks.map(sub => (
                              <Link key={sub.name} to={sub.href} onClick={() => setIsOpen(false)} className="block py-1 text-sm font-bold text-brand-muted">{sub.name}</Link>
                            ))}
                          </div>
                        )}
                      </>
                    ) : link.isHash ? (
                      <HashLink 
                        to={link.href} 
                        scroll={(el) => {
                          const yOffset = -160;
                          const y = el.getBoundingClientRect().top + window.pageYOffset + yOffset;
                          window.scrollTo({ top: y, behavior: 'smooth' });
                        }}
                        onClick={() => setIsOpen(false)} 
                        className="block py-2 text-lg font-black text-brand-text"
                      >
                        {link.name}
                      </HashLink>
                    ) : (
                      <Link 
                        to={link.href} 
                        onClick={(e) => { 
                          setIsOpen(false); 
                          if (link.href === "/") handleHomeClick(e); 
                        }} 
                        className="block py-2 text-lg font-black text-brand-text"
                      >
                        {link.name}
                      </Link>
                    )}
                  </div>
                ))}

                <p className="text-[10px] font-black text-brand-muted uppercase tracking-widest mt-8">Government Portal</p>
                {secondaryNavLinks.map(link => (
                  <div key={link.name}>
                    {link.subLinks ? (
                      <div>
                        <button 
                          onClick={() => setMobileSubMenu(mobileSubMenu === link.name ? null : link.name)}
                          className="w-full text-left py-2 text-lg font-black text-brand-primary flex justify-between items-center"
                        >
                          {link.name} <ChevronDown size={18} />
                        </button>
                        {mobileSubMenu === link.name && (
                          <div className="pl-4 py-2 space-y-2 border-l-2 border-brand-primary/20">
                            {link.subLinks.map(sub => (
                              <Link key={sub.name} to={sub.href} onClick={() => setIsOpen(false)} className="block py-1 text-sm font-bold text-brand-muted">{sub.name}</Link>
                            ))}
                          </div>
                        )}
                      </div>
                    ) : (
                      <Link 
                        to={link.href} 
                        onClick={(e) => { 
                          setIsOpen(false); 
                          if (link.href === "/") handleHomeClick(e); 
                        }} 
                        className="block py-2 text-lg font-black text-brand-primary"
                      >
                        {link.name}
                      </Link>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {searchMounted && <ErrorBoundary componentName="Search" fallback={isSearchOpen ? <SearchFallback failed onClose={() => setIsSearchOpen(false)} /> : null}>
        <Suspense fallback={isSearchOpen ? <SearchFallback onClose={() => setIsSearchOpen(false)} /> : null}>
        <GlobalSearch isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />
      </Suspense></ErrorBoundary>}
    </motion.header>
  );
}
