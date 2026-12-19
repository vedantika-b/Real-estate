import { ArrowRight, Calculator, FileCheck2, Handshake, Home, KeyRound, Paintbrush, Truck } from 'lucide-react';
import { useState } from 'react';

const services = [
  [KeyRound, 'Home loan guidance', 'Understand your options and take the next step with confidence.'],
  [FileCheck2, 'Legal & documentation', 'Get help with the paperwork that makes a home yours.'],
  [Truck, 'Packers & movers', 'Plan a smoother move from one chapter to the next.'],
  [Paintbrush, 'Interiors & design', 'Make your new space feel like you, from day one.'],
  [Home, 'Property management', 'Thoughtful support for the home you own from afar.'],
  [Handshake, 'Rental agreement help', 'Understand the essentials before signing on the dotted line.'],
];

export default function ServicesPage() {
  const [principal, setPrincipal] = useState(8000000);
  const [rate, setRate] = useState(8.5);
  const [tenure, setTenure] = useState(20);
  const r = rate / 1200;
  const n = tenure * 12;
  const emi = principal * r * (1 + r) ** n / ((1 + r) ** n - 1);
  return <div className="mx-auto max-w-[1180px] px-5 pb-14 pt-10">
    <p className="eyebrow">A little help goes a long way</p><h1 className="mt-3 max-w-2xl font-display text-4xl font-extrabold tracking-[-1.4px] sm:text-5xl">The home journey,<br />with a hand to hold.</h1><p className="mt-4 max-w-lg text-sm leading-6 text-muted">From figuring out your finances to settling in, find support for the steps around finding a home.</p>
    <section id="loans" className="mt-10 grid gap-8 rounded-3xl bg-secondary p-6 sm:p-9 md:grid-cols-2 md:items-center"><div><span className="inline-flex rounded-xl bg-white p-3 text-navy"><Calculator size={23} /></span><h2 className="mt-4 font-display text-2xl font-extrabold">Home loan EMI calculator</h2><p className="mt-2 text-sm leading-6 text-muted">A helpful estimate to start planning. Actual lender rates and terms may vary.</p><div className="mt-5 space-y-2 text-xs text-muted"><label className="flex justify-between"><span>Loan amount</span><strong className="text-navy">₹{(principal / 100000).toFixed(0)} Lac</strong></label><input type="range" min="1000000" max="30000000" step="500000" value={principal} onChange={event => setPrincipal(Number(event.target.value))} className="w-full accent-gold" /><label className="mt-4 flex justify-between"><span>Interest rate</span><strong className="text-navy">{rate}% p.a.</strong></label><input type="range" min="6" max="15" step="0.1" value={rate} onChange={event => setRate(Number(event.target.value))} className="w-full accent-gold" /><label className="mt-4 flex justify-between"><span>Tenure</span><strong className="text-navy">{tenure} years</strong></label><input type="range" min="5" max="30" value={tenure} onChange={event => setTenure(Number(event.target.value))} className="w-full accent-gold" /></div></div><div id="calculator" className="rounded-2xl bg-white p-6 sm:p-8"><p className="text-xs font-semibold text-muted">Estimated monthly EMI</p><p className="mt-2 font-display text-4xl font-extrabold">₹{Math.round(emi).toLocaleString('en-IN')}</p><div className="my-5 border-t border-line" /><p className="text-xs text-muted">Principal amount</p><p className="mt-1 text-sm font-bold">₹{principal.toLocaleString('en-IN')}</p><p className="mt-4 text-xs leading-5 text-muted">This calculator is an estimate, not a loan offer or financial advice.</p></div></section>
    <section id="guides" className="mt-14"><p className="eyebrow">HERE FOR THE WHOLE JOURNEY</p><h2 className="mt-2 font-display text-2xl font-extrabold">Services for the big and little things</h2><div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{services.map(([Icon, title, text]) => <article key={title} className="rounded-2xl border border-line bg-white p-5 transition hover:-translate-y-1 hover:shadow-soft"><span className="inline-flex rounded-xl bg-gold/10 p-3 text-navy"><Icon size={20} /></span><h3 className="mt-4 font-display text-base font-extrabold">{title}</h3><p className="mt-2 min-h-10 text-xs leading-5 text-muted">{text}</p><span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-muted">Coming soon <ArrowRight size={13} /></span></article>)}</div></section>
    <p className="mt-8 text-center text-[10px] text-muted">EstateHub is not a lender or legal adviser. Services are being introduced in phases.</p>
  </div>;
}
