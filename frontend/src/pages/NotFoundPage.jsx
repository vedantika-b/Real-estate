import { Link } from 'react-router-dom';
export default function NotFoundPage() {
  return <div className="mx-auto max-w-xl px-5 py-28 text-center"><p className="font-display text-6xl font-extrabold text-navy">404</p><h1 className="mt-3 font-display text-2xl font-extrabold">Looks like this page moved.</h1><p className="mt-2 text-sm text-muted">Let's get you back to finding your place.</p><Link to="/" className="mt-6 inline-block rounded-full bg-navy px-5 py-3 text-xs font-bold text-white">Back to home</Link></div>;
}
