import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import PropertyCard from './PropertyCard.jsx';
import SectionHeading from './SectionHeading.jsx';
import { Container, EmptyState, Loader } from './ui/index.js';

export default function PropertyShowcase({
  id,
  eyebrow,
  title,
  description,
  properties,
  actionHref = '/search',
  actionLabel = 'Explore homes',
  preview = false,
  surface = false,
  loading = false,
  error = '',
}) {
  return (
    <section id={id} className={`${surface ? 'bg-surface' : ''} py-14 sm:py-16 lg:py-20`}>
      <Container>
        <SectionHeading
          eyebrow={eyebrow}
          title={title}
          action={<Link to={actionHref} className="inline-flex items-center gap-1 text-xs font-bold text-navy">{actionLabel}<ArrowRight size={14} /></Link>}
        >
          {description}
        </SectionHeading>
        {preview && <p className="mb-5 text-xs text-muted">Development preview: sample homes only, not live listings.</p>}
        {error && <p role="alert" className="mb-5 rounded-xl bg-warning-soft px-4 py-3 text-xs text-warning">{error}</p>}
        {loading
          ? <div className="flex justify-center py-10"><Loader label="Loading available homes…" /></div>
          : properties.length
            ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{properties.map(property => <PropertyCard key={property._id} property={property} />)}</div>
            : <EmptyState title="No live homes to show yet" description="Check back soon as approved listings are added to EstateHub." />}
      </Container>
    </section>
  );
}
