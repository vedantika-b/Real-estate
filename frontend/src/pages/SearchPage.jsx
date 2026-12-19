import { useEffect, useMemo, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { AlertCircle, ArrowLeftRight, Bookmark, ChevronDown, LayoutGrid, List, Map as MapIcon, MapPin, SlidersHorizontal, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import PropertyCard from '../components/PropertyCard.jsx';
import PropertyFilters from '../components/PropertyFilters.jsx';
import PropertySearch from '../components/PropertySearch.jsx';
import { Button, Container, EmptyState, Modal, Pagination, PropertyCardSkeleton } from '../components/ui/index.js';
import { properties as demoProperties } from '../data/properties.js';
import { clearComparedProperties, getComparedPropertyIds, toggleComparedProperty } from '../lib/propertyCompare.js';
import { listProperties } from '../services/marketplace.js';
import { isSupabaseConfigured } from '../lib/supabase.js';
import { useAuth } from '../context/AuthContext.jsx';
import { saveSearch } from '../services/marketplace.js';

const pageSize = 6;
const filterKeys = ['city', 'type', 'bhk', 'minPrice', 'maxPrice', 'minArea', 'maxArea', 'furnishing', 'amenity'];

function getPurpose(pathname, params) {
  return params.get('purpose') || (pathname === '/rent' ? 'Rent' : 'Buy');
}

function getFilterValues(params) {
  return {
    city: params.get('city') || '',
    type: params.get('type') || '',
    bhk: params.get('bhk') || '',
    minPrice: params.get('minPrice') || '',
    maxPrice: params.get('maxPrice') || '',
    minArea: params.get('minArea') || '',
    maxArea: params.get('maxArea') || '',
    furnishing: params.get('furnishing') || '',
    amenities: params.getAll('amenity'),
  };
}

function matchesFilters(property, filters, purpose, category) {
  const propertyCategory = property.category || 'Residential';
  const propertyType = property.type || property.property_type || '';
  const propertyCity = `${property.city || ''} ${property.locality || ''}`.toLowerCase();
  const cityTerms = filters.city.toLowerCase().split(',').map(term => term.trim()).filter(Boolean);
  const furnishing = (property.furnishing || '').toLowerCase();
  const amenities = property.amenities || [];

  return (property.purpose === purpose || !property.purpose)
    && (!category || propertyCategory === category)
    && cityTerms.every(term => propertyCity.includes(term))
    && (!filters.type || propertyType.toLowerCase() === filters.type.toLowerCase())
    && (!filters.bhk || (filters.bhk === '4+' ? property.bhk >= 4 : property.bhk === Number(filters.bhk)))
    && (!filters.minPrice || Number(property.price) >= Number(filters.minPrice))
    && (!filters.maxPrice || Number(property.price) <= Number(filters.maxPrice))
    && (!filters.minArea || Number(property.area) >= Number(filters.minArea))
    && (!filters.maxArea || Number(property.area) <= Number(filters.maxArea))
    && (!filters.furnishing || furnishing === filters.furnishing.toLowerCase())
    && filters.amenities.every(amenity => amenities.some(item => item.toLowerCase() === amenity.toLowerCase()));
}

function CompareProperties({ properties, onRemove }) {
  if (!properties.length) {
    return <p className="text-sm text-muted">Select up to three properties from the listing cards to compare them side by side.</p>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[560px] border-collapse text-left text-sm">
        <thead><tr><th className="w-32 border-b border-line p-3 text-xs text-muted">Details</th>{properties.map(property => (
          <th key={property._id} className="border-b border-line p-3 align-top">
            <div className="flex items-start justify-between gap-2"><span className="font-display font-bold text-navy">{property.title}</span><button type="button" onClick={() => onRemove(property._id)} aria-label={`Remove ${property.title} from comparison`} className="rounded-full p-1 text-muted hover:bg-soft-gray"><X size={14} /></button></div>
          </th>
        ))}</tr></thead>
        <tbody>
          {[['Price', property => property.priceLabel || property.formattedPrice || `₹${Number(property.price).toLocaleString('en-IN')}`], ['Location', property => [property.locality, property.city].filter(Boolean).join(', ') || 'Not provided'], ['Bedrooms', property => property.bhk ? `${property.bhk} BHK` : 'Not provided'], ['Area', property => property.area ? `${Number(property.area).toLocaleString('en-IN')} sq. ft.` : 'Not provided'], ['Furnishing', property => property.furnishing || 'Not provided'], ['Property type', property => property.type || property.property_type || 'Not provided']].map(([label, value]) => (
            <tr key={label}><th className="border-b border-line p-3 text-xs font-semibold text-muted">{label}</th>{properties.map(property => <td key={property._id} className="border-b border-line p-3 text-charcoal">{value(property)}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function SearchPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const [records, setRecords] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [apiNotice, setApiNotice] = useState('');
  const [previewMode, setPreviewMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const [savingSearch, setSavingSearch] = useState(false);
  const [searchNotice, setSearchNotice] = useState('');
  const [comparedIds, setComparedIds] = useState(getComparedPropertyIds);
  const purpose = getPurpose(location.pathname, params);
  const category = params.get('category') || 'Residential';
  const filters = getFilterValues(params);
  const requestedSort = params.get('sort');
  const sort = ['newest', 'price-low', 'price-high'].includes(requestedSort) ? requestedSort : 'newest';
  const requestedLayout = params.get('view');
  const layout = ['grid', 'list', 'map'].includes(requestedLayout) ? requestedLayout : 'grid';
  const page = Math.max(1, Number.parseInt(params.get('page'), 10) || 1);
  const pageCount = Math.ceil(totalCount / pageSize);

  function updateParams(update, { replace = true } = {}) {
    setParams(current => {
      const next = new URLSearchParams(current);
      if (!next.has('purpose')) next.set('purpose', purpose);
      if (!next.has('category')) next.set('category', category);
      update(next);
      return next;
    }, { replace });
  }

  function updateFilter(key, value) {
    updateParams(next => {
      next.delete('page');
      if (key === 'amenities') {
        next.delete('amenity');
        value.forEach(amenity => next.append('amenity', amenity));
      } else if (value) next.set(key, value);
      else next.delete(key);
    });
  }

  function clearFilters() {
    updateParams(next => {
      filterKeys.forEach(key => next.delete(key));
      next.delete('page');
    });
  }

  async function handleSaveSearch() {
    if (!user) {
      navigate(`/login?redirect=${encodeURIComponent(`${location.pathname}${location.search}`)}`);
      return;
    }
    setSavingSearch(true);
    setSearchNotice('');
    try {
      const filtersToSave = { purpose, category, ...filters, sort };
      const locationLabel = filters.city ? ` in ${filters.city}` : '';
      await saveSearch({ name: `${purpose === 'Rent' ? 'Rentals' : 'Homes for sale'}${locationLabel}`, filters: filtersToSave });
      setSearchNotice('Search saved to your dashboard.');
    } catch (error) {
      setSearchNotice(error.message);
    } finally {
      setSavingSearch(false);
    }
  }

  useEffect(() => {
    let active = true;
    setLoading(true);
    listProperties({
      purpose,
      category,
      ...filters,
      amenities: filters.amenities,
      sort,
      page,
      pageSize,
    }).then(result => {
      if (!active) return;
      setRecords(result.data || []);
      setTotalCount(result.count || 0);
      setPreviewMode(false);
      setApiNotice('');
    }).catch(error => {
      if (!active) return;
      if (!isSupabaseConfigured) {
        const samples = demoProperties.filter(property => matchesFilters(property, filters, purpose, category));
        setRecords(demoProperties);
        setTotalCount(samples.length);
        setPreviewMode(true);
        setApiNotice('Supabase is not configured. Showing clearly labelled sample homes for preview only.');
      } else {
        setRecords([]);
        setTotalCount(0);
        setPreviewMode(false);
        setApiNotice(error.message || 'Live listings are temporarily unavailable. Please try again.');
      }
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [purpose, category, filters.city, filters.type, filters.bhk, filters.minPrice, filters.maxPrice, filters.minArea, filters.maxArea, filters.furnishing, filters.amenities.join(','), sort, page]);

  useEffect(() => {
    function syncCompared() {
      setComparedIds(getComparedPropertyIds());
    }
    window.addEventListener('estatehub:compare-updated', syncCompared);
    return () => window.removeEventListener('estatehub:compare-updated', syncCompared);
  }, []);

  const results = useMemo(() => {
    let list = records.filter(property => matchesFilters(property, filters, purpose, category));
    if (sort === 'price-low') list = [...list].sort((a, b) => Number(a.price) - Number(b.price));
    if (sort === 'price-high') list = [...list].sort((a, b) => Number(b.price) - Number(a.price));
    return list;
  }, [records, filters.city, filters.type, filters.bhk, filters.minPrice, filters.maxPrice, filters.minArea, filters.maxArea, filters.furnishing, filters.amenities.join(','), purpose, category, sort]);

  const currentPage = Math.min(page, Math.max(1, pageCount));
  const visibleResults = previewMode
    ? results.slice((currentPage - 1) * pageSize, currentPage * pageSize)
    : results;
  const knownProperties = [...records, ...(previewMode ? demoProperties : [])].filter((property, index, list) => list.findIndex(item => item._id === property._id) === index);
  const comparedProperties = comparedIds.map(id => knownProperties.find(property => property._id === id)).filter(Boolean);
  const isRent = purpose === 'Rent';
  const heading = category === 'Commercial'
    ? `Commercial spaces for ${isRent ? 'rent' : 'sale'}`
    : isRent ? 'Homes for rent' : 'Homes for sale';

  return (
    <Container className="pb-12 pt-9">
      <div className="mb-8">
        <p className="eyebrow">{isRent ? 'Find a place to call home' : 'A good place to begin'}</p>
        <h1 className="mt-2 font-display text-3xl font-extrabold tracking-[-1px] sm:text-4xl">{heading}{filters.city && <span className="text-navy"> in {filters.city}</span>}</h1>
        <p className="mt-2 text-sm text-muted">Explore available homes and refine your search with details that matter.</p>
      </div>
      <PropertySearch variant="compact" />
      {apiNotice && <div role="status" className="mt-5 flex items-center gap-2 rounded-xl bg-warning-soft px-4 py-3 text-xs text-warning"><AlertCircle size={15} />{apiNotice}</div>}

      <div className="mt-8 grid gap-8 lg:grid-cols-[250px_1fr]">
        <aside className="hidden h-fit rounded-2xl border border-line bg-white p-5 lg:block">
          <div className="mb-5 flex items-center justify-between"><h2 className="font-display font-extrabold">Filters</h2><SlidersHorizontal size={17} className="text-navy" /></div>
          <PropertyFilters filters={filters} category={category} purpose={purpose} onChange={updateFilter} onClear={clearFilters} />
        </aside>

        <section>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-extrabold">{totalCount} {category === 'Commercial' ? 'spaces' : 'homes'} to explore</h2>
              <p className="mt-1 flex items-center gap-1 text-[11px] text-muted"><MapPin size={12} />{filters.city || 'Across India'} · {purpose.toLowerCase()}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="secondary" size="sm" className="lg:hidden" onClick={() => setFiltersOpen(true)}><SlidersHorizontal size={15} />Filters</Button>
              <Button variant="secondary" size="sm" onClick={handleSaveSearch} disabled={savingSearch}><Bookmark size={14} />{savingSearch ? 'Saving…' : 'Save search'}</Button>
              <label className="flex items-center gap-2 rounded-lg border border-line bg-white px-3 py-2 text-xs"><span className="text-muted">Sort:</span><select value={sort} onChange={event => updateParams(next => { next.set('sort', event.target.value); next.delete('page'); })} className="max-w-36 bg-transparent font-bold outline-none"><option value="newest">Newest</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option></select><ChevronDown size={13} /></label>
              <div className="flex rounded-lg border border-line bg-white p-1">
                <button aria-label="Grid view" aria-pressed={layout === 'grid'} onClick={() => updateParams(next => next.set('view', 'grid'))} className={`rounded p-1.5 ${layout === 'grid' ? 'bg-gold/15 text-navy' : 'text-muted'}`}><LayoutGrid size={16} /></button>
                <button aria-label="List view" aria-pressed={layout === 'list'} onClick={() => updateParams(next => next.set('view', 'list'))} className={`rounded p-1.5 ${layout === 'list' ? 'bg-gold/15 text-navy' : 'text-muted'}`}><List size={16} /></button>
                <button aria-label="Map view" aria-pressed={layout === 'map'} onClick={() => updateParams(next => next.set('view', 'map'))} className={`rounded p-1.5 ${layout === 'map' ? 'bg-gold/15 text-navy' : 'text-muted'}`}><MapIcon size={16} /></button>
              </div>
              {searchNotice && <p role="status" className="mb-4 text-xs text-navy">{searchNotice}</p>}
            </div>
          </div>

          {layout === 'map' && <div className="mb-5 flex min-h-44 flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-soft-gray/50 px-6 text-center">
            <MapIcon size={25} className="text-navy" />
            <h3 className="mt-3 font-display font-bold text-navy">Map view is ready for integration</h3>
            <p className="mt-1 max-w-md text-xs leading-5 text-muted">Connect a maps provider to explore live listing locations. Property results remain available below.</p>
          </div>}

          {loading
            ? <div className={layout === 'list' ? 'grid gap-4' : 'grid gap-5 md:grid-cols-2 xl:grid-cols-3'}>{Array.from({ length: 3 }, (_, index) => <PropertyCardSkeleton key={index} />)}</div>
            : results.length
              ? <div className={layout === 'list' ? 'grid gap-4' : 'grid gap-5 md:grid-cols-2 xl:grid-cols-3'}>{visibleResults.map(property => <PropertyCard key={property._id} property={property} compact={layout === 'list'} showCompare />)}</div>
              : <EmptyState title="No homes match just yet" description="Try widening your budget or changing a filter." actionLabel="Reset filters" onAction={clearFilters} />}
          {!loading && <Pagination page={currentPage} pageCount={pageCount} onPageChange={nextPage => updateParams(next => { next.set('page', String(nextPage)); })} className="mt-8" />}
          {apiNotice && <p className="mt-7 text-center text-[10px] text-muted">Sample listing content is for product preview only and may not represent live availability.</p>}
        </section>
      </div>

      <Modal open={filtersOpen} onClose={() => setFiltersOpen(false)} title="Refine your search" description="Choose the details that matter most." placement="drawer">
        <PropertyFilters filters={filters} category={category} purpose={purpose} onChange={updateFilter} onClear={() => { clearFilters(); setFiltersOpen(false); }} />
      </Modal>
      <Modal open={compareOpen} onClose={() => setCompareOpen(false)} title="Compare properties" description="Review the key details side by side." size="lg">
        <CompareProperties properties={comparedProperties} onRemove={toggleComparedProperty} />
        {comparedIds.some(id => !comparedProperties.some(property => property._id === id)) && <p className="mt-3 text-xs text-muted">Some saved comparison homes are outside these results and are not shown here.</p>}
      </Modal>
      {comparedIds.length > 0 && <div className="fixed inset-x-3 bottom-3 z-40 mx-auto flex max-w-3xl items-center justify-between gap-3 rounded-2xl border border-line bg-white p-3 shadow-popover sm:inset-x-auto sm:bottom-5 sm:w-[min(100%-2rem,48rem)] sm:px-5">
        <div className="flex items-center gap-2 text-sm font-bold text-navy"><ArrowLeftRight size={17} /><span>{comparedIds.length} of 3 selected</span></div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => { clearComparedProperties(); setComparedIds([]); }} className="px-2 py-2 text-xs font-bold text-muted hover:text-navy">Clear</button>
          <Button size="sm" onClick={() => setCompareOpen(true)}>Compare</Button>
        </div>
      </div>}
    </Container>
  );
}
