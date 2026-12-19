import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowUpRight, Building2, CalendarDays, MapPin, Search } from 'lucide-react';
import { Button, Container, EmptyState, Input, Pagination, Select, Skeleton } from '../components/ui/index.js';
import { formatPrice } from '../data/properties.js';
import { sampleProjects, getSampleProjectImage, formatProjectStatus } from '../data/projects.js';
import { isSupabaseConfigured } from '../lib/supabase.js';
import { listProjects } from '../services/marketplace.js';

const pageSize = 6;

function getFilters(params) {
  return {
    search: params.get('search') || '',
    city: params.get('city') || '',
    status: params.get('status') || '',
    configuration: params.get('configuration') || '',
    minPrice: params.get('minPrice') || '',
    maxPrice: params.get('maxPrice') || '',
  };
}

function formatPriceRange(project) {
  if (project.price) return project.price;
  if (project.price_from == null) return 'Price on request';
  const start = Number(project.price_from);
  const end = project.price_to == null ? null : Number(project.price_to);
  return `${formatPrice(start)}${end ? ` – ${formatPrice(end)}` : ' onwards'}`;
}

function getProjectHref(project) {
  return `/projects/${project.slug || project._id || project.id}`;
}

export default function ProjectsPage() {
  const [params, setParams] = useSearchParams();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [previewMode, setPreviewMode] = useState(false);
  const [notice, setNotice] = useState('');
  const filters = getFilters(params);
  const sort = params.get('sort') || 'featured';
  const page = Math.max(1, Number.parseInt(params.get('page'), 10) || 1);

  function updateFilter(key, value) {
    setParams(current => {
      const next = new URLSearchParams(current);
      if (value) next.set(key, value);
      else next.delete(key);
      if (key !== 'page') next.delete('page');
      return next;
    }, { replace: true });
  }

  function clearFilters() {
    setParams(current => {
      const next = new URLSearchParams(current);
      ['search', 'city', 'status', 'configuration', 'minPrice', 'maxPrice', 'page'].forEach(key => next.delete(key));
      return next;
    }, { replace: true });
  }

  useEffect(() => {
    let active = true;
    setLoading(true);
    if (!isSupabaseConfigured) {
      setProjects(sampleProjects);
      setPreviewMode(true);
      setNotice('Supabase is not configured. Project cards are development previews, not live offers.');
      setLoading(false);
      return () => { active = false; };
    }
    listProjects(filters).then(records => {
      if (!active) return;
      if (records.length) {
        setProjects(records);
        setPreviewMode(false);
        setNotice('');
      } else {
        setProjects([]);
        setPreviewMode(false);
        setNotice('No published projects match these filters yet.');
      }
    }).catch(error => {
      if (active) {
        setProjects([]);
        setPreviewMode(false);
        setNotice(error.message || 'Live project data is temporarily unavailable.');
      }
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [filters.search, filters.city, filters.status, filters.configuration, filters.minPrice, filters.maxPrice]);

  const filteredProjects = useMemo(() => {
    const searchTerm = filters.search.trim().toLowerCase();
    let result = projects.filter(project => {
      const searchable = `${project.name || ''} ${project.developer_name || project.builder || ''} ${project.city || ''} ${project.locality || ''}`.toLowerCase();
      const price = Number(project.price_from) || 0;
      const minimum = !filters.minPrice || price >= Number(filters.minPrice);
      const maximum = !filters.maxPrice || price <= Number(filters.maxPrice);
      const configurations = project.configurations || [];
      return (!searchTerm || searchable.includes(searchTerm))
        && (!filters.city || `${project.city || ''} ${project.locality || ''}`.toLowerCase().includes(filters.city.toLowerCase()))
        && (!filters.status || project.status === filters.status)
        && (!filters.configuration || configurations.includes(filters.configuration))
        && minimum && maximum;
    });
    if (sort === 'price-low') result = [...result].sort((a, b) => Number(a.price_from || Infinity) - Number(b.price_from || Infinity));
    if (sort === 'price-high') result = [...result].sort((a, b) => Number(b.price_from || 0) - Number(a.price_from || 0));
    return result;
  }, [projects, filters.search, filters.city, filters.status, filters.configuration, filters.minPrice, filters.maxPrice, sort]);

  const pageCount = Math.ceil(filteredProjects.length / pageSize);
  const currentPage = Math.min(page, Math.max(1, pageCount));
  const visibleProjects = filteredProjects.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <Container className="pb-14 pt-9">
      <section className="relative overflow-hidden rounded-[28px] bg-navy px-6 py-11 text-white sm:px-12 sm:py-16">
        <div className="relative z-10 max-w-2xl">
          <p className="eyebrow !text-gold">New homes, thoughtfully selected</p>
          <h1 className="mt-3 font-display text-4xl font-extrabold tracking-[-1.5px] sm:text-5xl">Find your place<br />in what’s next.</h1>
          <p className="mt-4 max-w-xl text-sm leading-6 text-white/75">Explore upcoming, under-construction and ready-to-move communities from developers across India.</p>
          <a href="#projects" className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gold px-5 py-3 text-xs font-bold text-navy">Explore projects <ArrowUpRight size={15} /></a>
        </div>
        <div aria-hidden="true" className="absolute -right-14 -top-20 h-80 w-80 rounded-full border-[45px] border-white/10" />
        <div aria-hidden="true" className="absolute -bottom-28 right-20 h-72 w-72 rounded-full bg-gold/10" />
      </section>

      <section id="projects" className="mt-12">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div><p className="eyebrow">Explore new launches</p><h2 className="mt-2 font-display text-2xl font-extrabold">Residential projects</h2></div>
          <Link to="/developers" className="inline-flex items-center gap-1 text-xs font-bold text-navy">Meet developers <ArrowUpRight size={14} /></Link>
        </div>

        <div className="mb-6 grid gap-3 rounded-2xl border border-line bg-white p-4 sm:grid-cols-2 lg:grid-cols-3">
          <label className="relative sm:col-span-2 lg:col-span-1">
            <span className="sr-only">Search projects</span><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input value={filters.search} onChange={event => updateFilter('search', event.target.value)} placeholder="Project or developer name" className="filter-input pl-9" />
          </label>
          <Input aria-label="Filter by city" value={filters.city} onChange={event => updateFilter('city', event.target.value)} placeholder="City or locality" />
          <Select aria-label="Project status" value={filters.status} onChange={event => updateFilter('status', event.target.value)} options={[{ value: '', label: 'Any project status' }, { value: 'upcoming', label: 'Upcoming' }, { value: 'under_construction', label: 'Under construction' }, { value: 'ready_to_move', label: 'Ready to move' }, { value: 'published', label: 'Featured' }]} />
          <Select aria-label="Configuration" value={filters.configuration} onChange={event => updateFilter('configuration', event.target.value)} options={[{ value: '', label: 'Any configuration' }, '1 BHK', '2 BHK', '3 BHK', '4 BHK', '5 BHK']} />
          <Input aria-label="Minimum project price" type="number" min="0" value={filters.minPrice} onChange={event => updateFilter('minPrice', event.target.value)} placeholder="Minimum budget (₹)" />
          <Input aria-label="Maximum project price" type="number" min="0" value={filters.maxPrice} onChange={event => updateFilter('maxPrice', event.target.value)} placeholder="Maximum budget (₹)" />
          <div className="flex items-center justify-between gap-3 sm:col-span-2 lg:col-span-3">
            <p className="text-xs text-muted">{filteredProjects.length} projects {previewMode ? 'in preview' : 'found'}</p>
            <div className="flex items-center gap-2"><label className="text-xs text-muted" htmlFor="project-sort">Sort</label><select id="project-sort" value={sort} onChange={event => updateFilter('sort', event.target.value)} className="rounded-lg border border-line bg-white px-3 py-2 text-xs font-semibold text-navy"><option value="featured">Featured</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option></select><Button variant="ghost" size="sm" onClick={clearFilters}>Clear filters</Button></div>
          </div>
        </div>

        {notice && <p role="status" className="mb-5 rounded-xl bg-warning-soft px-4 py-3 text-xs leading-5 text-warning">{notice}</p>}
        {loading
          ? <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 3 }, (_, index) => <Skeleton key={index} className="h-[390px] rounded-2xl" />)}</div>
          : filteredProjects.length
            ? <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">{visibleProjects.map(project => {
              const image = project.image || project.images?.[0]?.url || project.images?.[0];
              const href = getProjectHref(project);
              const possessionDate = project.possession_date ? new Intl.DateTimeFormat('en-IN', { month: 'short', year: 'numeric' }).format(new Date(project.possession_date)) : '';
              return <article key={project.id || project._id || project.slug} className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-soft">
                <Link to={href} className="relative block h-56 bg-soft-gray">
                  {image && <img src={getSampleProjectImage(image, 900)} alt={`${project.name} project`} className="h-full w-full object-cover" loading="lazy" />}
                  <span className="absolute left-3 top-3 rounded-full bg-white px-3 py-1.5 text-[9px] font-extrabold uppercase tracking-widest text-navy">{project.statusLabel || formatProjectStatus(project.status)}</span>
                  {previewMode && <span className="absolute bottom-3 left-3 rounded-full bg-navy/85 px-3 py-1.5 text-[9px] font-bold text-white">SAMPLE PREVIEW</span>}
                </Link>
                <div className="p-5">
                  {project.developerSlug
                    ? <Link to={`/developers/${project.developerSlug}`} className="text-[10px] font-bold uppercase tracking-widest text-navy hover:text-gold">{project.builder}</Link>
                    : <p className="text-[10px] font-bold uppercase tracking-widest text-navy">{project.builder || project.developer_name}</p>}
                  <h3 className="mt-2 font-display text-xl font-extrabold text-navy"><Link to={href}>{project.name}</Link></h3>
                  <p className="mt-2 flex items-center gap-1 text-xs text-muted"><MapPin size={13} />{project.location || [project.locality, project.city].filter(Boolean).join(', ')}</p>
                  <div className="my-4 border-t border-line" />
                  <div className="flex flex-wrap justify-between gap-3">
                    <div><p className="text-sm font-bold">{formatPriceRange(project)}</p><p className="mt-1 text-[10px] text-muted">{project.configuration || (project.configurations || []).join(', ') || 'Configurations on request'}</p></div>
                    {possessionDate && <p className="inline-flex items-center gap-1 self-start text-[10px] text-muted"><CalendarDays size={12} />{possessionDate}</p>}
                  </div>
                  <Link to={href} className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-navy">View project <ArrowUpRight size={14} /></Link>
                </div>
              </article>;
            })}</div>
            : <EmptyState title="No projects match your filters" description="Try another city, configuration or price range." actionLabel="Clear filters" onAction={clearFilters} />}
        {!loading && <Pagination page={currentPage} pageCount={pageCount} onPageChange={nextPage => updateFilter('page', String(nextPage))} className="mt-8" />}
      </section>

      <section className="mt-16 rounded-3xl bg-soft-gray p-6 sm:p-9">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div><p className="eyebrow">Built with care</p><h2 className="mt-2 font-display text-2xl font-extrabold">Meet the developers</h2><p className="mt-2 max-w-xl text-sm leading-6 text-muted">Explore developer profiles, their neighbourhoods and current projects.</p></div>
          <Button as={Link} to="/developers" variant="secondary">Browse developers <Building2 size={15} /></Button>
        </div>
      </section>
    </Container>
  );
}
