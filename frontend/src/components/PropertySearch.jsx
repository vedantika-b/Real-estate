import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Search, MapPin, ChevronDown } from 'lucide-react';
import { cities } from '../data/properties.js';

const modes = ['Buy', 'Rent', 'Commercial', 'New Projects'];
const residentialTypes = ['Apartment', 'Independent house', 'Villa', 'Plot', 'Builder floor'];
const commercialTypes = ['Office', 'Shop', 'Warehouse', 'Co-working space'];
const budgetRanges = {
  under_50_lac: { maxPrice: '5000000' },
  from_50_lac_to_1_cr: { minPrice: '5000000', maxPrice: '10000000' },
  from_1_cr_to_2_cr: { minPrice: '10000000', maxPrice: '20000000' },
  over_2_cr: { minPrice: '20000000' },
};
const popularLocalities = [
  'Bandra West, Mumbai',
  'Andheri West, Mumbai',
  'Whitefield, Bengaluru',
  'Sarjapur Road, Bengaluru',
  'Baner, Pune',
  'Hinjawadi, Pune',
  'Kokapet, Hyderabad',
  'Gachibowli, Hyderabad',
  'Greater Kailash, Delhi',
  'Adyar, Chennai',
];

export default function PropertySearch({ variant = 'hero' }) {
  const [searchParams] = useSearchParams();
  const { pathname } = useLocation();
  const initialMinPrice = searchParams.get('minPrice') || '';
  const initialMaxPrice = searchParams.get('maxPrice') || '';
  const initialBudget = !initialMinPrice && initialMaxPrice === '5000000' ? 'under_50_lac'
    : initialMinPrice === '5000000' && initialMaxPrice === '10000000' ? 'from_50_lac_to_1_cr'
      : initialMinPrice === '10000000' && initialMaxPrice === '20000000' ? 'from_1_cr_to_2_cr'
        : initialMinPrice === '20000000' && !initialMaxPrice ? 'over_2_cr' : '';
  const initialMode = searchParams.get('category') === 'Commercial'
    ? 'Commercial'
    : searchParams.get('purpose') === 'Rent' || pathname === '/rent' ? 'Rent' : 'Buy';
  const [mode, setMode] = useState(initialMode);
  const [location, setLocation] = useState(searchParams.get('city') || '');
  const [type, setType] = useState(searchParams.get('type') || '');
  const [bedrooms, setBedrooms] = useState(searchParams.get('bhk') || '');
  const [budget, setBudget] = useState(initialBudget);
  const navigate = useNavigate();

  useEffect(() => {
    setMode(initialMode);
    setLocation(searchParams.get('city') || '');
    setType(searchParams.get('type') || '');
    setBedrooms(searchParams.get('bhk') || '');
    setBudget(initialBudget);
  }, [initialMode, initialBudget, searchParams]);

  function submit(event) {
    event.preventDefault();
    if (mode === 'New Projects') {
      navigate('/projects');
      return;
    }
    const category = mode === 'Commercial' ? 'Commercial' : 'Residential';
    const params = new URLSearchParams({ purpose: mode === 'Rent' ? 'Rent' : 'Buy', category });
    if (location.trim()) params.set('city', location.trim());
    if (type) params.set('type', type);
    if (bedrooms) params.set('bhk', bedrooms);
    if (budget && budgetRanges[budget]) {
      if (budgetRanges[budget].minPrice) params.set('minPrice', budgetRanges[budget].minPrice);
      if (budgetRanges[budget].maxPrice) params.set('maxPrice', budgetRanges[budget].maxPrice);
    }
    navigate(`/search?${params}`);
  }

  const propertyTypes = mode === 'Commercial' ? commercialTypes : residentialTypes;

  return (
    <div className={`search-panel ${variant === 'hero' ? 'rounded-2xl bg-white p-3 shadow-soft sm:p-4' : 'rounded-xl border border-line bg-white p-3'}`}>
      {variant === 'hero' && <div className="flex gap-1 px-2 pb-3">
        {modes.map(item => <button key={item} type="button" onClick={() => { setMode(item); setType(''); }} className={`relative px-3 py-2 text-xs font-bold sm:px-4 ${mode === item ? 'text-navy' : 'text-muted hover:text-navy'}`}>{item}{mode === item && <span className="absolute inset-x-3 -bottom-1 h-0.5 rounded bg-gold" />}</button>)}
      </div>}
      <form className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-[1.4fr_1fr_.72fr_1fr_auto]" onSubmit={submit}>
        <label className="search-field">
          <MapPin size={18} className="shrink-0 text-navy" />
          <span className="sr-only">City or locality</span>
          <input value={location} onChange={event => setLocation(event.target.value)} list="city-options" placeholder="City, locality or landmark" />
          <datalist id="city-options">
            {cities.map(city => <option key={city.name} value={city.name} />)}
            {popularLocalities.map(locality => <option key={locality} value={locality} />)}
          </datalist>
        </label>
        <label className="search-field">
          <span className="sr-only">Property type</span>
          <select value={type} onChange={event => setType(event.target.value)}><option value="">All property types</option>{propertyTypes.map(propertyType => <option key={propertyType}>{propertyType}</option>)}</select>
          <ChevronDown size={15} className="shrink-0 text-muted" />
        </label>
        <label className="search-field">
          <span className="sr-only">Bedrooms</span>
          <select value={bedrooms} onChange={event => setBedrooms(event.target.value)}><option value="">Any BHK</option><option value="1">1 BHK</option><option value="2">2 BHK</option><option value="3">3 BHK</option><option value="4">4+ BHK</option></select>
          <ChevronDown size={15} className="shrink-0 text-muted" />
        </label>
        <label className="search-field">
          <span className="sr-only">Budget</span>
          <select value={budget} onChange={event => setBudget(event.target.value)}><option value="">Any budget</option><option value="under_50_lac">Under ₹50 Lac</option><option value="from_50_lac_to_1_cr">₹50 Lac – ₹1 Cr</option><option value="from_1_cr_to_2_cr">₹1 Cr – ₹2 Cr</option><option value="over_2_cr">₹2 Cr+</option></select>
          <ChevronDown size={15} className="shrink-0 text-muted" />
        </label>
        <button type="submit" className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-gold px-6 text-sm font-bold text-navy transition hover:bg-gold/90"><Search size={17} />Search</button>
      </form>
    </div>
  );
}
