import { Link } from 'react-router-dom';
import { ArrowUpRight, Instagram, Linkedin, Twitter } from 'lucide-react';
import Brand from './Brand.jsx';
import { Container } from './ui/index.js';

const groups = [
  { title: 'Explore', links: [['Buy a home', '/buy'], ['Rent a home', '/rent'], ['New projects', '/projects'], ['Developers', '/developers'], ['Popular localities', '/search']] },
  { title: 'For owners', links: [['Post a property', '/sell'], ['Manage listings', '/dashboard'], ['Home services', '/services'], ['Home loans', '/services#loans']] },
  { title: 'EstateHub', links: [['About us', '/'], ['Help centre', '/services'], ['Guides & insights', '/services'], ['Contact', 'mailto:hello@estatehub.in']] },
];

export default function Footer() {
  return (
    <footer className="mt-20 bg-navy text-white">
      <Container className="pb-8 pt-14">
        <div className="grid gap-10 border-b border-white/10 pb-12 md:grid-cols-[1.4fr_2fr]">
          <div className="max-w-sm">
            <Brand inverse />
            <p className="mt-5 text-sm leading-6 text-white/55">A better way to find the place where your next chapter begins.</p>
            <div className="mt-6 flex gap-3">
              {[Instagram, Linkedin, Twitter].map((Icon, index) => <a key={index} href="#social" aria-label={['Instagram', 'LinkedIn', 'Twitter'][index]} className="rounded-full border border-white/15 p-2.5 text-white/70 transition hover:border-gold hover:text-white"><Icon size={16} /></a>)}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
            {groups.map(group => <div key={group.title}><h3 className="text-xs font-bold uppercase tracking-[.15em] text-white/40">{group.title}</h3><ul className="mt-5 space-y-3">{group.links.map(([label, href]) => <li key={label}><Link to={href} className="text-sm text-white/75 transition hover:text-white">{label}</Link></li>)}</ul></div>)}
          </div>
        </div>
        <div className="flex flex-col justify-between gap-3 pt-6 text-xs text-white/40 sm:flex-row">
          <p>© {new Date().getFullYear()} EstateHub. Made for finding home.</p>
          <div className="flex gap-5"><a href="#privacy">Privacy</a><a href="#terms">Terms</a><a href="#sitemap">Sitemap</a><span className="inline-flex items-center gap-1 text-white/60">Made in India <ArrowUpRight size={12} /></span></div>
        </div>
      </Container>
    </footer>
  );
}
