import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Building2,
  Heart,
  House,
  KeyRound,
  Search,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import { Button, Container } from '../components/ui/index.js';

const tourSteps = [
  {
    title: 'Find a place that fits',
    eyebrow: '01 · DISCOVER',
    description: 'Search homes for sale or rent by city, locality, property type, bedrooms, and budget. Listing results come from your connected EstateHub database.',
    action: 'Explore homes',
    href: '/buy',
    icon: Search,
    detail: 'Start with Buy or Rent, then narrow your search with filters.',
  },
  {
    title: 'Explore every detail',
    eyebrow: '02 · GET TO KNOW IT',
    description: 'Open a listing to review its photos, price, area, amenities, location, and seller contact options. You can enquire or request a site visit where the listing supports it.',
    action: 'Browse listings',
    href: '/search',
    icon: House,
    detail: 'Property pages bring the important information together.',
  },
  {
    title: 'Keep your shortlist close',
    eyebrow: '03 · SAVE & FOLLOW UP',
    description: 'Create a buyer account to save favourites, searches, recently viewed homes, and enquiry history in your dashboard.',
    action: 'Create buyer account',
    href: '/login?mode=register',
    icon: Heart,
    detail: 'Your saved activity is tied to your signed-in account.',
  },
  {
    title: 'List your property',
    eyebrow: '04 · POST A PROPERTY',
    description: 'Sign in as a seller or agent to add property details, upload photos, save a draft, and submit the listing for review.',
    action: 'Start a listing',
    href: '/sell',
    icon: Building2,
    detail: 'New listings are submitted for review; owners cannot approve or publish their own listing.',
  },
  {
    title: 'Review listings securely',
    eyebrow: '05 · ADMIN REVIEW',
    description: 'Authorized administrators can review submissions and manage publication. Admin access is restricted to provisioned accounts; there is no public admin signup.',
    action: 'Admin sign in',
    href: '/admin/login',
    icon: ShieldCheck,
    detail: 'Database policies enforce admin permissions beyond the page interface.',
  },
];

