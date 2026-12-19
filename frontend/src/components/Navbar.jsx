import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import Brand from './Brand.jsx';
import { Button, Container } from './ui/index.js';
import { useAuth } from '../context/AuthContext.jsx';
import { getDashboardPath, signOut } from '../services/auth.js';

const links = [
  ['Buy', '/buy'],
  ['Rent', '/rent'],
  ['Commercial', '/search?purpose=Buy&category=Commercial'],
  ['Projects', '/projects'],
  ['Developers', '/developers'],
  ['Services', '/services'],
  ['Demo', '/demo'],
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const { user, role, loading } = useAuth();

  async function handleSignOut() {
    try {
      await signOut();
      setOpen(false);
      setError('');
    } catch (signOutError) {
      setError(signOutError.message);
    }
  }

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-navy text-white shadow-soft">
      <Container className="flex h-[76px] items-center justify-between">
        <Brand inverse />
        <nav className="hidden items-center gap-8 md:flex" aria-label="Main navigation">
          {links.map(([label, href]) => (
            <NavLink key={label} to={href} className={({ isActive }) => `nav-link ${isActive && label !== 'Home loans' ? 'active-nav-link' : ''}`}>{label}</NavLink>
          ))}
        </nav>
        <div className="hidden items-center gap-5 md:flex">
          {!loading && user
            ? <><Button as={Link} to={getDashboardPath(role)} variant="ghost" size="sm" className="!text-white hover:!bg-white/10 hover:!text-gold">My account</Button><button onClick={handleSignOut} className="text-xs font-bold text-white/75 hover:text-gold">Sign out</button></>
            : <><Button as={Link} to="/login" variant="ghost" size="sm" className="!text-white hover:!bg-white/10 hover:!text-gold">Log in</Button><Button as={Link} to="/login?mode=register" variant="secondary" size="sm">Create account</Button></>}
          <Button as={Link} to="/sell" variant="primary" size="md">Post property <span className="ml-1 text-[10px] text-navy">FREE</span></Button>
        </div>
        <button className="rounded-lg p-2 text-white md:hidden" onClick={() => setOpen(!open)} aria-label={open ? 'Close menu' : 'Open menu'}>
          {open ? <X size={23} /> : <Menu size={23} />}
        </button>
      </Container>
      {open && <div className="border-t border-white/10 bg-navy px-5 pb-5 pt-3 md:hidden">
        <nav className="flex flex-col" aria-label="Mobile navigation">
          {links.map(([label, href]) => <Link key={label} to={href} onClick={() => setOpen(false)} className="border-b border-white/10 py-3 text-sm font-semibold text-white/85 transition hover:text-gold">{label}</Link>)}
          <div className="flex flex-wrap gap-3 pt-4">{!loading && user ? <><Button as={Link} to={getDashboardPath(role)} onClick={() => setOpen(false)} variant="ghost" size="sm" className="!text-white hover:!bg-white/10 hover:!text-gold">My account</Button><button onClick={handleSignOut} className="px-2 text-xs font-bold text-white/75 hover:text-gold">Sign out</button></> : <><Button as={Link} to="/login" onClick={() => setOpen(false)} variant="ghost" size="sm" className="!text-white hover:!bg-white/10 hover:!text-gold">Log in</Button><Button as={Link} to="/login?mode=register" onClick={() => setOpen(false)} variant="secondary" size="sm">Create account</Button></>}<Button as={Link} to="/sell" onClick={() => setOpen(false)} variant="primary" size="sm">Post property</Button></div>
        </nav>
      </div>}
      {error && <p role="alert" className="border-t border-white/10 px-5 py-2 text-xs text-gold">{error}</p>}
    </header>
  );
}
