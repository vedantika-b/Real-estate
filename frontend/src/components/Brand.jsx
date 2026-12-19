import { Link } from 'react-router-dom';
import { House } from 'lucide-react';

export default function Brand({ inverse = false }) {
  return (
    <Link to="/" className="group flex items-center gap-2.5" aria-label="EstateHub home">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gold text-navy shadow-sm transition group-hover:-rotate-3">
        <House size={20} strokeWidth={2.5} />
      </span>
      <span className={`font-display text-[22px] font-extrabold tracking-[-1.2px] ${inverse ? 'text-white' : 'text-navy'}`}>estatehub<span className="text-gold">.</span></span>
    </Link>
  );
}