export default function TourPage() {
  const [activeStep, setActiveStep] = useState(0);
  const step = tourSteps[activeStep];
  const StepIcon = step.icon;

  function moveStep(direction) {
    setActiveStep(current => Math.min(tourSteps.length - 1, Math.max(0, current + direction)));
  }

  return (
    <div className="pb-16">
      <section className="overflow-hidden bg-navy py-14 text-white sm:py-20">
        <Container className="grid gap-10 lg:grid-cols-[1.05fr_.95fr] lg:items-center">
          <div>
            <p className="eyebrow text-gold">ESTATEHUB · GUIDED TOUR</p>
            <h1 className="mt-4 max-w-2xl font-display text-4xl font-extrabold leading-tight sm:text-5xl">
              A quick tour of your next move.
            </h1>
            <p className="mt-5 max-w-xl text-sm leading-7 text-white/75 sm:text-base">
              See how buyers discover homes, how owners submit a listing, and how EstateHub keeps review access protected.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button as="a" href="#tour-steps" variant="primary" size="lg" rightIcon={<ArrowRight size={17} />}>Start the tour</Button>
              <Button as={Link} to="/login?mode=register" variant="outline" size="lg" className="border-white/30 bg-transparent text-white hover:bg-white/10">Create an account</Button>
            </div>
            <p className="mt-5 text-xs text-white/55">A short product walkthrough. No demo listings or test credentials are used.</p>
          </div>
          <div className="relative mx-auto w-full max-w-lg">
            <div className="absolute -right-8 -top-8 h-40 w-40 rounded-full bg-gold/15 blur-3xl" />
            <div className="relative rounded-[28px] border border-white/10 bg-white/[0.07] p-5 shadow-popover sm:p-7">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div className="flex items-center gap-3">
                  <span className="rounded-xl bg-gold p-2.5 text-navy"><StepIcon size={20} /></span>
                  <div><p className="text-[10px] font-bold uppercase tracking-[.16em] text-gold">{step.eyebrow}</p><p className="mt-1 text-sm font-bold text-white">{step.title}</p></div>
                </div>
                <span className="text-xs font-semibold text-white/60">{String(activeStep + 1).padStart(2, '0')} / {String(tourSteps.length).padStart(2, '0')}</span>
              </div>
              <div className="mt-6 rounded-2xl bg-white p-5 text-charcoal">
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted">How it works</p>
                <p className="mt-2 font-display text-lg font-extrabold text-navy">{step.detail}</p>
                <div className="mt-5 space-y-3">
                  {[0, 1, 2].map((item) => (
                    <div key={item} className="flex items-center gap-3 rounded-xl border border-line p-3">
                      <span className="grid h-9 w-9 place-items-center rounded-lg bg-surface text-navy">
                        {item === 0 ? <UserRound size={17} /> : item === 1 ? <KeyRound size={17} /> : <BadgeCheck size={17} />}
                      </span>
                      <span className="h-2 flex-1 rounded-full bg-secondary" />
                      <span className="h-2 w-10 rounded-full bg-gold/50" />
                    </div>
                  ))}
                </div>
                <div className="mt-5 flex items-center justify-between border-t border-line pt-4">
                  <span className="text-xs font-semibold text-muted">Tour step {activeStep + 1}</span>
                  <div className="flex gap-1.5" aria-label="Tour progress">
                    {tourSteps.map((item, index) => <span key={item.eyebrow} className={`h-1.5 w-6 rounded-full ${index === activeStep ? 'bg-gold' : 'bg-secondary'}`} />)}
                  </div>
                </div>
              </div>
              <p className="mt-4 text-center text-[10px] text-white/50">Illustrative interface preview · not a live listing</p>
            </div>
          </div>
        </Container>
      </section>

      <section id="tour-steps" className="scroll-mt-24 py-14 sm:py-20">
        <Container>
          <div className="mx-auto max-w-2xl text-center">
            <p className="eyebrow">HOW ESTATEHUB WORKS</p>
            <h2 className="mt-2 font-display text-3xl font-extrabold text-navy sm:text-4xl">Your journey, one clear step at a time</h2>
            <p className="mt-3 text-sm leading-6 text-muted">Choose a step below to explore the workflow and open the relevant part of the marketplace.</p>
          </div>

          <div className="mx-auto mt-10 grid max-w-5xl gap-8 lg:grid-cols-[.8fr_1.2fr]">
            <nav aria-label="Guided tour steps" className="space-y-2">
              {tourSteps.map((item, index) => {
                const Icon = item.icon;
                const selected = index === activeStep;
                return (
                  <button
                    key={item.eyebrow}
                    type="button"
                    onClick={() => setActiveStep(index)}
                    aria-current={selected ? 'step' : undefined}
                    className={`flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition ${selected ? 'border-navy bg-white shadow-soft' : 'border-transparent hover:border-line hover:bg-white/70'}`}
                  >
                    <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${selected ? 'bg-navy text-gold' : 'bg-secondary text-navy'}`}><Icon size={19} /></span>
                    <span className="min-w-0"><span className="block text-[10px] font-bold uppercase tracking-wider text-muted">{item.eyebrow}</span><span className={`mt-1 block text-sm font-extrabold ${selected ? 'text-navy' : 'text-charcoal'}`}>{item.title}</span></span>
                    <ArrowRight size={16} className={`ml-auto shrink-0 ${selected ? 'text-gold' : 'text-muted'}`} />
                  </button>
                );
              })}
            </nav>

            <article className="flex min-h-[330px] flex-col rounded-[28px] border border-line bg-white p-6 shadow-soft sm:p-9">
              <div className="flex items-center gap-3">
                <span className="rounded-xl bg-gold/15 p-3 text-navy"><StepIcon size={21} /></span>
                <p className="eyebrow">{step.eyebrow}</p>
              </div>
              <h3 className="mt-6 font-display text-2xl font-extrabold text-navy sm:text-3xl">{step.title}</h3>
              <p className="mt-4 max-w-xl text-sm leading-7 text-muted">{step.description}</p>
              <div className="mt-auto flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
                <div className="flex gap-2">
                  <Button variant="secondary" size="sm" onClick={() => moveStep(-1)} disabled={activeStep === 0} leftIcon={<ArrowLeft size={15} />}>Previous</Button>
                  <Button variant="secondary" size="sm" onClick={() => moveStep(1)} disabled={activeStep === tourSteps.length - 1} rightIcon={<ArrowRight size={15} />}>Next</Button>
                </div>
                <Button as={Link} to={step.href} variant="primary" rightIcon={<ArrowRight size={16} />}>{step.action}</Button>
              </div>
            </article>
          </div>
        </Container>
      </section>

      <section className="pb-4">
        <Container>
          <div className="flex flex-col items-start justify-between gap-5 rounded-3xl bg-surface p-6 sm:flex-row sm:items-center sm:p-8">
            <div><p className="eyebrow">READY WHEN YOU ARE</p><h2 className="mt-2 font-display text-2xl font-extrabold text-navy">Start exploring EstateHub</h2><p className="mt-2 text-sm text-muted">Browse current listings or create an account to save your search.</p></div>
            <div className="flex flex-wrap gap-3"><Button as={Link} to="/search" variant="outline">Browse homes</Button><Button as={Link} to="/login?mode=register">Create account</Button></div>
          </div>
        </Container>
      </section>
    </div>
  );
}
