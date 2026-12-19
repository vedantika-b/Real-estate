import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  BookOpen,
  Building2,
  Calculator,
  Check,
  FileCheck2,
  Handshake,
  Home,
  KeyRound,
  Landmark,
  MapPin,
  MoveUpRight,
  Paintbrush,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Truck,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import PropertySearch from '../components/PropertySearch.jsx';
import PropertyShowcase from '../components/PropertyShowcase.jsx';
import SectionHeading from '../components/SectionHeading.jsx';
import { cities, sampleProperties } from '../data/properties.js';
import { Button, Container, Loader } from '../components/ui/index.js';
import { getPublishedSiteContent, listActiveLocations, listDevelopers, listProjects, listProperties } from '../services/marketplace.js';
import { isSupabaseConfigured } from '../lib/supabase.js';
import { getSampleProjectImage } from '../data/projects.js';

const projectPreviews = [
  { name: 'Aster Grove', developer: 'Aster Living', location: 'Whitefield, Bengaluru', details: '2 & 3 BHK · from ₹1.08 Cr', image: 'photo-1600607687939-ce8a6c25118c' },
  { name: 'The Olive Courtyard', developer: 'Olive Habitat', location: 'Kokapet, Hyderabad', details: '3 & 4 BHK · from ₹2.10 Cr', image: 'photo-1600607687920-4e2a09cf159d' },
  { name: 'Serein at the Park', developer: 'Northstar Homes', location: 'Baner, Pune', details: '2 & 3 BHK · from ₹94 Lac', image: 'photo-1600210492486-724fe5c67fb0' },
];

const developerPreviews = [
  { name: 'Aster Living', initials: 'AL', focus: 'Thoughtful urban homes' },
  { name: 'Olive Habitat', initials: 'OH', focus: 'Neighbourhood-first design' },
  { name: 'Northstar Homes', initials: 'NH', focus: 'Spaces for modern living' },
  { name: 'Riverstone Group', initials: 'RG', focus: 'Homes close to nature' },
];

const localities = [
  { name: 'Whitefield', city: 'Bengaluru', price: '₹8,400 / sq.ft.', change: '+8.2%' },
  { name: 'Baner', city: 'Pune', price: '₹9,150 / sq.ft.', change: '+6.7%' },
  { name: 'Powai', city: 'Mumbai', price: '₹24,300 / sq.ft.', change: '+5.4%' },
  { name: 'Kokapet', city: 'Hyderabad', price: '₹7,900 / sq.ft.', change: '+9.1%' },
];

const insightPreviews = [
  { icon: BookOpen, category: 'BUYING GUIDE', title: 'A first-home checklist', description: 'A sample guide to the questions buyers can ask before choosing a home.' },
  { icon: TrendingUp, category: 'MARKET EXPLAINER', title: 'Understanding price trends', description: 'A sample explainer on comparing asking prices across neighbourhoods.' },
  { icon: FileCheck2, category: 'PROPERTY BASICS', title: 'Documents to review', description: 'A sample overview of common property documents to discuss with an expert.' },
];

const servicePreviews = [
  { icon: KeyRound, title: 'Home loan guidance', description: 'Understand common financing steps.', href: '/services#loans', available: true },
  { icon: Calculator, title: 'EMI calculator', description: 'Estimate a monthly payment.', href: '/services#calculator', available: true },
  { icon: FileCheck2, title: 'Legal & documentation', description: 'Prepare for paperwork and due diligence.', href: '/services#guides', available: false },
  { icon: Truck, title: 'Packers & movers', description: 'Plan a smoother move into your home.', href: '/services#guides', available: false },
  { icon: Paintbrush, title: 'Interiors & design', description: 'Make a new space feel like yours.', href: '/services#guides', available: false },
  { icon: Handshake, title: 'Rental agreement help', description: 'Learn about the rental process.', href: '/services#guides', available: false },
];

