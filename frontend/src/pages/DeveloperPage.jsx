import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, Building2, Mail, MapPin, Phone } from 'lucide-react';
import { Button, Container, Skeleton } from '../components/ui/index.js';
import { sampleDevelopers, sampleProjects, getSampleProjectImage, formatProjectStatus } from '../data/projects.js';
import { isSupabaseConfigured } from '../lib/supabase.js';
import { getDeveloper, listProjects } from '../services/marketplace.js';
import { formatPrice } from '../data/properties.js';

function getProjectHref(project) {
  return `/projects/${project.slug || project._id || project.id}`;
}

function getProjectPrice(project) {
  if (project.price) return project.price;
  if (project.price_from == null) return 'Price on request';
  return `${formatPrice(Number(project.price_from))}${project.price_to ? ` – ${formatPrice(Number(project.price_to))}` : ' onwards'}`;
}

export default function DeveloperPage() {
  const { id } = useParams();
  const [developer, setDeveloper] = useState(null);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const isSample = Boolean(developer?.sample || String(developer?.id).startsWith('sample-'));

  useEffect(() => {
    let active = true;
    const sample = sampleDevelopers.find(item => item.slug === id || item.id === id);
    if (sample && !isSupabaseConfigured) {
      setDeveloper(sample);
      setProjects(sampleProjects.filter(project => project.developerSlug === sample.slug));
      setError('');
      setLoading(false);
      return () => { active = false; };
    }
    if (!isSupabaseConfigured) {
      setDeveloper(null);
      setProjects([]);
      setError('Supabase is not configured. Only listed sample previews are available.');
      setLoading(false);
      return () => { active = false; };
    }

    setLoading(true);
    Promise.all([getDeveloper(id), listProjects()]).then(([record, projectRecords]) => {
      if (!active) return;
      setDeveloper(record);
      const related = record
        ? projectRecords.filter(project => project.developer_id === record.id || project.developer_name === record.name || project.builder === record.name)
        : [];
      setProjects(related);
      setError(record ? '' : 'This developer profile is not available or has not been published.');
    }).catch(loadError => {
      if (active) setError(loadError.message);
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [id]);

  const cover = useMemo(() => getSampleProjectImage(developer?.cover_image_url || '', 1600), [developer]);
  const initials = developer?.name.split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase() || '';

  if (loading) return <Container className="py-12"><Skeleton className="h-72 rounded-3xl" /><Skeleton className="mt-8 h-44 rounded-2xl" /></Container>;
  if (!developer) return (
    <Container className="py-24 text-center">
      <h1 className="font-display text-2xl font-extrabold">Developer unavailable</h1>
      {error && <p role="status" className="mt-3 text-sm text-muted">{error}</p>}
      <Link to="/developers" className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-navy"><ArrowLeft size={15} />Back to developers</Link>
    </Container>
  );

  return (
    <Container className="pb-14 pt-8">
      <Link to="/developers" className="mb-5 inline-flex items-center gap-2 text-xs font-bold text-muted hover:text-navy"><ArrowLeft size={15} />All developers</Link>
      <section className="relative overflow-hidden rounded-3xl bg-navy">
        {cover && <img src={cover} alt={`${developer.name} cover`} className="absolute inset-0 h-full w-full object-cover opacity-35" />}
        <div className="relative flex min-h-64 flex-wrap items-end gap-5 bg-gradient-to-t from-navy via-navy/70 to-transparent p-6 text-white sm:min-h-80 sm:p-10">
          {developer.logo_url
            ? <img src={developer.logo_url} alt={`${developer.name} logo`} className="h-20 w-20 rounded-2xl border-4 border-white bg-white object-contain p-1 shadow-soft sm:h-24 sm:w-24" />
            : <span className="flex h-20 w-20 items-center justify-center rounded-2xl border-4 border-white bg-navy font-display text-2xl font-extrabold text-gold shadow-soft sm:h-24 sm:w-24">{initials}</span>}
          <div className="min-w-[220px] flex-1">
            {isSample && <span className="rounded-full bg-white/15 px-3 py-1 text-[9px] font-bold uppercase tracking-widest">Sample preview</span>}
            <h1 className="mt-2 font-display text-3xl font-extrabold sm:text-4xl">{developer.name}</h1>
            {developer.city && <p className="mt-2 flex items-center gap-1 text-sm text-white/80"><MapPin size={14} />{developer.city}</p>}
          </div>
          <p className="rounded-full bg-white/15 px-4 py-2 text-xs font-bold">{projects.length} {projects.length === 1 ? 'project' : 'projects'}</p>
        </div>
      </section>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_320px]">
        <main>
          <section>
            <h2 className="font-display text-xl font-extrabold">About {developer.name}</h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-7 text-muted">{developer.about || 'This developer has not added an about section yet.'}</p>
          </section>

          <section className="mt-10">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <div><p className="eyebrow">Portfolio</p><h2 className="mt-2 font-display text-2xl font-extrabold">Projects by {developer.name}</h2></div>
              <Link to="/projects" className="text-xs font-bold text-navy">Browse all projects <ArrowUpRight size={14} className="inline" /></Link>
            </div>
            {projects.length
              ? <div className="grid gap-5 sm:grid-cols-2">{projects.map(project => {
                const image = project.image || project.images?.[0]?.url || project.images?.[0];
                return <article key={project.id || project._id || project.slug} className="overflow-hidden rounded-2xl border border-line bg-white">
                  <Link to={getProjectHref(project)} className="relative block h-48 bg-soft-gray">
                    {image && <img src={getSampleProjectImage(image, 900)} alt={`${project.name} project`} className="h-full w-full object-cover" loading="lazy" />}
                    {isSample && <span className="absolute left-3 top-3 rounded-full bg-navy/85 px-3 py-1.5 text-[9px] font-bold text-white">SAMPLE PREVIEW</span>}
                  </Link>
                  <div className="p-4">
                    <p className="text-[9px] font-bold uppercase tracking-widest text-navy">{project.statusLabel || formatProjectStatus(project.status)}</p>
                    <h3 className="mt-2 font-display text-lg font-extrabold text-navy"><Link to={getProjectHref(project)}>{project.name}</Link></h3>
                    <p className="mt-1 flex items-center gap-1 text-xs text-muted"><MapPin size={12} />{project.location || [project.locality, project.city].filter(Boolean).join(', ')}</p>
                    <p className="mt-3 text-sm font-bold">{getProjectPrice(project)}</p>
                    <p className="mt-1 text-[10px] text-muted">{project.configuration || (project.configurations || []).join(', ')}</p>
                  </div>
                </article>;
              })}</div>
              : <div className="rounded-2xl border border-dashed border-line p-8 text-center"><Building2 size={22} className="mx-auto text-navy" /><p className="mt-3 text-sm font-bold">No published projects yet</p><p className="mt-1 text-xs text-muted">Check back for this developer’s upcoming communities.</p></div>}
          </section>
        </main>

        <aside className="h-fit rounded-2xl border border-line bg-white p-5 shadow-sm lg:sticky lg:top-24">
          <h2 className="font-display text-lg font-extrabold">Contact information</h2>
          <p className="mt-2 text-xs leading-5 text-muted">Use the verified contact options provided on this developer profile.</p>
          {developer.contact_email
            ? <a href={`mailto:${developer.contact_email}`} className="mt-5 flex items-center gap-2 text-sm font-semibold text-navy"><Mail size={15} />{developer.contact_email}</a>
            : <p className="mt-5 text-xs text-muted">Email contact not provided.</p>}
          {developer.contact_phone
            ? <a href={`tel:${developer.contact_phone}`} className="mt-3 flex items-center gap-2 text-sm font-semibold text-navy"><Phone size={15} />{developer.contact_phone}</a>
            : <p className="mt-3 text-xs text-muted">Phone contact not provided.</p>}
          {developer.website
            ? <a href={developer.website} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-navy">Visit website <ArrowUpRight size={14} /></a>
            : <p className="mt-4 text-xs text-muted">Website not provided.</p>}
          <Button as={Link} to="/projects" variant="secondary" className="mt-6 w-full">Explore all projects</Button>
        </aside>
      </div>
    </Container>
  );
}
