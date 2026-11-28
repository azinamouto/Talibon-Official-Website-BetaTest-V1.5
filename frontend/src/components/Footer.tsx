import { motion } from "motion/react";
import { Phone, Mail, MapPin, Facebook, Twitter, Instagram, ArrowUpRight, Globe, ArrowRight, LogIn } from "lucide-react";
import { Link } from "react-router-dom";

export default function Footer() {
  const hotlines = [
    { name: "BFP Talibon", number: "09506329025" },
    { name: "PNP Talibon", number: "09985986442" },
    { name: "MDRRMO", number: "09105035390" },
    { name: "RHU Talibon", number: "09175620239" },
  ];

  const govLinks = [
    { name: "Office of The President", href: "https://op-proper.gov.ph/" },
    { name: "Senate of the Philippines", href: "https://legacy.senate.gov.ph/" },
    { name: "House of Representatives", href: "https://www.congress.gov.ph/" },
  ];

  return (
    <footer id="contact" className="mt-8 bg-[#0032a0] text-white">
      <div className="mx-auto max-w-[1440px] px-6 pt-12 pb-6 sm:px-8 lg:px-12 lg:pt-16">
        <div className="grid grid-cols-1 gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-[1.45fr_1fr_1fr_1fr] lg:gap-x-14">
          {/* Branding */}
          <div className="space-y-3">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12">
                <img 
                  src="http://talibon.gov.ph/wp-content/uploads/2025/09/Talibon-Official-Seal-v4-2003-to-2023-.png" 
                  alt="Official Seal" 
                  loading="lazy"
                  decoding="async"
                  width="48"
                  height="48"
                  className="w-full h-auto"
                  referrerPolicy="no-referrer"
                />
              </div>
              <div>
                <h2 className="text-xl font-extrabold tracking-tight font-display">TALIBON</h2>
                <p className="text-[10px] font-extrabold text-white tracking-[0.3em] uppercase">Province of Bohol</p>
              </div>
            </div>
            <p className="text-white/85 text-sm font-medium leading-relaxed max-w-xs">
              The official digital gateway of the Municipality of Talibon. Committed to transparency, innovation, and service.
            </p>
            <div className="flex gap-4">
              {[Facebook, Twitter, Instagram].map((Icon, i) => (
                <a key={`social-icon-${i}`} href="#" className="w-10 h-10 rounded-full bg-white/10 border border-white/25 flex items-center justify-center hover:bg-white/20 hover:text-white transition-all text-white">
                  <Icon size={18} />
                </a>
              ))}
            </div>
          </div>

          {/* Contact */}
          <div>
            <span className="block mb-4 font-mono text-xs font-semibold tracking-widest uppercase text-white">Contact Us</span>
            <div className="space-y-3">
              <div className="flex items-start gap-4">
                <MapPin size={18} className="text-white mt-1" />
                <p className="text-sm font-medium text-white leading-relaxed">Municipal Hall, Poblacion, Talibon, Bohol, 6325, Philippines</p>
              </div>
              <div className="flex items-center gap-4">
                <Phone size={18} className="text-white" />
                <p className="text-sm font-medium text-white leading-relaxed">(038) 422-2895</p>
              </div>
              <div className="flex items-center gap-4">
                <Mail size={18} className="text-white" />
                <p className="text-sm font-medium text-white leading-relaxed">talibonofficial@gmail.com</p>
              </div>
            </div>
          </div>

          {/* Hotlines */}
          <div>
            <span className="block mb-4 font-mono text-xs font-semibold tracking-widest uppercase text-white">Emergency</span>
            <div className="space-y-3">
              {hotlines.map((hotline, i) => (
                <div key={`hotline-${i}`} className="flex justify-between items-center group">
                  <span className="text-sm text-white/85">{hotline.name}</span>
                  <span className="text-sm tabular-nums text-white">{hotline.number}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Gov Links */}
          <div>
            <span className="block mb-4 font-mono text-xs font-semibold tracking-widest uppercase text-white">Government</span>
            <div className="space-y-3">
              {govLinks.map((link, i) => (
                <a key={`gov-link-${i}`} href={link.href} className="flex items-center gap-2 text-sm text-white/85 hover:text-white hover:underline group">
                  {link.name}
                  <ArrowUpRight size={14} className="opacity-0 group-hover:opacity-100 transition-all" />
                </a>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom */}
        <div className="mt-10 border-t border-white/15 pt-5 flex flex-col items-start gap-4 lg:mt-14 lg:flex-row lg:flex-wrap lg:items-center lg:justify-between">
          <p className="text-[10px] font-bold text-white/85 tracking-[0.2em] uppercase">
            © 2024 Municipality of Talibon. All Rights Reserved.
          </p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold text-white/85 uppercase tracking-widest">Powered by</span>
              <span className="text-[10px] font-extrabold text-white uppercase">Felji</span>
            </div>
            <Link to="/privacy-policy" className="text-[10px] font-bold text-white/85 hover:text-white uppercase tracking-widest transition-colors flex items-center gap-1.5">
              Privacy Policy
            </Link>
            <a href="mailto:official@talibon.gov.ph" className="flex items-center gap-2 text-sm text-white hover:text-white">
              <Mail size={14} aria-hidden="true" />official@talibon.gov.ph
            </a>
            <Link to="/login" className="text-[10px] font-bold text-white/85 hover:text-white uppercase tracking-widest transition-colors flex items-center gap-2">
              <LogIn size={10} />
              Admin Login
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}