function HomeLoanCalculator() {
  const [amount, setAmount] = useState(7500000);
  const [years, setYears] = useState(20);
  const monthlyRate = 8.5 / 12 / 100;
  const months = years * 12;
  const emi = amount * monthlyRate * (1 + monthlyRate) ** months / ((1 + monthlyRate) ** months - 1);

  return (
    <div className="rounded-3xl bg-secondary p-6 sm:p-8">
      <div className="mb-6 flex items-start justify-between">
        <div><p className="eyebrow">PLAN WITH CONFIDENCE</p><h3 className="mt-2 font-display text-xl font-extrabold">Home loan EMI calculator</h3></div>
        <span className="rounded-2xl bg-white p-3 text-navy"><Calculator size={22} /></span>
      </div>
      <label className="mb-2 flex justify-between text-xs font-semibold text-muted">
        <span>Loan amount</span><strong className="text-navy">₹{(amount / 100000).toFixed(0)} Lac</strong>
      </label>
      <input type="range" min="1000000" max="30000000" step="500000" value={amount} onChange={event => setAmount(Number(event.target.value))} className="mb-5 w-full accent-gold" aria-label="Loan amount" />
      <label className="mb-2 flex justify-between text-xs font-semibold text-muted">
        <span>Tenure</span><strong className="text-navy">{years} years</strong>
      </label>
      <input type="range" min="5" max="30" value={years} onChange={event => setYears(Number(event.target.value))} className="w-full accent-gold" aria-label="Loan tenure" />
      <div className="mt-6 flex flex-wrap items-end justify-between gap-4 border-t border-line pt-5">
        <div><p className="text-xs text-muted">Estimated monthly EMI</p><p className="mt-1 font-display text-2xl font-extrabold text-navy">₹{Math.round(emi).toLocaleString('en-IN')}</p><p className="mt-1 text-[10px] text-muted">Estimate at an indicative 8.5% p.a.</p></div>
        <Link to="/services#loans" className="inline-flex items-center gap-1 text-xs font-bold text-navy">Explore loans <ArrowRight size={14} /></Link>
      </div>
    </div>
  );
}

