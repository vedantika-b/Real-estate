import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowLeftRight, Bath, BedDouble, Building2, CalendarDays, Check, Heart, MapPin, Maximize2, Share2, ShieldCheck } from 'lucide-react';
import PropertyCard from '../components/PropertyCard.jsx';
import SectionHeading from '../components/SectionHeading.jsx';
import { Button, Input, Loader, Modal } from '../components/ui/index.js';
import { formatPrice, properties } from '../data/properties.js';
import { getComparedPropertyIds, toggleComparedProperty } from '../lib/propertyCompare.js';
import { useAuth } from '../context/AuthContext.jsx';
import { createPropertyEnquiry, getProperty, listProperties, recordRecentlyViewed, reportProperty } from '../services/marketplace.js';
import { isSupabaseConfigured } from '../lib/supabase.js';

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const sampleGalleryImages = [
  'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1400&q=85',
  'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=85',
  'https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=1200&q=85',
  'https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1200&q=85',
];

function getImages(property) {
  if (!property) return [];
  const imageUrls = (property.images || []).map(image => typeof image === 'string' ? image : image?.url).filter(Boolean);
  if (property.image) imageUrls.unshift(property.image);
  if (!uuidPattern.test(property._id)) {
    const additionalSamples = sampleGalleryImages.filter(url => !imageUrls.some(image => image.split('?')[0] === url.split('?')[0]));
    imageUrls.push(...additionalSamples.slice(0, Math.max(0, 4 - imageUrls.length)));
  }
  return imageUrls.filter((url, index, list) => list.findIndex(item => item.split('?')[0] === url.split('?')[0]) === index);
}

function getAddress(property) {
  if (property.address) return property.address;
  const locality = property.locality || '';
  const city = property.city || '';
  return city && locality.toLowerCase().includes(city.toLowerCase()) ? locality : [locality, city].filter(Boolean).join(', ');
}

