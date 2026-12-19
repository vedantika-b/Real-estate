import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeftRight, ArrowUpRight, Bath, BedDouble, Heart, MapPin, Maximize2 } from 'lucide-react';
import { formatPrice } from '../data/properties.js';
import { Badge, Button, Card } from './ui/index.js';
import { getComparedPropertyIds, toggleComparedProperty } from '../lib/propertyCompare.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function PropertyCard({ property, compact = false, showCompare = false }) {
  const { favoriteIds, toggleFavorite } = useAuth();
  const saved = favoriteIds.includes(property._id);
  const [compared, setCompared] = useState(() => getComparedPropertyIds().includes(property._id));
  const [actionNotice, setActionNotice] = useState('');

  useEffect(() => {
    function syncCompared() {
      setCompared(getComparedPropertyIds().includes(property._id));
    }
    window.addEventListener('estatehub:compare-updated', syncCompared);
    return () => window.removeEventListener('estatehub:compare-updated', syncCompared);
  }, [property._id]);

  async function toggleSaved(event) {
    event.preventDefault();
    try {
      const result = await toggleFavorite(property._id);
      setActionNotice(result.localOnly ? 'Saved on this device only. Sign in to sync live homes to your account.' : '');
    } catch (error) {
      setActionNotice(error.message || 'Could not save this home.');
    }
  }

  function toggleCompared() {
    try {
      const next = toggleComparedProperty(property._id);
      setCompared(next.includes(property._id));
      setActionNotice('');
    } catch (error) {
      setActionNotice(error.message);
    }
  }

  return (
    <Card as="article" className={`property-card group overflow-hidden ${compact ? 'flex' : ''}`}>
      <Link to={`/property/${property._id}`} className={`relative block overflow-hidden bg-secondary ${compact ? 'h-48 w-[38%] shrink-0 sm:h-56' : 'h-[230px]'}`}>
        <img src={property.image || property.images?.[0]?.url || 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1200&q=85'} alt={property.title} className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]" loading="lazy" />
        <Badge variant={property.status === 'Pending' ? 'warning' : 'neutral'} size="xs" className="absolute left-3 top-3 bg-white/95 shadow-sm">{property.tag || (property.status ? property.status.toUpperCase() : 'SAMPLE')}</Badge>
      </Link>
      <div className={`p-4 ${compact ? 'flex-1 sm:p-5' : ''}`}>
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="font-display text-xl font-extrabold tracking-tight text-navy">{property.priceLabel || formatPrice(property.price, property.purpose)}</p>
            <h3 className="mt-1 font-display text-sm font-bold text-navy">{property.title}</h3>
          </div>
          <div className="flex shrink-0 gap-1.5">
            <Button variant={saved ? 'primary' : 'secondary'} size="icon" onClick={toggleSaved} aria-label={saved ? 'Remove from saved properties' : 'Save property'} title={saved ? 'Saved property' : 'Save property'} className="h-9 w-9">
              <Heart size={16} fill={saved ? 'currentColor' : 'none'} />
            </Button>
            {showCompare && <Button variant={compared ? 'primary' : 'secondary'} size="icon" onClick={toggleCompared} aria-label={compared ? 'Remove property from comparison' : 'Add property to comparison'} aria-pressed={compared} title="Compare properties" className="h-9 w-9">
              <ArrowLeftRight size={16} />
            </Button>}
          </div>
        </div>
        <p className="mt-1.5 flex items-center gap-1 text-xs text-muted"><MapPin size={13} className="text-navy" />{property.locality}</p>
        <div className="my-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-y border-line py-3 text-[11px] font-medium text-muted">
          {property.bhk && <span className="flex items-center gap-1"><BedDouble size={14} />{property.bhk} BHK</span>}
          <span className="flex items-center gap-1"><Maximize2 size={13} />{property.area.toLocaleString('en-IN')} sq.ft.</span>
          {property.bathrooms && <span className="flex items-center gap-1"><Bath size={14} />{property.bathrooms} bath</span>}
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-[11px] text-muted">{property.furnishing}</span>
          <Link to={`/property/${property._id}`} className="inline-flex items-center gap-1 text-xs font-bold text-navy hover:gap-2">View home <ArrowUpRight size={14} /></Link>
        </div>
        {actionNotice && <p role="status" className="mt-2 text-[10px] text-warning">{actionNotice}</p>}
      </div>
    </Card>
  );
}