export default function HomePage() {
  const [homeProperties, setHomeProperties] = useState(() => isSupabaseConfigured ? [] : sampleProperties);
  const [homeProjects, setHomeProjects] = useState([]);
  const [homeDevelopers, setHomeDevelopers] = useState([]);
  const [homeLocations, setHomeLocations] = useState([]);
  const [propertiesLoading, setPropertiesLoading] = useState(isSupabaseConfigured);
  const [propertiesError, setPropertiesError] = useState('');
  const [catalogLoading, setCatalogLoading] = useState(isSupabaseConfigured);
  const [catalogError, setCatalogError] = useState('');
  const [heroContent, setHeroContent] = useState(null);

  useEffect(() => {
    let active = true;
    if (!isSupabaseConfigured) return undefined;
    listProperties({ page: 1, pageSize: 9, sort: 'newest' })
      .then(({ data }) => { if (active) setHomeProperties(data); })
      .catch(error => { if (active) setPropertiesError(error.message || 'Live homes are temporarily unavailable.'); })
      .finally(() => { if (active) setPropertiesLoading(false); });
    Promise.allSettled([listProjects(), listDevelopers(), getPublishedSiteContent('homepage_hero'), listActiveLocations(12)]).then(([projectsResult, developersResult, contentResult, locationsResult]) => {
      if (!active) return;
      if (projectsResult.status === 'fulfilled') setHomeProjects(projectsResult.value.slice(0, 3));
      else setCatalogError(projectsResult.reason.message || 'Live project data is temporarily unavailable.');
      if (developersResult.status === 'fulfilled') setHomeDevelopers(developersResult.value.slice(0, 4));
      else setCatalogError(developersResult.reason.message || 'Live developer data is temporarily unavailable.');
      if (contentResult.status === 'fulfilled') setHeroContent(contentResult.value);
      else setCatalogError(contentResult.reason.message || 'Homepage content is temporarily unavailable.');
      if (locationsResult.status === 'fulfilled') setHomeLocations(locationsResult.value);
      else setCatalogError(locationsResult.reason.message || 'Location data is temporarily unavailable.');
    }).finally(() => { if (active) setCatalogLoading(false); });
    return () => { active = false; };
  }, []);

  const featuredProperties = homeProperties.slice(0, 3);
  const recommendedProperties = homeProperties.slice(3, 6);
  const recentProperties = homeProperties.slice(6, 9);
  const isPreview = !isSupabaseConfigured;
  const projectCards = isPreview
    ? projectPreviews
    : homeProjects.map(project => ({
      name: project.name,
      developer: project.builder,
      location: project.location,
      details: [project.price, project.configuration].filter(Boolean).join(' · '),
      image: project.image,
      href: `/projects/${project.slug || project._id}`,
    }));
  const developerCards = isPreview
    ? developerPreviews
    : homeDevelopers.map(developer => ({
      name: developer.name,
      initials: developer.name.split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase(),
      focus: developer.about || developer.city || 'Explore developer projects',
      href: `/developers/${developer.slug || developer.id}`,
    }));
  const localityCards = isPreview ? localities : homeLocations;
  const heroTitle = typeof heroContent?.title === 'string' && heroContent.title.trim() ? heroContent.title : null;
  const heroDescription = typeof heroContent?.description === 'string' && heroContent.description.trim()
    ? heroContent.description
    : 'Explore homes, rentals, commercial spaces and new communities across India.';

  return (
    <>
      <section className="hero-wrap">
        <div className="hero-noise" />
        <Container className="relative grid items-center gap-9 pb-14 pt-12 lg:grid-cols-[1.03fr_.97fr] lg:pb-24 lg:pt-16">
          <div className="relative z-10">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-gold/15 bg-white/70 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[.13em] text-navy"><Sparkles size={13} /> A little closer to home</div>
            <h1 className="max-w-[620px] font-display text-[43px] font-extrabold leading-[1.07] tracking-[-2.8px] text-navy sm:text-6xl lg:text-[67px]">
              {heroTitle || <>Find a place<br />to <span className="relative inline-block text-navy">call yours<svg className="absolute -bottom-2 left-0 w-full" viewBox="0 0 240 12" fill="none" aria-hidden="true"><path d="M3 8C61 2 170 1 237 7" stroke="var(--color-gold)" strokeWidth="4" strokeLinecap="round" /></svg></span></>}
            </h1>
            <p className="mt-6 max-w-md text-sm leading-6 text-muted sm:text-base">{heroDescription}</p>
            <div className="mt-8 max-w-[740px]"><PropertySearch /></div>
            <p className="mt-4 flex items-center gap-2 text-[11px] text-muted"><ShieldCheck size={14} className="text-navy" /> A thoughtful way to find your next place.</p>
          </div>
          <div className="relative mx-auto w-full max-w-[560px] lg:ml-auto">
            <div className="absolute -left-7 top-8 z-10 hidden items-center gap-2 rounded-xl bg-white px-4 py-3 shadow-soft sm:flex">
              <span className="rounded-lg bg-gold/10 p-2 text-navy"><BadgeCheck size={18} /></span>
              <span><b className="block text-xs text-navy">Sample home preview</b><small className="text-[10px] text-muted">Illustrative property content</small></span>
            </div>
            <div className="hero-image-frame relative overflow-hidden rounded-[32px]">
              <img src="https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1400&q=90" alt="Warm, sunlit living room in a contemporary home" className="h-[340px] w-full object-cover sm:h-[440px]" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
              <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between text-white sm:bottom-7 sm:left-7 sm:right-7">
                <div><p className="text-[10px] font-semibold uppercase tracking-[.16em] text-white/80">A home in the making</p><p className="mt-1 font-display text-xl font-bold">Find your kind of quiet.</p></div>
                <span className="rounded-full bg-white/20 p-3 backdrop-blur"><MoveUpRight size={19} /></span>
              </div>
            </div>
            <div className="absolute -bottom-5 right-5 rounded-2xl border border-white bg-white px-4 py-3 shadow-soft sm:-right-4 sm:px-5 sm:py-4">
              <p className="font-display text-xl font-extrabold text-navy">{isPreview ? sampleProperties.length : homeProperties.length}</p><p className="text-[10px] text-muted">{isPreview ? 'sample homes in preview' : 'live homes available'}</p>
            </div>
            <div className="absolute -bottom-8 left-4 -z-10 h-24 w-24 rounded-full bg-gold/30 sm:-left-6" />
          </div>
        </Container>
      </section>

      <section className="py-14 sm:py-16 lg:py-20">
        <Container>
          <SectionHeading eyebrow="Made for your next move" title="Popular cities" action={<Link to="/search" className="inline-flex items-center gap-1 text-xs font-bold text-navy">Explore all cities <ArrowRight size={14} /></Link>} />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {cities.map(city => (
              <Link key={city.name} to={`/search?city=${encodeURIComponent(city.name)}`} className="city-card group relative h-40 overflow-hidden rounded-2xl sm:h-48">
                <img src={`https://images.unsplash.com/${city.image}?auto=format&fit=crop&w=600&q=80`} alt={`${city.name} cityscape`} loading="lazy" className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-110" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
                <div className="absolute bottom-3 left-3 text-white sm:bottom-4 sm:left-4"><p className="font-display text-base font-bold">{city.name}</p><p className="mt-0.5 text-[10px] text-white/85">Explore homes</p></div>
                <span className="absolute right-3 top-3 rounded-full bg-white/20 p-1.5 text-white opacity-0 backdrop-blur transition group-hover:opacity-100"><ArrowUpRight size={14} /></span>
              </Link>
            ))}
          </div>
        </Container>
      </section>

      <PropertyShowcase
        id="featured-homes"
        eyebrow="A few good places"
        title="Featured properties"
        description="A selection of available homes, reviewed and published on EstateHub."
        properties={featuredProperties}
        preview={isPreview}
        loading={propertiesLoading}
        error={propertiesError}
        actionLabel="Explore homes"
        surface
      />
      <PropertyShowcase
        id="recommended-homes"
        eyebrow="Worth a closer look"
        title="Recommended properties"
        description="Explore more available homes across different neighbourhoods and home styles."
        properties={recommendedProperties}
        preview={isPreview}
        loading={propertiesLoading}
        error={propertiesError}
        actionLabel="See more homes"
      />
      <PropertyShowcase
        id="recent-homes"
        eyebrow="New to this preview"
        title="Recently added properties"
        description="The latest approved homes added to the marketplace."
        properties={recentProperties}
        preview={isPreview}
        loading={propertiesLoading}
        error={propertiesError}
        actionLabel="Browse listings"
        surface
      />

      <section className="py-14 sm:py-16 lg:py-20">
        <Container>
          <SectionHeading eyebrow="A new kind of neighbourhood" title="New residential projects" action={<Link to="/projects" className="inline-flex items-center gap-1 text-xs font-bold text-navy">Explore projects <ArrowRight size={14} /></Link>}>
            {isPreview ? 'Illustrative project concepts for development preview—not live offers or developer partnerships.' : 'Explore published communities from developers across India.'}
          </SectionHeading>
          {catalogError && <p role="alert" className="mb-4 text-xs text-danger">{catalogError}</p>}
          {catalogLoading ? <div className="py-8 text-center"><Loader label="Loading projects…" /></div> : projectCards.length ? <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {projectCards.map(project => (
              <article key={project.name} className="overflow-hidden rounded-2xl border border-line bg-white shadow-card transition hover:-translate-y-1 hover:shadow-card-hover">
                <div className="relative h-52">
                  {project.image && <img src={isPreview ? `https://images.unsplash.com/${project.image}?auto=format&fit=crop&w=900&q=85` : getSampleProjectImage(project.image, 900)} alt={`${project.name} project`} loading="lazy" className="h-full w-full object-cover" />}
                  {isPreview && <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1.5 text-[9px] font-extrabold uppercase tracking-wider text-navy">Sample project</span>}
                </div>
                <div className="p-5">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-navy">{project.developer}</p>
                  <h3 className="mt-2 font-display text-lg font-extrabold">{project.name}</h3>
                  <p className="mt-2 flex items-center gap-1 text-xs text-muted"><MapPin size={13} />{project.location}</p>
                  <div className="my-4 border-t border-line" />
                  <p className="text-sm font-bold text-navy">{project.details}</p>
                  <Link to={project.href || '/projects'} className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-navy">Project details <ArrowUpRight size={14} /></Link>
                </div>
              </article>
            ))}
          </div> : <p className="rounded-2xl border border-dashed border-line bg-white p-8 text-center text-sm text-muted">No published projects are available yet.</p>}
        </Container>
      </section>

      <section className="bg-surface py-14 sm:py-16 lg:py-20">
        <Container>
          <SectionHeading eyebrow="Meet the builders" title="Top developers">
            {isPreview ? 'Sample developer profiles for layout preview only; these are not verified EstateHub partners.' : 'Explore published developer profiles and their current projects.'}
          </SectionHeading>
          {catalogLoading ? <div className="py-8 text-center"><Loader label="Loading developers…" /></div> : developerCards.length ? <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {developerCards.map(developer => (
              <Link to={developer.href || '/developers'} key={developer.name} className="flex items-center gap-4 rounded-2xl border border-line bg-white p-5 transition hover:-translate-y-0.5 hover:shadow-soft">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-navy text-sm font-extrabold text-white">{developer.initials}</span>
                <div><p className="font-display text-sm font-extrabold text-navy">{developer.name}</p><p className="mt-1 text-[11px] text-muted">{developer.focus}</p>{isPreview && <p className="mt-2 text-[9px] font-bold uppercase tracking-wider text-muted">Sample profile</p>}</div>
              </Link>
            ))}
          </div> : <p className="rounded-2xl border border-dashed border-line bg-white p-8 text-center text-sm text-muted">No published developer profiles are available yet.</p>}
        </Container>
      </section>

      <section className="py-14 sm:py-16 lg:py-20">
        <Container>
          <SectionHeading eyebrow="A little local know-how" title="Popular localities">
            {isPreview ? 'Example locality cards with illustrative asking prices and trend figures—not live market data.' : 'Explore neighbourhoods recorded in the active EstateHub locations directory.'}
          </SectionHeading>
          {catalogLoading ? <div className="py-8 text-center"><Loader label="Loading locations…" /></div> : localityCards.length ? <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {localityCards.slice(0, 4).map(locality => {
              const name = locality.name || locality.locality;
              return <Link key={`${name}-${locality.city}`} to={`/search?city=${encodeURIComponent(name)}`} className="rounded-2xl border border-line bg-white p-5 transition hover:-translate-y-0.5 hover:shadow-soft">
                <div className="flex items-start justify-between gap-3"><div><h3 className="font-display text-base font-extrabold">{name}</h3><p className="mt-1 text-xs text-muted">{locality.city}</p></div><MapPin size={17} className="text-navy" /></div>
                {isPreview && <><div className="my-4 border-t border-line" /><p className="text-[10px] text-muted">Illustrative asking price</p><div className="mt-1 flex items-center justify-between gap-2"><strong className="text-sm text-navy">{locality.price}</strong><span className="rounded-full bg-gold/10 px-2 py-1 text-[10px] font-bold text-navy">{locality.change}</span></div></>}
              </Link>;
            })}
          </div> : <p className="rounded-2xl border border-dashed border-line bg-white p-8 text-center text-sm text-muted">No active locality records are available yet.</p>}
        </Container>
      </section>

      <section className="bg-surface py-14 sm:py-16 lg:py-20">
        <Container>
          <SectionHeading eyebrow="Learn as you go" title="Real estate insights & price trends">
            {isPreview ? 'Sample insight cards and indicative numbers are included for development preview; no live market feed is connected.' : 'Market insight articles and current locality price feeds are not connected yet. No illustrative prices are shown in the live marketplace.'}
          </SectionHeading>
          {isPreview ? <div className="grid gap-8 lg:grid-cols-[.9fr_1.1fr]">
            <div className="rounded-3xl bg-navy p-6 text-white sm:p-8">
              <div className="flex items-center justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[.16em] text-white/70">Illustrative market snapshot</p><h3 className="mt-2 font-display text-xl font-extrabold text-white">Locality price trends</h3></div><TrendingUp className="text-gold" size={23} /></div>
              <div className="mt-6 space-y-4">
                {localities.slice(0, 3).map(locality => <div key={locality.name} className="flex items-center justify-between gap-3 border-b border-white/15 pb-3 last:border-0"><div><p className="text-sm font-bold text-white">{locality.name}</p><p className="mt-1 text-[10px] text-white/70">{locality.city} · sample price {locality.price}</p></div><span className="rounded-full bg-gold px-2.5 py-1 text-[10px] font-bold text-navy">{locality.change}</span></div>)}
              </div>
              <p className="mt-3 text-[10px] leading-5 text-white/70">Figures are illustrative placeholders, not investment advice or current transaction data.</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {insightPreviews.map(({ icon: Icon, category, title, description }) => (
                <article key={title} className="rounded-2xl border border-line bg-white p-5 transition hover:-translate-y-0.5 hover:shadow-soft">
                  <div className="flex items-center justify-between gap-2"><span className="inline-flex rounded-xl bg-gold/10 p-2.5 text-navy"><Icon size={18} /></span><span className="text-[9px] font-bold uppercase tracking-wider text-muted">Sample article</span></div>
                  <p className="mt-4 text-[9px] font-extrabold uppercase tracking-wider text-navy">{category}</p>
                  <h3 className="mt-1 font-display text-base font-extrabold">{title}</h3>
                  <p className="mt-2 text-xs leading-5 text-muted">{description}</p>
                  <Link to="/services#guides" className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-navy">Guides coming soon <ArrowRight size={13} /></Link>
                </article>
              ))}
            </div>
          </div>
          : <div className="rounded-2xl border border-dashed border-line bg-white p-8 text-sm text-muted">Live market research will appear here when an authorized data source is connected.</div>}
        </Container>
      </section>

      <section className="py-14 sm:py-16 lg:py-20">
        <Container className="grid gap-10 lg:grid-cols-[.9fr_1.1fr] lg:items-center">
          <div>
            <SectionHeading eyebrow="A smarter first step" title="Home loans & EMI planning">
              Estimate a monthly repayment and explore the basics before speaking with a lender.
            </SectionHeading>
            <div className="grid gap-3 sm:grid-cols-3">
              {[[Landmark, 'Home loans', '/services#loans'], [Calculator, 'EMI planning', '/services#calculator'], [BookOpen, 'Buying guides', '/services#guides']].map(([Icon, title, href]) => (
                <Link to={href} key={title} className="rounded-2xl border border-line bg-white p-4 transition hover:-translate-y-1 hover:shadow-soft">
                  <span className="inline-flex rounded-xl bg-gold/10 p-2.5 text-navy"><Icon size={18} /></span><h3 className="mt-4 text-sm font-bold">{title}</h3><ArrowUpRight size={15} className="mt-3 text-navy" />
                </Link>
              ))}
            </div>
          </div>
          <HomeLoanCalculator />
        </Container>
      </section>

      <section className="bg-surface py-14 sm:py-16 lg:py-20">
        <Container>
          <SectionHeading eyebrow="Support for every step" title="Property services" action={<Link to="/services" className="inline-flex items-center gap-1 text-xs font-bold text-navy">Explore services <ArrowRight size={14} /></Link>}>
            From financing to moving in, discover services designed to support the home journey.
          </SectionHeading>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {servicePreviews.map(({ icon: Icon, title, description, href, available }) => (
              <Link to={href} key={title} className="group rounded-2xl border border-line bg-white p-5 transition hover:-translate-y-0.5 hover:shadow-soft">
                <div className="flex items-start justify-between gap-4"><span className="inline-flex rounded-xl bg-gold/10 p-3 text-navy"><Icon size={19} /></span><span className={`rounded-full px-2.5 py-1 text-[9px] font-bold ${available ? 'bg-success-soft text-success' : 'bg-secondary text-muted'}`}>{available ? 'Explore' : 'Coming soon'}</span></div>
                <h3 className="mt-4 font-display text-base font-extrabold">{title}</h3><p className="mt-1 text-xs leading-5 text-muted">{description}</p>
              </Link>
            ))}
          </div>
        </Container>
      </section>

      <section className="pb-16 pt-14 sm:pb-20 sm:pt-16">
        <Container>
          <div className="overflow-hidden rounded-[28px] bg-navy text-white">
            <div className="grid items-center gap-8 px-7 py-9 sm:px-10 lg:grid-cols-[1fr_auto] lg:px-14 lg:py-12">
              <div>
                <p className="inline-flex rounded-full bg-white/10 px-3 py-1.5 text-[9px] font-bold uppercase tracking-[.15em] text-white/85">Mobile app concept · Coming soon</p>
                <h2 className="mt-4 max-w-lg font-display text-2xl font-extrabold tracking-[-.8px] text-white sm:text-3xl">EstateHub, wherever life takes you.</h2>
                <p className="mt-3 max-w-md text-sm leading-6 text-white/75">A preview of the mobile experience: keep your shortlist close and pick up your home search when you are ready. The app is not available yet.</p>
                <Button as={Link} to="/login" variant="primary" className="mt-5">Create your account <ArrowRight size={14} /></Button>
              </div>
              <div className="relative mx-auto hidden h-48 w-56 items-center justify-center sm:flex" aria-hidden="true">
                <div className="absolute h-44 w-24 rotate-[-10deg] rounded-[22px] border-4 border-white/60 bg-white/10 p-2">
                  <div className="h-full rounded-[14px] bg-surface p-2">
                    <span className="mx-auto block h-1 w-8 rounded-full bg-navy/25" />
                    <div className="mt-3 h-16 rounded-lg bg-gold/30" />
                    <div className="mt-2 h-2 w-3/4 rounded bg-navy/20" />
                    <div className="mt-1.5 h-2 w-1/2 rounded bg-navy/10" />
                    <div className="mt-3 flex gap-1"><span className="h-5 flex-1 rounded bg-gold/40" /><span className="h-5 flex-1 rounded bg-secondary" /></div>
                  </div>
                </div>
                <div className="absolute right-3 top-3 rounded-xl bg-white p-3 text-navy shadow-soft"><Home size={21} /></div>
                <div className="absolute bottom-3 right-5 rounded-xl bg-gold p-3 text-navy shadow-soft"><Check size={20} /></div>
              </div>
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}