export default function PropertyPage() {
  const { id } = useParams();
  const { favoriteIds, toggleFavorite, user } = useAuth();
  const navigate = useNavigate();
  const [property, setProperty] = useState(null);
  const [loading, setLoading] = useState(true);
  const [similarProperties, setSimilarProperties] = useState([]);
  const [similarNotice, setSimilarNotice] = useState('');
  const [notice, setNotice] = useState('');
  const [compared, setCompared] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [galleryIndex, setGalleryIndex] = useState(0);
  const [siteVisitOpen, setSiteVisitOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [downPayment, setDownPayment] = useState('20');
  const [interestRate, setInterestRate] = useState('8.5');
  const [loanYears, setLoanYears] = useState('20');

  useEffect(() => {
    let active = true;
    setLoading(true);
    const sample = isSupabaseConfigured ? null : properties.find(item => item._id === id) || null;
    setProperty(sample);
    setNotice('');
    setCompared(getComparedPropertyIds().includes(id));

    if (!uuidPattern.test(id)) {
      if (isSupabaseConfigured) setNotice('This property listing is not available in the live marketplace.');
      setLoading(false);
      return () => { active = false; };
    }
    getProperty(id).then(result => {
      if (active) setProperty(result);
    }).catch(error => {
      if (active) setNotice(error.message || 'This live listing is temporarily unavailable.');
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);

  useEffect(() => {
    if (!uuidPattern.test(id)) return undefined;
    let active = true;
    recordRecentlyViewed(id).catch(error => {
      if (active && error.message !== 'Sign in to access your EstateHub account data.') setNotice(error.message);
    });
    return () => { active = false; };
  }, [id, user?.id]);

  useEffect(() => {
    function syncCompared() {
      setCompared(getComparedPropertyIds().includes(id));
    }
    window.addEventListener('estatehub:compare-updated', syncCompared);
    return () => window.removeEventListener('estatehub:compare-updated', syncCompared);
  }, [id]);

  useEffect(() => {
    let active = true;
    if (!property) return undefined;
    if (!uuidPattern.test(property._id)) {
      setSimilarProperties(properties.filter(item => item._id !== property._id && item.purpose === property.purpose).slice(0, 3));
      setSimilarNotice('');
      return () => { active = false; };
    }
    listProperties({ purpose: property.purpose, category: property.category, city: property.city, limit: 12 }).then(result => {
      if (!active) return;
      setSimilarProperties((result.data || []).filter(item => item._id !== property._id).slice(0, 3));
      setSimilarNotice('');
    }).catch(error => {
      if (active) {
        setSimilarProperties([]);
        setSimilarNotice(error.message || 'Similar live listings are temporarily unavailable.');
      }
    });
    return () => { active = false; };
  }, [property]);

  const images = useMemo(() => getImages(property), [property]);
  const isLiveListing = Boolean(property && uuidPattern.test(property._id));
  const price = Number(property?.price) || 0;
  const area = Number(property?.area) || 0;
  const pricePerSqft = area ? Math.round(price / area) : null;
  const pricePerSqftLabel = pricePerSqft
    ? `₹${pricePerSqft.toLocaleString('en-IN')}${property?.purpose === 'Rent' ? ' / sq. ft. / month' : ' per sq. ft.'}`
    : 'Price per sq. ft. unavailable';
  const downPaymentPercent = Math.min(100, Math.max(0, Number(downPayment) || 0));
  const annualInterestRate = Math.max(0, Number(interestRate) || 0);
  const loanTermYears = Math.min(40, Math.max(1, Number(loanYears) || 20));
  const principal = price * (1 - downPaymentPercent / 100);
  const monthlyRate = annualInterestRate / 1200;
  const installments = loanTermYears * 12;
  const emi = installments
    ? monthlyRate ? principal * monthlyRate * ((1 + monthlyRate) ** installments) / (((1 + monthlyRate) ** installments) - 1) : principal / installments
    : 0;

  async function submitEnquiry(event) {
    event.preventDefault();
    if (!isLiveListing || property.status !== 'Approved') {
      setNotice('This is a sample listing preview. Enquiries are available on live, approved listings.');
      return;
    }
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    try {
      await createPropertyEnquiry({ propertyId: id, name: form.get('name'), phone: form.get('phone'), message: form.get('message'), enquiryType: 'property' });
      setNotice('Your enquiry has been sent. The listing contact will be in touch.');
      formElement.reset();
    } catch (error) {
      setNotice(error.message);
    }
  }

  async function submitSiteVisit(event) {
    event.preventDefault();
    if (!isLiveListing || property.status !== 'Approved') {
      setNotice('Site visit requests are available on live, approved listings only.');
      return;
    }
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    try {
      await createPropertyEnquiry({
        propertyId: id,
        name: form.get('name'),
        phone: form.get('phone'),
        enquiryType: 'site_visit',
        preferredVisitAt: form.get('date') ? new Date(form.get('date')).toISOString() : null,
        message: `Site visit request for ${form.get('date')}. ${form.get('message') || ''}`.trim(),
      });
      setNotice('Your site visit request has been sent to the listing contact.');
      setSiteVisitOpen(false);
      formElement.reset();
    } catch (error) {
      setNotice(error.message);
    }
  }

  const saved = favoriteIds.includes(id);

  async function handleToggleFavorite() {
    try {
      const result = await toggleFavorite(id);
      setNotice(result.localOnly ? 'Saved on this device only. Sign in to sync live homes to your account.' : '');
    } catch {
      setNotice('Could not save this home to your account.');
    }
  }

  async function submitReport(event) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    try {
      await reportProperty({ propertyId: id, reason: form.get('reason') });
      setReportOpen(false);
      setNotice('Thank you. Your report has been sent to the EstateHub review team.');
      formElement.reset();
    } catch (error) {
      setNotice(error.message);
    }
  }

  function toggleCompare() {
    try {
      const next = toggleComparedProperty(id);
      setCompared(next.includes(id));
      setNotice('');
    } catch (error) {
      setNotice(error.message);
    }
  }

  async function shareProperty() {
    try {
      if (navigator.share) await navigator.share({ title: property.title, url: window.location.href });
      else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(window.location.href);
        setNotice('Link copied to clipboard.');
      } else throw new Error('Sharing is not available in this browser.');
    } catch (error) {
      if (error.name !== 'AbortError') setNotice(error.message || 'Unable to share this listing.');
    }
  }

  if (loading && !property) return <div className="flex justify-center py-24"><Loader label="Loading property details…" /></div>;

  if (!property) return (
    <div className="mx-auto max-w-3xl px-5 py-24 text-center">
      <h1 className="font-display text-2xl font-extrabold">We couldn't find that home</h1>
      {notice && <p role="status" className="mt-3 text-sm text-muted">{notice}</p>}
      <Link to="/buy" className="mt-4 inline-block text-sm font-bold text-navy">Back to homes</Link>
    </div>
  );

  const contactAvailable = isLiveListing && property.status === 'Approved' && property.is_published;
  const address = getAddress(property);
  const floorPlans = property.floor_plans || property.floorPlans || [];
  const nearbyFacilities = property.nearby_facilities || property.nearbyFacilities || [];
  const specificationRows = [
    ['Property type', property.type || property.property_type],
    ['Furnishing', property.furnishing],
    ['Possession', property.possession],
    ['Floor', property.floor ? `${property.floor}${property.total_floors ? ` of ${property.total_floors}` : ''}` : null],
    ['Facing', property.facing],
  ].filter(([, value]) => value);

  return (
    <div className="mx-auto max-w-[1160px] px-5 pb-14 pt-8">
      <Link to={property.purpose === 'Rent' ? '/rent' : '/buy'} className="mb-5 inline-flex items-center gap-2 text-xs font-bold text-muted hover:text-navy"><ArrowLeft size={15} />Back to homes</Link>

      <div className="grid gap-2 overflow-hidden rounded-2xl sm:h-[440px] sm:grid-cols-[1.4fr_.8fr] sm:grid-rows-2">
        {images.length ? <>
          <button type="button" onClick={() => { setGalleryIndex(0); setGalleryOpen(true); }} className="group relative h-[280px] overflow-hidden text-left sm:row-span-2 sm:h-full">
            <img src={images[0]} alt={`${property.title} main view`} className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.02]" />
            <span className="absolute bottom-3 right-3 rounded-lg bg-navy/80 px-3 py-2 text-xs font-bold text-white">View all {images.length} photos</span>
          </button>
          {images[1]
            ? <button type="button" onClick={() => { setGalleryIndex(1); setGalleryOpen(true); }} className="hidden overflow-hidden sm:block"><img src={images[1]} alt={`${property.title} additional view`} className="h-full w-full object-cover transition duration-500 hover:scale-[1.02]" /></button>
            : <div className="hidden items-center justify-center bg-soft-gray text-center text-sm text-muted sm:flex">No additional listing photos</div>}
          {images[2]
            ? <button type="button" onClick={() => { setGalleryIndex(2); setGalleryOpen(true); }} className="relative hidden overflow-hidden sm:block"><img src={images[2]} alt={`${property.title} interior`} className="h-full w-full object-cover transition duration-500 hover:scale-[1.02]" /><span className="absolute bottom-3 right-3 rounded-lg bg-navy/80 px-3 py-2 text-xs font-bold text-white">Open gallery</span></button>
            : <div className="hidden items-center justify-center bg-soft-gray text-center text-sm text-muted sm:flex">Photo gallery preview</div>}
        </> : <div className="flex h-[280px] items-center justify-center bg-soft-gray text-sm text-muted sm:col-span-2 sm:h-full">No photos have been added to this listing yet.</div>}
      </div>

      <div className="grid gap-9 pt-8 lg:grid-cols-[1fr_350px]">
        <section>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <span className="rounded-full bg-gold/15 px-3 py-1 text-[9px] font-extrabold tracking-widest text-navy">{property.tag || (isLiveListing ? 'LIVE LISTING' : 'SAMPLE PREVIEW')}</span>
              <h1 className="mt-3 font-display text-2xl font-extrabold tracking-tight sm:text-3xl">{property.title}</h1>
              <p className="mt-2 flex items-center gap-1 text-sm text-muted"><MapPin size={15} className="shrink-0 text-navy" />{address || 'Address not provided'}</p>
            </div>
            <div className="flex gap-2">
              <button onClick={handleToggleFavorite} className={`rounded-full border p-2.5 ${saved ? 'border-gold/40 bg-gold text-navy' : 'border-line text-muted'}`} aria-label={saved ? 'Unsave home' : 'Save home'} aria-pressed={saved}><Heart size={17} fill={saved ? 'currentColor' : 'none'} /></button>
              <button onClick={toggleCompare} className={`rounded-full border p-2.5 ${compared ? 'border-gold/40 bg-gold text-navy' : 'border-line text-muted'}`} aria-label={compared ? 'Remove home from comparison' : 'Compare home'} aria-pressed={compared}><ArrowLeftRight size={17} /></button>
              <button onClick={shareProperty} className="rounded-full border border-line p-2.5 text-muted" aria-label="Share home"><Share2 size={17} /></button>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 rounded-2xl border border-line p-4 sm:grid-cols-4 sm:p-5">
            {[
              [BedDouble, property.bhk ? `${property.bhk} BHK` : 'Not specified', 'Bedrooms'],
              [Bath, property.bathrooms ? `${property.bathrooms} baths` : 'Not specified', 'Bathrooms'],
              [Building2, property.balconies != null ? `${property.balconies} balconies` : 'Not specified', 'Balconies'],
              [Maximize2, area ? `${area.toLocaleString('en-IN')} sq. ft.` : 'Not specified', 'Carpet area'],
            ].map(([Icon, value, label]) => <div key={label} className="text-center"><Icon size={18} className="mx-auto text-navy" /><p className="mt-2 text-xs font-bold">{value}</p><p className="mt-1 text-[10px] text-muted">{label}</p></div>)}
          </div>

          <div className="mt-8">
            <h2 className="font-display text-lg font-extrabold">Property overview</h2>
            {property.built_up_area || property.builtUpArea ? <p className="mt-2 text-sm text-muted">Built-up area: {Number(property.built_up_area || property.builtUpArea).toLocaleString('en-IN')} sq. ft.</p> : null}
            {specificationRows.length > 0 && <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">{specificationRows.map(([label, value]) => <div key={label} className="rounded-xl bg-soft-gray/60 p-3"><dt className="text-[10px] font-semibold text-muted">{label}</dt><dd className="mt-1 text-xs font-bold text-charcoal">{value}</dd></div>)}</dl>}
            <p className="mt-4 text-sm leading-7 text-muted">{property.description || 'The listing owner has not added a description yet.'}</p>
          </div>

          <div className="mt-8">
            <h2 className="font-display text-lg font-extrabold">Amenities</h2>
            {property.amenities?.length
              ? <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">{property.amenities.map(item => <span key={item} className="flex items-center gap-2 text-xs text-muted"><Check size={14} className="shrink-0 text-navy" />{item}</span>)}</div>
              : <p className="mt-3 text-sm text-muted">Amenities have not been added to this listing.</p>}
          </div>

          <div className="mt-8">
            <h2 className="font-display text-lg font-extrabold">Floor plans</h2>
            {floorPlans.length
              ? <div className="mt-4 grid gap-3 sm:grid-cols-2">{floorPlans.map((plan, index) => <img key={plan.url || plan.image || index} src={plan.url || plan.image || plan} alt={`${property.title} floor plan ${index + 1}`} className="max-h-80 w-full rounded-xl border border-line bg-white object-contain p-2" />)}</div>
              : <p className="mt-3 text-sm text-muted">Floor plans are not available for this listing.</p>}
          </div>

          <div className="mt-8 rounded-2xl bg-soft-gray/60 p-5">
            <h2 className="font-display text-lg font-extrabold">Nearby facilities</h2>
            {nearbyFacilities.length
              ? <ul className="mt-4 grid gap-3 sm:grid-cols-2">{nearbyFacilities.map((facility, index) => <li key={`${facility.name || facility}-${index}`} className="flex items-start gap-2 text-xs text-muted"><MapPin size={14} className="mt-0.5 shrink-0 text-navy" />{typeof facility === 'string' ? facility : `${facility.name}${facility.distance ? ` · ${facility.distance}` : ''}`}</li>)}</ul>
              : <p className="mt-3 text-sm text-muted">Nearby schools, hospitals and transport details have not been provided.</p>}
            <div className="mt-4 flex h-44 items-center justify-center rounded-xl border border-dashed border-line bg-white text-center">
              <div><MapPin size={23} className="mx-auto text-navy" /><p className="mt-2 text-xs font-bold">{address || 'Location map'}</p><p className="mt-1 text-[10px] text-muted">Interactive map integration is not configured.</p></div>
            </div>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-line p-5">
              <h2 className="font-display text-base font-extrabold">Price trends</h2>
              <p className="mt-2 text-xs leading-5 text-muted">Historical locality price data is not connected yet. Current asking price is {pricePerSqftLabel}.</p>
            </div>
            {property.purpose === 'Rent'
              ? <div className="rounded-2xl border border-line p-5"><h2 className="font-display text-base font-extrabold">Rental terms</h2><p className="mt-2 text-xs leading-5 text-muted">{property.security_deposit != null ? `Security deposit: ${formatPrice(Number(property.security_deposit))}.` : 'Security deposit and lease terms have not been provided for this listing.'}</p></div>
              : <div className="rounded-2xl border border-line p-5">
                <h2 className="font-display text-base font-extrabold">Illustrative EMI estimate</h2>
                <p className="mt-2 font-display text-2xl font-extrabold text-navy">{formatPrice(Math.round(emi), 'Rent')}</p>
                <p className="mt-1 text-[10px] leading-4 text-muted">Based on {downPaymentPercent}% down payment, {annualInterestRate}% annual interest and {loanTermYears} years. Estimate only; lender terms vary.</p>
                <div className="mt-4 grid grid-cols-3 gap-2">
                  <Input label="Down %" type="number" min="0" max="100" value={downPayment} onChange={event => setDownPayment(event.target.value)} />
                  <Input label="Rate %" type="number" min="0" step="0.1" value={interestRate} onChange={event => setInterestRate(event.target.value)} />
                  <Input label="Years" type="number" min="1" max="40" value={loanYears} onChange={event => setLoanYears(event.target.value)} />
                </div>
              </div>}
          </div>

          <div className="mt-7 flex items-center gap-3 rounded-2xl border border-line p-4"><ShieldCheck size={22} className="shrink-0 text-navy" /><div><p className="text-sm font-bold">A little more peace of mind</p><p className="mt-1 text-xs text-muted">Listing details are shared as provided. Please verify documents before purchase.</p></div></div>
        </section>

        <aside className="h-fit rounded-2xl border border-line bg-white p-5 shadow-soft lg:sticky lg:top-24">
          <p className="text-[10px] font-bold uppercase tracking-widest text-muted">{property.purpose === 'Rent' ? 'MONTHLY RENT' : 'ASKING PRICE'}</p>
          <p className="mt-1 font-display text-3xl font-extrabold">{property.priceLabel || formatPrice(price, property.purpose)}</p>
          <p className="mt-1 text-xs text-muted">{pricePerSqftLabel}</p>
          <div className="my-5 border-t border-line" />
          {property.contact_name && <div className="mb-4 flex items-center gap-3 rounded-xl bg-soft-gray/60 p-3"><div className="flex h-9 w-9 items-center justify-center rounded-full bg-navy text-white"><Building2 size={16} /></div><div><p className="text-xs font-bold">{property.contact_name}</p><p className="mt-0.5 text-[10px] text-muted">{property.contact_role || 'Listing contact'}</p></div></div>}
          <h2 className="font-display text-base font-extrabold">Interested in this home?</h2>
          <p className="mt-1 text-xs text-muted">Send a no-obligation enquiry to the listing contact.</p>
          <form onSubmit={submitEnquiry} className="mt-4 space-y-3">
            <Input label="Your name" name="name" required minLength="2" placeholder="Enter your name" />
            <Input label="Phone number" name="phone" type="tel" required pattern="[0-9+() -]{8,18}" placeholder="Enter phone number" />
            <label className="block text-xs font-bold text-navy">Message<textarea name="message" rows="3" placeholder="I'm interested in this home..." className="filter-input mt-2 resize-none" /></label>
            <Button type="submit" className="w-full" disabled={!contactAvailable}><CalendarDays size={16} />Request a call back</Button>
          </form>
          <Button type="button" variant="secondary" className="mt-2 w-full" disabled={!contactAvailable} onClick={() => setSiteVisitOpen(true)}><CalendarDays size={15} />Schedule a site visit</Button>
          {isLiveListing && <button type="button" onClick={() => user ? setReportOpen(true) : navigate(`/login?redirect=${encodeURIComponent(`/property/${id}`)}`)} className="mt-4 w-full text-center text-xs font-semibold text-muted hover:text-danger">Report this listing</button>}
          {!contactAvailable && <p className="mt-3 rounded-lg bg-gold/10 p-3 text-xs leading-5 text-navy">This is a sample preview. Enquiries and site visits are available on live, approved listings.</p>}
          {notice && <p role="status" className="mt-3 rounded-lg bg-gold/10 p-3 text-xs text-navy">{notice}</p>}
          <p className="mt-3 text-center text-[10px] text-muted">Your details are only shared with the listing contact.</p>
        </aside>
      </div>

      <section className="mt-16">
        <SectionHeading eyebrow="Keep looking" title="Homes you might also like" />
        {similarNotice && <p role="status" className="mb-4 text-xs text-muted">{similarNotice}</p>}
        {similarProperties.length
          ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{similarProperties.map(item => <PropertyCard key={item._id} property={item} showCompare />)}</div>
          : !similarNotice && <p className="text-sm text-muted">No similar listings are available right now.</p>}
      </section>

      <Modal open={galleryOpen} onClose={() => setGalleryOpen(false)} title={`${property.title} · Photos`} size="lg">
        {images.length > 0 && <div>
          <img src={images[galleryIndex]} alt={`${property.title} photo ${galleryIndex + 1}`} className="max-h-[65vh] w-full rounded-xl bg-soft-gray object-contain" />
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-muted">Photo {galleryIndex + 1} of {images.length}</p>
            <div className="flex gap-2">
              <Button variant="secondary" size="sm" onClick={() => setGalleryIndex((galleryIndex + images.length - 1) % images.length)}>Previous</Button>
              <Button variant="secondary" size="sm" onClick={() => setGalleryIndex((galleryIndex + 1) % images.length)}>Next</Button>
            </div>
          </div>
        </div>}
      </Modal>

      <Modal open={siteVisitOpen} onClose={() => setSiteVisitOpen(false)} title="Schedule a site visit" description="Send your preferred date to the listing contact.">
        <form onSubmit={submitSiteVisit} className="space-y-4">
          <Input label="Your name" name="name" required minLength="2" placeholder="Enter your name" />
          <Input label="Phone number" name="phone" type="tel" required pattern="[0-9+() -]{8,18}" placeholder="Enter phone number" />
          <Input label="Preferred date" name="date" type="date" required min={new Date().toISOString().slice(0, 10)} />
          <label className="block text-xs font-bold text-navy">Note (optional)<textarea name="message" rows="3" className="filter-input mt-2 resize-none" placeholder="Add a convenient time or any details" /></label>
          <Button type="submit" className="w-full">Send site visit request</Button>
        </form>
      </Modal>
      <Modal open={reportOpen} onClose={() => setReportOpen(false)} title="Report this listing" description="Tell our review team what seems inaccurate or inappropriate.">
        <form onSubmit={submitReport} className="space-y-4">
          <label className="block text-xs font-bold text-navy">Reason<textarea name="reason" rows="4" required minLength="5" maxLength="1000" className="filter-input mt-2 resize-y" placeholder="Describe the issue" /></label>
          <Button type="submit" className="w-full">Send report</Button>
        </form>
      </Modal>
    </div>
  );
}
