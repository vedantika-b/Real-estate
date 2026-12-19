import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Bell, Bookmark, Building2, Heart, LogOut, Search, UserRound } from 'lucide-react';
import PropertyCard from '../components/PropertyCard.jsx';
import SectionHeading from '../components/SectionHeading.jsx';
import { EmptyState, Loader } from '../components/ui/index.js';
import { useAuth } from '../context/AuthContext.jsx';
import { signOut as signOutUser } from '../services/auth.js';
import {
  deleteSavedSearch,
  getOwnerListingPerformance,
  listFavoriteProperties,
  listMyEnquiries,
  listMyNotifications,
  listMyProperties,
  listRecentlyViewed,
  listSavedSearches,
  markNotificationRead,
  updateMyProfile,
} from '../services/marketplace.js';
import { isSupabaseConfigured } from '../lib/supabase.js';

export default function DashboardPage() {
  const navigate = useNavigate();
  const { user, profile, role, refreshProfile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [savedHomes, setSavedHomes] = useState([]);
  const [recentHomes, setRecentHomes] = useState([]);
  const [savedSearches, setSavedSearches] = useState([]);
  const [submittedEnquiries, setSubmittedEnquiries] = useState([]);
  const [receivedEnquiries, setReceivedEnquiries] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [listings, setListings] = useState([]);
  const [performance, setPerformance] = useState([]);
  const [profileValues, setProfileValues] = useState({ full_name: '', phone: '' });
  const [profileSaving, setProfileSaving] = useState(false);

  const loadDashboard = useCallback(async () => {
    if (!user || !isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const ownerRole = ['seller', 'agent'].includes(role);
      const [favorites, searches, recent, enquiries, notices, properties, received, listingPerformance] = await Promise.all([
        listFavoriteProperties(user.id),
        listSavedSearches(user.id),
        listRecentlyViewed(12, user.id),
        listMyEnquiries({ userId: user.id }),
        listMyNotifications(50, user.id),
        ownerRole ? listMyProperties(user.id) : Promise.resolve([]),
        ownerRole ? listMyEnquiries({ received: true, userId: user.id }) : Promise.resolve([]),
        ownerRole ? getOwnerListingPerformance() : Promise.resolve([]),
      ]);
      setSavedHomes(favorites);
      setSavedSearches(searches);
      setRecentHomes(recent);
      setSubmittedEnquiries(enquiries);
      setNotifications(notices);
      setListings(properties);
      setReceivedEnquiries(received);
      setPerformance(listingPerformance);
      setProfileValues({ full_name: profile?.full_name || '', phone: profile?.phone || '' });
    } catch (loadError) {
      setError(loadError.message || 'Could not load your account data.');
    } finally {
      setLoading(false);
    }
  }, [user?.id, role, profile?.full_name, profile?.phone]);

  useEffect(() => { loadDashboard(); }, [loadDashboard]);

  const listingCounts = useMemo(() => ({
    total: listings.length,
    draft: listings.filter(item => item.status === 'Draft').length,
    pending: listings.filter(item => item.status === 'Pending').length,
    approved: listings.filter(item => item.status === 'Approved').length,
    rejected: listings.filter(item => item.status === 'Rejected').length,
  }), [listings]);

  async function handleSignOut() {
    try {
      await signOutUser();
      navigate('/');
    } catch (signOutError) {
      setError(signOutError.message);
    }
  }

  async function saveProfile(event) {
    event.preventDefault();
    setProfileSaving(true);
    setError('');
    setNotice('');
    try {
      await updateMyProfile(profileValues);
      await refreshProfile();
      setNotice('Your profile was updated.');
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setProfileSaving(false);
    }
  }

  async function removeSearch(id) {
    try {
      await deleteSavedSearch(id);
      setSavedSearches(current => current.filter(search => search.id !== id));
    } catch (removeError) {
      setError(removeError.message);
    }
  }

  async function readNotification(id) {
    try {
      await markNotificationRead(id);
      setNotifications(current => current.map(item => item.id === id ? { ...item, read_at: new Date().toISOString() } : item));
    } catch (readError) {
      setError(readError.message);
    }
  }

  if (loading) return <div className="flex justify-center py-24"><Loader label="Loading your dashboard…" /></div>;

  if (!isSupabaseConfigured) return <DashboardMessage message="Connect Supabase to sign in and use your dashboard." />;
  if (!user) return <DashboardMessage message="Sign in to see saved homes, manage your profile and review your enquiries." />;
  if (!['buyer', 'seller', 'agent'].includes(role)) return <DashboardMessage message="This dashboard is for buyer, seller, and agent accounts." />;

  const accountLabel = role === 'agent' ? 'Agent dashboard' : role === 'seller' ? 'Seller dashboard' : 'Buyer dashboard';

  return <main className="mx-auto max-w-[1180px] px-5 pb-14 pt-10">
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div><p className="eyebrow">{accountLabel.toUpperCase()}</p><h1 className="mt-2 font-display text-3xl font-extrabold">Hello, {(profile?.full_name || user.email || 'there').split(/[ @]/)[0]}.</h1><p className="mt-2 text-sm text-muted">Your EstateHub activity, all together.</p></div>
      <div className="flex flex-wrap gap-2"><Link to="/sell" className="rounded-full bg-gold px-4 py-2.5 text-xs font-bold text-navy">Add a property</Link><button onClick={handleSignOut} className="inline-flex items-center gap-2 rounded-full border border-line px-4 py-2.5 text-xs font-bold text-muted hover:text-navy"><LogOut size={14} />Sign out</button></div>
    </header>
    {error && <p role="alert" className="mt-5 rounded-lg bg-danger-soft p-3 text-xs text-danger">{error}</p>}
    {notice && <p role="status" className="mt-5 rounded-lg bg-success-soft p-3 text-xs text-success">{notice}</p>}

    {['seller', 'agent'].includes(role) && <section className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
      {[[Building2, 'My listings', listingCounts.total], [Search, 'Drafts', listingCounts.draft], [Bell, 'Pending review', listingCounts.pending], [Heart, 'Approved', listingCounts.approved], [UserRound, 'Rejected', listingCounts.rejected]].map(([Icon, title, count]) => <div key={title} className="rounded-2xl border border-line bg-white p-4"><span className="flex items-center justify-between text-xs font-semibold text-muted">{title}<Icon size={16} className="text-navy" /></span><strong className="mt-3 block font-display text-2xl text-navy">{count}</strong></div>)}
    </section>}
    {['seller', 'agent'].includes(role) && <section className="mt-4 grid gap-3 sm:grid-cols-2"><div className="rounded-2xl border border-line bg-white p-4"><span className="text-xs font-semibold text-muted">Signed-in views on owned listings</span><strong className="mt-2 block font-display text-2xl text-navy">{performance.reduce((total, item) => total + Number(item.signed_in_views || 0), 0)}</strong><small className="text-[10px] text-muted">Unique signed-in viewers recorded in the recent activity table.</small></div><div className="rounded-2xl border border-line bg-white p-4"><span className="text-xs font-semibold text-muted">Enquiries received</span><strong className="mt-2 block font-display text-2xl text-navy">{performance.reduce((total, item) => total + Number(item.enquiries || 0), 0)}</strong></div></section>}

    <div className="mt-9 grid gap-8 lg:grid-cols-[.72fr_1.28fr]">
      <section className="h-fit rounded-2xl border border-line bg-white p-5">
        <SectionHeading title="Your profile" />
        <form onSubmit={saveProfile} className="mt-4 space-y-3">
          <label className="block text-xs font-semibold">Full name<input value={profileValues.full_name} onChange={event => setProfileValues(current => ({ ...current, full_name: event.target.value }))} className="mt-1.5 h-11 w-full rounded-xl border border-line px-3 text-sm" required minLength={2} /></label>
          <label className="block text-xs font-semibold">Email address<input value={user.email || ''} disabled className="mt-1.5 h-11 w-full rounded-xl border border-line bg-surface px-3 text-sm text-muted" /></label>
          <label className="block text-xs font-semibold">Phone<input value={profileValues.phone} onChange={event => setProfileValues(current => ({ ...current, phone: event.target.value }))} className="mt-1.5 h-11 w-full rounded-xl border border-line px-3 text-sm" autoComplete="tel" /></label>
          <p className="text-[11px] text-muted">Account type: <strong className="capitalize text-navy">{role}</strong></p>
          <button disabled={profileSaving} className="rounded-xl bg-navy px-4 py-2.5 text-xs font-bold text-white disabled:opacity-60">{profileSaving ? 'Saving…' : 'Save profile'}</button>
        </form>
      </section>

      <section>
        {['seller', 'agent'].includes(role) && <div className="mb-9">
          <SectionHeading title={role === 'agent' ? 'My managed listings' : 'My property listings'} action={<Link to="/sell" className="text-xs font-bold text-navy">Add property <ArrowRight size={14} className="ml-1 inline" /></Link>} />
          {listings.length ? <div className="grid gap-4 sm:grid-cols-2">{listings.map(item => <article key={item._id}><PropertyCard property={item} />{['Draft', 'Rejected'].includes(item.status) && <Link to={`/sell/${item._id}`} className="mt-2 inline-flex text-xs font-bold text-navy">Edit {item.status.toLowerCase()} <ArrowRight size={13} className="ml-1" /></Link>}{item.status === 'Rejected' && item.rejection_reason && <p className="mt-2 rounded-lg bg-danger-soft p-3 text-xs text-danger">Reason: {item.rejection_reason}</p>}</article>)}</div> : <EmptyState title="No listings yet" description="Create a draft and submit it for review when ready." actionLabel="Post a property" onAction={() => navigate('/sell')} />}
        </div>}
        <div className="mb-9">
          <SectionHeading title="Saved properties" action={<Link to="/buy" className="text-xs font-bold text-navy">Explore homes <ArrowRight size={14} className="ml-1 inline" /></Link>} />
          {savedHomes.length ? <div className="grid gap-4 sm:grid-cols-2">{savedHomes.map(item => <PropertyCard key={item._id} property={item} />)}</div> : <EmptyState title="Your shortlist is ready" description="Save a live property to see it here." />}
        </div>
        <div className="mb-9">
          <SectionHeading title="Recently viewed" />
          {recentHomes.length ? <div className="grid gap-4 sm:grid-cols-2">{recentHomes.slice(0, 4).map(item => <PropertyCard key={item._id} property={item} />)}</div> : <EmptyState title="No recent homes" description="Properties you view while signed in will appear here." />}
        </div>
      </section>
    </div>

    <section className="mt-8 grid gap-8 lg:grid-cols-2">
      <div className="rounded-2xl border border-line bg-white p-5">
        <SectionHeading title="Saved searches" />
        {savedSearches.length ? <ul className="mt-4 divide-y divide-line">{savedSearches.map(search => <li key={search.id} className="flex items-center justify-between gap-3 py-3"><span><strong className="block text-sm">{search.name}</strong><small className="text-xs text-muted">{Object.entries(search.filters || {}).filter(([, value]) => value).map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(', ') : value}`).join(' · ') || 'All properties'}</small></span><button onClick={() => removeSearch(search.id)} className="text-xs font-bold text-danger">Remove</button></li>)}</ul> : <EmptyState title="No saved searches" description="Save a search from the listings page to find it quickly later." />}
      </div>
      <div className="rounded-2xl border border-line bg-white p-5">
        <SectionHeading title={role === 'buyer' ? 'Your enquiries & site visits' : 'Enquiries received'} />
        {(role === 'buyer' ? submittedEnquiries : receivedEnquiries).length
          ? <ul className="mt-4 divide-y divide-line">{(role === 'buyer' ? submittedEnquiries : receivedEnquiries).map(item => <li key={item.id} className="py-3"><p className="text-sm font-bold">{item.properties?.title || 'Property enquiry'} {item.enquiry_type === 'site_visit' && <span className="rounded-full bg-gold/15 px-2 py-1 text-[9px] text-navy">Site visit</span>}</p><p className="mt-1 text-xs text-muted">{item.properties?.locality}, {item.properties?.city} · {new Date(item.created_at).toLocaleDateString()}</p>{role !== 'buyer' && <p className="mt-1 text-xs">{item.name} · {item.phone}</p>}</li>)}</ul>
          : <EmptyState title="No enquiries yet" description={role === 'buyer' ? 'Your property enquiries and site visit requests will appear here.' : 'Enquiries about your properties will appear here.'} />}
      </div>
    </section>
    <section className="mt-8 rounded-2xl border border-line bg-white p-5">
      <SectionHeading title="Notifications" />
      {notifications.length ? <ul className="mt-3 divide-y divide-line">{notifications.map(item => <li key={item.id} className="flex items-start justify-between gap-3 py-3"><div className="flex gap-3"><Bell size={16} className="mt-0.5 text-navy" /><div><p className={`text-sm ${item.read_at ? 'text-muted' : 'font-bold'}`}>{item.title}</p><p className="mt-1 text-xs text-muted">{item.body}</p></div></div>{!item.read_at && <button onClick={() => readNotification(item.id)} className="whitespace-nowrap text-xs font-bold text-navy">Mark read</button>}</li>)}</ul> : <EmptyState title="You're all caught up" description="New account and listing updates will show here." />}
    </section>
    <p className="mt-6 text-center text-[10px] text-muted"><Bookmark size={12} className="mr-1 inline" />Your saved homes, searches, and enquiries are stored in your EstateHub account.</p>
  </main>;
}

function DashboardMessage({ message }) {
  return <div className="mx-auto max-w-2xl px-5 py-24 text-center"><span className="mx-auto inline-flex rounded-2xl bg-gold/10 p-4 text-navy"><UserRound size={25} /></span><h1 className="mt-5 font-display text-2xl font-extrabold">Your EstateHub dashboard</h1><p className="mt-2 text-sm text-muted">{message}</p><Link to="/login" className="mt-5 inline-block rounded-full bg-gold px-6 py-3 text-xs font-bold text-navy">Sign in to your account</Link></div>;
}
