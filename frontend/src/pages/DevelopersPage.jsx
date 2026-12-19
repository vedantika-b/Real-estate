import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowUpRight, Building2, MapPin, Search } from 'lucide-react';
import { Button, Container, EmptyState, Pagination, Skeleton } from '../components/ui/index.js';
import { sampleDevelopers, sampleProjects, getSampleProjectImage } from '../data/projects.js';
import { isSupabaseConfigured } from '../lib/supabase.js';
import { listDevelopers, listProjects } from '../services/marketplace.js';

const pageSize = 9;

export default function DevelopersPage() {
  const [params, setParams] = useSearchParams();
  const [developers, setDevelopers] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [previewMode, setPreviewMode] = useState(false);
  const [notice, setNotice] = useState('');
  const search = params.get('search') || '';
  const city = params.get('city') || '';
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
      ['search', 'city', 'page'].forEach(key => next.delete(key));
      return next;
    }, { replace: true });
  }

  useEffect(() => {
    let active = true;
    setLoading(true);
    if (!isSupabaseConfigured) {
      setDevelopers(sampleDevelopers);
      setProjects(sampleProjects);
      setPreviewMode(true);
      setNotice('Supabase is not configured. Developer profiles below are development previews only.');
      setLoading(false);
      return () => { active = false; };
    }
    Promise.all([listDevelopers({ search, city }), listProjects()]).then(([records, projectRecords]) => {
      if (!active) return;
      if (records.length) {
        setDevelopers(records);
        setProjects(projectRecords);
        setPreviewMode(false);
        setNotice('');
      } else {
        setDevelopers([]);
        setProjects(projectRecords);
        setPreviewMode(false);
        setNotice('No published developer profiles match these filters yet.');
      }
    }).catch(error => {
      if (active) {
        setDevelopers([]);
        setProjects([]);
        setPreviewMode(false);
        setNotice(error.message || 'Live developer data is temporarily unavailable.');
      }
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [search, city]);

  const filteredDevelopers = useMemo(() => {
    const searchTerm = search.trim().toLowerCase();
    return developers.filter(developer => {
      const content = `${developer.name || ''} ${developer.about || ''} ${developer.city || ''}`.toLowerCase();
      return (!searchTerm || content.includes(searchTerm))
        && (!city || (developer.city || '').toLowerCase().includes(city.toLowerCase()));
    }).sort((left, right) => left.name.localeCompare(right.name));
  }, [developers, search, city]);

  const projectCount = developer => {
    if (developer.projectIds) return developer.projectIds.length;
    return projects.filter(project => project.developer_id === developer.id).length;
  };
  const pageCount = Math.ceil(filteredDevelopers.length / pageSize);
  const currentPage = Math.min(page, Math.max(1, pageCount));
  const visibleDevelopers = filteredDevelopers.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <Container className="pb-14 pt-10">
      <header className="max-w-3xl">
        <p className="eyebrow">People shaping places</p>
        <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">Meet the developers</h1>
        <p className="mt-3 text-sm leading-6 text-muted">Explore developer profiles, discover their approach and browse published projects.</p>
      </header>

      <div className="mt-8 grid gap-3 rounded-2xl border border-line bg-white p-4 sm:grid-cols-[1fr_.55fr_auto]">
        <label className="relative">
          <span className="sr-only">Search developers</span><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input value={search} onChange={event => updateFilter('search', event.target.value)} placeholder="Search developer name or about" className="filter-input pl-9" />
        </label>
        <label>
          <span className="sr-only">Filter developers by city</span>
          <input value={city} onChange={event => updateFilter('city', event.target.value)} placeholder="Filter by city" className="filter-input" />
        </label>
        <Button variant="ghost" onClick={clearFilters}>Clear filters</Button>
      </div>
      {notice && <p role="status" className="mt-5 rounded-xl bg-warning-soft px-4 py-3 text-xs leading-5 text-warning">{notice}</p>}
      <div className="mt-7 flex items-center justify-between gap-3">
        <h2 className="font-display text-lg font-extrabold">{filteredDevelopers.length} developers</h2>
        <span className="text-[10px] text-muted">{previewMode ? 'Sample profiles' : 'Published profiles'}</span>
      </div>

      {loading
        ? <div className="mt-5 grid gap-5 md:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 3 }, (_, index) => <Skeleton key={index} className="h-[350px] rounded-2xl" />)}</div>
        : filteredDevelopers.length
          ? <div className="mt-5 grid gap-5 md:grid-cols-2 lg:grid-cols-3">{visibleDevelopers.map(developer => {
            const cover = getSampleProjectImage(developer.cover_image_url, 1000);
            const href = `/developers/${developer.slug || developer.id}`;
            const initials = developer.name.split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase();
            return <article key={developer.id || developer.slug} className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-soft">
              <Link to={href} className="relative block h-40 bg-soft-gray">
                {cover && <img src={cover} alt={`${developer.name} cover`} className="h-full w-full object-cover" loading="lazy" />}
                {previewMode && <span className="absolute left-3 top-3 rounded-full bg-navy/85 px-3 py-1.5 text-[9px] font-bold text-white">SAMPLE PREVIEW</span>}
              </Link>
              <div className="px-5 pb-5">
                <div className="-mt-8 flex items-end justify-between gap-3">
                  {developer.logo_url
                    ? <img src={developer.logo_url} alt={`${developer.name} logo`} className="h-16 w-16 rounded-2xl border-4 border-white bg-white object-contain shadow-sm" />
                    : <span aria-label={`${developer.name} logo placeholder`} className="flex h-16 w-16 items-center justify-center rounded-2xl border-4 border-white bg-navy font-display text-lg font-extrabold text-gold shadow-sm">{initials}</span>}
                  <span className="mb-1 rounded-full bg-soft-gray px-3 py-1.5 text-[10px] font-bold text-navy">{projectCount(developer)} projects</span>
                </div>
                <h3 className="mt-4 font-display text-xl font-extrabold text-navy"><Link to={href}>{developer.name}</Link></h3>
                {developer.city && <p className="mt-2 flex items-center gap-1 text-xs text-muted"><MapPin size={13} />{developer.city}</p>}
                <p className="mt-3 line-clamp-3 text-xs leading-5 text-muted">{developer.about || 'Developer profile details will be added soon.'}</p>
                <Link to={href} className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-navy">View profile <ArrowUpRight size={14} /></Link>
              </div>
            </article>;
          })}</div>
          : <EmptyState title="No developers found" description="Try a different name or city." actionLabel="Clear search" onAction={clearFilters} />}
      {!loading && <Pagination page={currentPage} pageCount={pageCount} onPageChange={nextPage => updateFilter('page', String(nextPage))} className="mt-8" />}

      <div className="mt-14 rounded-3xl bg-soft-gray p-6 sm:flex sm:items-center sm:justify-between sm:gap-8 sm:p-9">
        <div><p className="eyebrow">Looking for a new home?</p><h2 className="mt-2 font-display text-2xl font-extrabold">Explore current projects</h2><p className="mt-2 text-sm text-muted">Browse published communities and their available configurations.</p></div>
        <Button as={Link} to="/projects" className="mt-5 sm:mt-0">Browse projects <Building2 size={15} /></Button>
      </div>
    </Container>
  );
}
