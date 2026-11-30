import layout from "../../styles/InnerPageLayout.module.css";
import React, { useState, useEffect, useRef } from "react";
import { Link } from 'react-router-dom';
import { MapPin, Clock, Phone, ExternalLink, X, Eye, ArrowLeft, ArrowRight, Search, Compass, Sparkles } from "lucide-react";
import s from './SpotsView.module.css';
export interface Spot {
  id: string;
  name: string;
  description?: string;
  featured_image?: string;
  location?: string;
  opening_hours?: string;
  contact_details?: string;
  google_maps_link?: string;
  gallery_images?: string[];
  category?: string;
  highlights?: string[];
}

interface SpotsViewProps { data: Spot[]; loading?: boolean; error?: string | null; onRetry?: () => void }
function SpotImage({ spot }: { spot: Spot }) {
  const [failed, setFailed] = useState<string>();
  return <div className={s.image}>
    {spot.featured_image && spot.featured_image !== failed && <img src={spot.featured_image} alt={spot.name} loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(spot.featured_image)} />}
    {spot.category && <span className={s.tag}>{spot.category}</span>}
  </div>;
}
function publishedDate(spot: Spot) {
  const value = Reflect.get(spot, 'created_at') || Reflect.get(spot, 'date') || Reflect.get(spot, 'updated_at');
  const stamp = typeof value === 'string' ? Date.parse(value) : NaN;
  return Number.isFinite(stamp) ? stamp : 0;
}
export default function SpotsView({ data, loading = false, error, onRetry }: SpotsViewProps) {
  const [selectedSpot, setSelectedSpot] = useState<Spot | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [sort, setSort] = useState('az');
  const search = useRef<HTMLInputElement>(null);
  const spots = Array.isArray(data) ? data : [];
  useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSelectedSpot(null);
      const target = event.target as HTMLElement | null;
      if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey || target?.closest('input,textarea,select,[contenteditable]:not([contenteditable="false"]),[role="textbox"]') || !search.current) return;
      event.preventDefault(); search.current.focus();
    };
    window.addEventListener('keydown', keydown);
    return () => window.removeEventListener('keydown', keydown);
  }, []);
  useEffect(() => {
    if (selectedSpot) window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }, [selectedSpot]);
  const categories = ['ALL', ...Array.from(new Set(spots.map(spot => spot.category).filter(Boolean) as string[]))];
  const filteredSpots = spots.filter(spot => {
    const matchesCategory = selectedCategory === 'ALL' || spot.category === selectedCategory;
    const term = searchQuery.trim().toLowerCase();
    const matchesSearch = !term || spot.name.toLowerCase().includes(term) || spot.location?.toLowerCase().includes(term) || spot.description?.toLowerCase().includes(term);
    return matchesCategory && matchesSearch;
  }).sort((a,b) => sort === 'newest' ? publishedDate(b) - publishedDate(a) : a.name.localeCompare(b.name,'en'));
  const reset = () => { setSearchQuery(''); setSelectedCategory('ALL'); search.current?.focus(); };
  const nothingPublished = !loading && !error && spots.length === 0;
  const sampleData = spots.some(spot => Reflect.get(spot,'is_sample') === true || Reflect.get(spot,'is_placeholder') === true);
  // If a spot is selected, render the detail page directly inline (full-width layout without dark modal backdrop)
  if (selectedSpot) {
    const formattedDescription = selectedSpot.description || '';

    return (
      <div className={`${s.view} ${s.detailRoot} ${layout.flow}`}>
        {/* Top Navigation & Breadcrumb Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <button
            onClick={() => setSelectedSpot(null)}
            className="inline-flex items-center gap-2.5 px-5 py-2.5 rounded-xl bg-brand-primary text-white hover:bg-brand-primary/90 font-bold text-xs uppercase tracking-wider transition-all duration-200 cursor-pointer shadow-sm active:scale-95"
          >
            <ArrowLeft size={16} className="shrink-0" />
            <span>Back to Tourist Spots</span>
          </button>

          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <span className="text-slate-400">Tourism</span>
            <span className="text-slate-300">/</span>
            <span className="text-slate-400">Destinations</span>
            <span className="text-slate-300">/</span>
            <span className="font-bold text-slate-800 uppercase tracking-wide">{selectedSpot.name}</span>
          </div>
        </div>

        {/* Full-Width Featured Image Banner */}
        <div className="relative w-full h-72 sm:h-96 md:h-[420px] rounded-3xl overflow-hidden bg-slate-900 shadow-lg">
          <img
            src={selectedSpot.featured_image || undefined}
            alt={selectedSpot.name}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/30 to-transparent" />

          {selectedSpot.category && (
            <span className="absolute top-6 left-6 bg-brand-primary/95 backdrop-blur-md text-white text-xs font-black uppercase tracking-widest px-4 py-2 rounded-full shadow-md">
              {selectedSpot.category}
            </span>
          )}

          <div className="absolute bottom-6 left-6 right-6 text-white space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-white text-xs font-bold uppercase tracking-wider">
              <Sparkles size={14} className="text-amber-300" />
              <span>Municipal Landmark</span>
            </div>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-black font-display uppercase tracking-tight drop-shadow-md">
              {selectedSpot.name}
            </h1>
            {selectedSpot.location && (
              <div className="flex items-center gap-2 text-sm text-sky-300 font-semibold drop-shadow-sm">
                <MapPin size={16} />
                <span>{selectedSpot.location}</span>
              </div>
            )}
          </div>
        </div>

        {/* 2-Column Responsive Layout for Content & Details */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

          {/* Main Column (8 cols): Description & Photo Gallery */}
          <div className="lg:col-span-8 space-y-8">
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <h2 className="text-lg font-black font-display uppercase tracking-tight text-slate-900">
                  About Destination
                </h2>
                <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                  Official Overview
                </span>
              </div>
              <p className="text-slate-700 text-base sm:text-lg leading-relaxed font-normal capitalize-first">
                {formattedDescription.charAt(0).toUpperCase() + formattedDescription.slice(1)}
              </p>
            </div>

            {!!selectedSpot.highlights?.length && <section className="py-4"><h2 className="text-lg font-bold">Highlights</h2><ul className="list-disc pl-6 space-y-2">{selectedSpot.highlights.map((highlight,index)=><li key={index}>{highlight}</li>)}</ul></section>}
            {selectedSpot.gallery_images && selectedSpot.gallery_images.length > 0 && (
              <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs space-y-4">
                <h2 className="text-lg font-black font-display uppercase tracking-tight text-slate-900 border-b border-slate-100 pb-4">
                  Destination Gallery
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  {selectedSpot.gallery_images.map((imgUrl, i) => (
                    <div key={i} className="aspect-square rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 group">
                      <img
                        src={imgUrl}
                        alt={`Gallery photo ${i + 1}`}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Sidebar Column (4 cols): Information & Actions */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-5">
              <h3 className="text-sm font-black font-display uppercase tracking-wider text-slate-900 border-b border-slate-100 pb-3">
                Visitor Information
              </h3>

              <div className="space-y-4">
                <div className="flex items-start gap-3.5 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <div className="p-2.5 bg-brand-primary/10 text-brand-primary rounded-xl shrink-0">
                    <Clock size={20} />
                  </div>
                  <div>
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Operating Hours</div>
                    <div className="text-xs sm:text-sm font-bold text-slate-800 mt-0.5">
                      {selectedSpot.opening_hours || "Visiting hours not listed"}
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-3.5 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <div className="p-2.5 bg-brand-primary/10 text-brand-primary rounded-xl shrink-0">
                    <Phone size={20} />
                  </div>
                  <div>
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Contact Details</div>
                    <div className="text-xs sm:text-sm font-bold text-slate-800 mt-0.5">
                      {selectedSpot.contact_details ? (
                        <a href={`tel:${selectedSpot.contact_details}`} className="hover:text-brand-primary hover:underline">
                          {selectedSpot.contact_details}
                        </a>
                      ) : (
                        "Talibon Tourism Office"
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-3.5 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <div className="p-2.5 bg-brand-primary/10 text-brand-primary rounded-xl shrink-0">
                    <MapPin size={20} />
                  </div>
                  <div>
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Location</div>
                    <div className="text-xs sm:text-sm font-bold text-slate-800 mt-0.5">
                      {selectedSpot.location || "Talibon, Bohol, Philippines"}
                    </div>
                  </div>
                </div>
              </div>

              {/* Google Maps Button */}
              <div className="pt-2">
                {selectedSpot.google_maps_link ? (
                  <a
                    href={selectedSpot.google_maps_link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-3.5 px-5 bg-brand-primary hover:bg-brand-primary/90 text-white rounded-2xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md shadow-brand-primary/20"
                  >
                    <MapPin size={16} />
                    <span>Open in Google Maps</span>
                  </a>
                ) : (
                  <a
                    href={`https://maps.google.com/?q=${encodeURIComponent(`${selectedSpot.name} Talibon Bohol`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-3.5 px-5 bg-brand-primary hover:bg-brand-primary/90 text-white rounded-2xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md shadow-brand-primary/20"
                  >
                    <Compass size={16} />
                    <span>Find on Google Maps</span>
                  </a>
                )}
              </div>
            </div>

            <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs text-center space-y-3">
              <p className="text-xs text-slate-500 font-medium">
                Done exploring this destination?
              </p>
              <button
                onClick={() => setSelectedSpot(null)}
                className="w-full py-3 px-5 bg-slate-100 hover:bg-brand-primary hover:text-white text-slate-800 rounded-2xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer border border-slate-200"
              >
                <ArrowLeft size={16} />
                <span>Back to All Tourist Spots</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return <div className={s.view}>
    <div className={s.hero}><div className={`${s.container} ${s.heroGrid}`}>
      <div>
        <nav className={s.breadcrumb} aria-label="Breadcrumb"><Link to="/">Home</Link><span aria-hidden="true"> / </span><Link to="/#tourism">Tourism</Link><span aria-hidden="true"> / </span><span aria-current="page">Tourist Spots</span></nav>
        <h1>Tourist Spots</h1><span className={s.badge}>Bohol's Seafood Capital</span>
        <p className={s.intro}>Discover beaches, islands, and landmarks across Talibon. Browse places to visit and plan your next trip.</p>
        <div className={s.search}><Search size={20} aria-hidden="true" /><label htmlFor="tourist-spots-query" className={s.srOnly}>Search tourist spots</label><input id="tourist-spots-query" ref={search} type="search" placeholder="Search tourist spots" value={searchQuery} onChange={event => setSearchQuery(event.target.value)} /><kbd aria-hidden="true">/</kbd></div>
      </div>
      <div className={s.illustration} aria-hidden="true"><div className={s.paper}>
        <div className={s.paperHeader}><span>T</span>Municipality of Talibon</div><div className={s.paperBody}><span className={s.destination}>Destination</span><strong>Tourist Spots</strong><div className={s.paperImage}><MapPin size={32} fill="white" strokeWidth={1.5} /></div><i /><i /></div><div className={s.paperFooter}><span>Talibon, Bohol</span><span>Explore</span></div>
      </div></div>
    </div></div>
    {!nothingPublished && <div className={s.toolbar}><div className={`${s.container} ${s.toolbarInner}`}>
      <div className={s.filters} role="group" aria-label="Tourist spot categories">{categories.map(category => <button type="button" key={category} aria-pressed={selectedCategory === category} onClick={() => setSelectedCategory(category)}>{category === 'ALL' ? 'All spots' : category} <span>{category === 'ALL' ? spots.length : spots.filter(spot => spot.category === category).length}</span></button>)}</div>
      <label className={s.sort}><span className={s.srOnly}>Sort tourist spots</span><select aria-label="Sort tourist spots" value={sort} onChange={event => setSort(event.target.value)}><option value="az">A to Z</option><option value="newest">Newest first</option></select></label>
    </div></div>}
    <div className={nothingPublished ? s.emptyBand : s.resultsBand}><div className={s.container}>
      {loading ? <div role="status" aria-label="Loading tourist spots" className={s.grid}><span className={s.srOnly}>Loading tourist spots</span>{[0,1,2,3,4,5].map(index => <div key={index} className={s.skeleton} aria-hidden="true"><div /><div><span /><span /><span /></div></div>)}</div>
        : error ? <section className={s.emptyPanel} role="alert"><h2>Tourist spots are temporarily unavailable</h2><p>{error}</p><button className={s.outline} type="button" onClick={onRetry}>Try again</button></section>
        : nothingPublished ? <section className={s.emptyPanel} aria-labelledby="spots-empty-heading"><span className={s.iconTile}><Compass size={30} aria-hidden="true" /></span><h2 id="spots-empty-heading">No tourist spots published yet</h2><p>Beaches, islands, and landmarks will appear here once they are added. Check back soon.</p><Link className={s.outline} to="/#tourism">Back to Tourism</Link></section>
        : <><p className={s.resultMeta} aria-live="polite" aria-atomic="true">{sampleData && <span className={s.sample}>Sample data</span>}Showing {filteredSpots.length} of {spots.length} spots</p>
          {filteredSpots.length ? <div className={s.grid}>{filteredSpots.map(spot => <a key={spot.id} href="/tourism/spots" className={s.card} aria-label={spot.name} onClick={event => { if(event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return; event.preventDefault(); setSelectedSpot(spot); }}>
            <SpotImage spot={spot} /><div className={s.cardBody}><h2>{spot.name}</h2>{spot.location && <p className={s.location}>{spot.location}</p>}{spot.description && <p className={s.description}>{spot.description}</p>}<span className={s.detailsLink}>View details <ArrowRight size={17} aria-hidden="true" /></span></div>
          </a>)}</div> : <section className={s.emptyPanel} aria-labelledby="spots-no-matches"><span className={s.iconTile}><Search size={30} aria-hidden="true" /></span><h2 id="spots-no-matches">No spots match your search</h2><button className={s.outline} type="button" onClick={reset}>Clear filters</button></section>}
        </>}
    </div></div>
  </div>;
}
