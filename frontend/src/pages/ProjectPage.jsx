import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, Building2, CalendarDays, Check, MapPin, ShieldCheck } from 'lucide-react';
import { Button, Container, Input } from '../components/ui/index.js';
import { sampleProjects, sampleDevelopers, getSampleProjectImage, formatProjectStatus } from '../data/projects.js';
import { formatPrice } from '../data/properties.js';
import { isSupabaseConfigured } from '../lib/supabase.js';
import { createProjectEnquiry, getProject } from '../services/marketplace.js';

function getProjectImages(project) {
  const projectImages = Array.isArray(project?.images) ? project.images : [];
  return projectImages.map(image => typeof image === 'string' ? image : image?.url).filter(Boolean);
}

function formatPriceRange(project) {
  if (project.price) return project.price;
  if (project.price_from == null) return 'Price on request';
  const start = formatPrice(Number(project.price_from));
  const end = project.price_to == null ? null : formatPrice(Number(project.price_to));
  return `${start}${end ? ` – ${end}` : ' onwards'}`;
}

export default function ProjectPage() {
  const { id } = useParams();
  const [project, setProject] = useState(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const images = useMemo(() => getProjectImages(project), [project]);
  const isSample = Boolean(project?.sample || String(project?._id || project?.id).startsWith('sample-'));

  useEffect(() => {
    let active = true;
    const sample = sampleProjects.find(item => item.slug === id || item.id === id) || null;
    if (sample && !isSupabaseConfigured) {
      setProject(sample);
      setError('');
      return () => { active = false; };
    }
    if (!isSupabaseConfigured) {
      setProject(null);
      setError('Supabase is not configured. Only listed sample previews are available.');
      return () => { active = false; };
    }
    getProject(id).then(record => {
      if (!active) return;
      setProject(record);
      setError(record ? '' : 'This project is not available or has not been published.');
    }).catch(loadError => {
      if (active) setError(loadError.message);
    });
    return () => { active = false; };
  }, [id]);

  const developer = project?.developer || sampleDevelopers.find(item => item.slug === project?.developerSlug || item.name === project?.developer_name) || null;
  const location = project?.location || [project?.locality, project?.city].filter(Boolean).join(', ');
  const statusLabel = project?.statusLabel || formatProjectStatus(project?.status);
  const possessionDate = project?.possession_date
    ? new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric' }).format(new Date(project.possession_date))
    : '';
  const contactAvailable = Boolean(project && !isSample && project.is_published);

  async function submitEnquiry(event) {
    event.preventDefault();
    if (!contactAvailable) {
      setError('Enquiries are available on live, published projects only.');
      return;
    }
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    setError('');
    setSubmitting(true);
    try {
      await createProjectEnquiry({
        projectId: project.id || project._id,
        name: form.get('name'),
        phone: form.get('phone'),
        interest: form.get('interest'),
      });
      setNotice('Your enquiry has been sent to the project team.');
      formElement.reset();
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (!project) return (
    <Container className="py-24 text-center">
      <h1 className="font-display text-2xl font-extrabold">Project unavailable</h1>
      {error && <p role="status" className="mt-3 text-sm text-muted">{error}</p>}
      <Link to="/projects" className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-navy"><ArrowLeft size={15} />Back to projects</Link>
    </Container>
  );

  const primaryImage = images[0] ? getSampleProjectImage(images[0], 1500) : '';
  const secondaryImages = images.slice(1, 3).map(image => getSampleProjectImage(image, 900));
  const configurations = project.configurations || [];
  const amenities = project.amenities || [];

  return (
    <Container className="pb-14 pt-8">
      <Link to="/projects" className="mb-5 inline-flex items-center gap-2 text-xs font-bold text-muted hover:text-navy"><ArrowLeft size={15} />Back to projects</Link>
      <div className="grid gap-2 overflow-hidden rounded-2xl sm:h-[430px] sm:grid-cols-[1.4fr_.8fr] sm:grid-rows-2">
        {primaryImage
          ? <img src={primaryImage} alt={`${project.name} community`} className="h-[280px] w-full object-cover sm:row-span-2 sm:h-full" />
          : <div className="flex h-[280px] items-center justify-center bg-soft-gray text-sm text-muted sm:row-span-2 sm:h-full">Project images have not been added.</div>}
        {secondaryImages[0] ? <img src={secondaryImages[0]} alt={`${project.name} amenities`} className="hidden h-full w-full object-cover sm:block" /> : <div className="hidden items-center justify-center bg-soft-gray text-xs text-muted sm:flex">No additional project images</div>}
        {secondaryImages[1] ? <img src={secondaryImages[1]} alt={`${project.name} residences`} className="hidden h-full w-full object-cover sm:block" /> : <div className="hidden items-center justify-center bg-soft-gray text-xs text-muted sm:flex">Project gallery preview</div>}
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_350px]">
        <main>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <span className="rounded-full bg-gold/15 px-3 py-1 text-[9px] font-extrabold uppercase tracking-widest text-navy">{statusLabel}</span>
              {isSample && <span className="ml-2 rounded-full bg-soft-gray px-3 py-1 text-[9px] font-extrabold uppercase tracking-widest text-muted">Sample preview</span>}
              <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">{project.name}</h1>
              <p className="mt-2 flex items-center gap-1 text-sm text-muted"><MapPin size={15} className="text-navy" />{location}</p>
            </div>
            <div className="text-left sm:text-right"><p className="text-[10px] font-bold uppercase tracking-widest text-muted">PRICE RANGE</p><p className="mt-1 font-display text-xl font-extrabold text-navy">{formatPriceRange(project)}</p></div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-line p-4"><Building2 size={17} className="text-navy" /><p className="mt-3 text-[10px] font-semibold text-muted">Configurations</p><p className="mt-1 text-xs font-bold">{configurations.join(', ') || 'On request'}</p></div>
            <div className="rounded-xl border border-line p-4"><CalendarDays size={17} className="text-navy" /><p className="mt-3 text-[10px] font-semibold text-muted">Possession</p><p className="mt-1 text-xs font-bold">{possessionDate || 'Not announced'}</p></div>
            <div className="col-span-2 rounded-xl border border-line p-4 sm:col-span-1"><MapPin size={17} className="text-navy" /><p className="mt-3 text-[10px] font-semibold text-muted">Neighbourhood</p><p className="mt-1 text-xs font-bold">{project.locality || project.city || 'Location details coming soon'}</p></div>
          </div>

          <section className="mt-8">
            <h2 className="font-display text-xl font-extrabold">About this project</h2>
            <p className="mt-3 text-sm leading-7 text-muted">{project.description || 'The developer has not added a project description yet.'}</p>
          </section>
          <section className="mt-8">
            <h2 className="font-display text-xl font-extrabold">Configurations and BHK options</h2>
            {configurations.length
              ? <div className="mt-4 flex flex-wrap gap-2">{configurations.map(configuration => <span key={configuration} className="rounded-full border border-line bg-white px-4 py-2 text-xs font-semibold text-navy">{configuration}</span>)}</div>
              : <p className="mt-3 text-sm text-muted">Configurations are available on enquiry.</p>}
          </section>
          <section className="mt-8">
            <h2 className="font-display text-xl font-extrabold">Project amenities</h2>
            {amenities.length
              ? <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">{amenities.map(amenity => <span key={amenity} className="flex items-center gap-2 text-xs text-muted"><Check size={14} className="text-navy" />{amenity}</span>)}</div>
              : <p className="mt-3 text-sm text-muted">Amenities have not been listed yet.</p>}
          </section>
          <section className="mt-8 rounded-2xl bg-soft-gray p-5">
            <h2 className="font-display text-lg font-extrabold">Project location</h2>
            <p className="mt-2 text-sm text-muted">{location}</p>
            <div className="mt-4 flex h-44 items-center justify-center rounded-xl border border-dashed border-line bg-white text-center">
              <div><MapPin size={23} className="mx-auto text-navy" /><p className="mt-2 text-xs font-bold">{location}</p><p className="mt-1 text-[10px] text-muted">Interactive map integration is not configured.</p></div>
            </div>
          </section>
        </main>

        <aside className="h-fit rounded-2xl border border-line bg-white p-5 shadow-soft lg:sticky lg:top-24">
          <h2 className="font-display text-lg font-extrabold">Developer</h2>
          {developer
            ? <Link to={`/developers/${developer.slug || developer.id}`} className="mt-4 flex items-center gap-3 rounded-xl bg-soft-gray/60 p-3 hover:bg-soft-gray">
              {developer.logo_url
                ? <img src={developer.logo_url} alt={`${developer.name} logo`} className="h-12 w-12 rounded-xl bg-white object-contain p-1" />
                : <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-navy font-display font-extrabold text-gold">{developer.name.split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase()}</span>}
              <span><span className="block text-sm font-bold text-navy">{developer.name || project.builder}</span><span className="mt-1 block text-[10px] text-muted">View developer profile</span></span>
            </Link>
            : <p className="mt-3 text-sm text-muted">{project.builder || project.developer_name || 'Developer information not available'}</p>}
          {developer?.contact_email && <a href={`mailto:${developer.contact_email}`} className="mt-3 block text-xs font-semibold text-navy">{developer.contact_email}</a>}
          {developer?.contact_phone && <a href={`tel:${developer.contact_phone}`} className="mt-2 block text-xs font-semibold text-navy">{developer.contact_phone}</a>}
          {developer?.website && <a href={developer.website} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-navy">Developer website <ArrowUpRight size={13} /></a>}
          <div className="my-5 border-t border-line" />
          <p className="text-xs leading-5 text-muted">Ask the project team about pricing, available configurations and possession details.</p>
          <form onSubmit={submitEnquiry} className="mt-4 space-y-3">
            <Input label="Your name" name="name" required minLength="2" placeholder="Enter your name" />
            <Input label="Phone number" name="phone" type="tel" required pattern="[0-9+() -]{8,18}" placeholder="Enter phone number" />
            <select name="interest" className="filter-input"><option value="">Configuration of interest</option>{configurations.map(configuration => <option key={configuration}>{configuration}</option>)}</select>
            <Button type="submit" className="w-full" disabled={!contactAvailable || submitting}>{submitting ? 'Sending…' : 'Send project enquiry'}</Button>
          </form>
          {isSample && <p className="mt-3 rounded-lg bg-gold/10 p-3 text-xs leading-5 text-navy">This is a sample preview. Enquiries are enabled for live, published projects only.</p>}
          {error && <p role="alert" className="mt-3 rounded-lg bg-danger-soft p-3 text-xs text-danger">{error}</p>}
          {notice && <p role="status" className="mt-3 rounded-lg bg-success-soft p-3 text-xs text-success">{notice}</p>}
          <p className="mt-4 flex items-center gap-2 text-[10px] text-muted"><ShieldCheck size={14} />Your contact details are sent only with this enquiry.</p>
        </aside>
      </div>
    </Container>
  );
}
