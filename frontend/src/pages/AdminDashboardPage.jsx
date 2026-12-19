import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle, ArrowRight, BadgeCheck, Building2, ClipboardList, FileText, LayoutDashboard,
  LogOut, Search, ShieldCheck, Users, X,
} from 'lucide-react';
import { Button, Input, Modal, Pagination } from '../components/ui/index.js';
import { useAuth } from '../context/AuthContext.jsx';
import { signOut } from '../services/auth.js';
import {
  changeUserRole, deleteAdminContent, deleteAdminDeveloper, deleteAdminProject,
  getAdminStats, listAdminContent, listAdminDevelopers, listAdminEnquiries,
  listAdminProjects, listAdminProperties, listAdminReports, listAdminUsers,
  moderateProperty, saveAdminContent, saveAdminDeveloper, saveAdminProject,
  updateListingReport,
} from '../services/admin.js';

const pageSize = 20;
const sections = [
  ['overview', 'Overview', LayoutDashboard],
  ['properties', 'Property listings', Building2],
  ['users', 'Users', Users],
  ['projects', 'Projects', BadgeCheck],
  ['developers', 'Developers', Building2],
  ['enquiries', 'Enquiries', ClipboardList],
  ['reports', 'Listing reports', AlertTriangle],
  ['content', 'Website content', FileText],
];
const allowedSections = sections.map(([key]) => key);

function TableShell({ children }) {
  return <div className="overflow-x-auto rounded-2xl border border-line bg-white"><table className="w-full min-w-[740px] border-collapse text-left text-sm">{children}</table></div>;
}

function TableHead({ labels }) {
  return <thead className="bg-surface text-[10px] uppercase tracking-wider text-muted"><tr>{labels.map(label => <th key={label} className="px-4 py-3 font-bold">{label}</th>)}</tr></thead>;
}

function StatusBadge({ children }) {
  return <span className="inline-flex rounded-full bg-gold/15 px-2.5 py-1 text-[10px] font-bold capitalize text-navy">{String(children || '—').replaceAll('_', ' ')}</span>;
}

export default function AdminDashboardPage() {
  const [query, setQuery] = useSearchParams();
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const requestedSection = query.get('section') || 'overview';
  const section = allowedSections.includes(requestedSection) ? requestedSection : 'overview';
  const page = Math.max(1, Number.parseInt(query.get('page'), 10) || 1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sortFilter, setSortFilter] = useState('newest');
  const [records, setRecords] = useState([]);
  const [recordCount, setRecordCount] = useState(0);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [rejecting, setRejecting] = useState(null);
  const [editingProject, setEditingProject] = useState(null);
  const [editingDeveloper, setEditingDeveloper] = useState(null);
  const [editingContent, setEditingContent] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  function navigateSection(nextSection, nextStatus = '') {
    setSearch('');
    setStatusFilter(nextStatus);
    setQuery(nextSection === 'overview' ? {} : { section: nextSection });
  }

  function changePage(nextPage) {
    const next = new URLSearchParams(query);
    if (nextPage <= 1) next.delete('page');
    else next.set('page', String(nextPage));
    setQuery(next);
  }

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    const timer = window.setTimeout(async () => {
      try {
        if (section === 'overview') {
          const result = await getAdminStats();
          if (active) setStats(result);
        } else {
          const options = { page, pageSize, search, status: statusFilter, sort: sortFilter };
          let result;
          if (section === 'properties') result = await listAdminProperties(options);
          else if (section === 'users') result = await listAdminUsers({ ...options, role: statusFilter });
          else if (section === 'projects') result = await listAdminProjects(options);
          else if (section === 'developers') result = await listAdminDevelopers(options);
          else if (section === 'enquiries') result = await listAdminEnquiries(options);
          else if (section === 'reports') result = await listAdminReports(options);
          else if (section === 'content') result = { data: await listAdminContent(), count: 0 };
          if (active) {
            setRecords(result?.data || []);
            setRecordCount(result?.count || result?.data?.length || 0);
          }
        }
      } catch (loadError) {
        if (active) setError(loadError.message || 'Could not load the admin workspace.');
      } finally {
        if (active) setLoading(false);
      }
    }, search ? 250 : 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [section, page, search, statusFilter, sortFilter, refreshKey]);

  const pageCount = Math.ceil(recordCount / pageSize);
  const sectionTitle = useMemo(() => sections.find(([key]) => key === section)?.[1] || 'Overview', [section]);

  async function perform(action, message, operation) {
    setError('');
    setNotice('');
    try {
      await operation();
      setNotice(message);
      setRejecting(null);
      setEditingProject(null);
      setEditingDeveloper(null);
      setEditingContent(null);
      setRefreshKey(value => value + 1);
    } catch (actionError) {
      setError(actionError.message || 'The requested action failed.');
    }
  }

  async function handleLogout() {
    try {
      await signOut();
      navigate('/admin/login', { replace: true });
    } catch (logoutError) {
      setError(logoutError.message);
    }
  }

  async function handleProjectSave(event) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget).entries());
    values.is_published = new FormData(event.currentTarget).has('is_published');
    values.images = editingProject?.images || [];
    await perform('save-project', 'Project saved.', () => saveAdminProject(values, editingProject?.id || ''));
  }

  async function handleDeveloperSave(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const values = Object.fromEntries(form.entries());
    values.is_published = form.has('is_published');
    await perform('save-developer', 'Developer saved.', () => saveAdminDeveloper(values, editingDeveloper?.id || ''));
  }

  async function handleContentSave(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const values = Object.fromEntries(form.entries());
    try {
      values.content = JSON.parse(values.content_json || '{}');
    } catch {
      setError('Content must be valid JSON.');
      return;
    }
    values.is_published = form.has('is_published');
    await perform('save-content', 'Website content saved.', () => saveAdminContent(values, editingContent?.id || ''));
  }

  function renderOverview() {
    if (!stats) return null;
    const cards = [
      ['Total users', stats.users, Users, 'users', ''],
      ['Total properties', stats.properties, Building2, 'properties', ''],
      ['Pending review', stats.pending, ClipboardList, 'properties', 'pending'],
      ['Approved listings', stats.approved, BadgeCheck, 'properties', 'approved'],
      ['Rejected listings', stats.rejected, X, 'properties', 'rejected'],
      ['Suspended listings', stats.suspended, ShieldCheck, 'properties', 'suspended'],
    ];
    return <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{cards.map(([label, count, Icon, target, targetStatus]) => <button key={label} onClick={() => navigateSection(target, targetStatus)} className="rounded-2xl border border-line bg-white p-5 text-left shadow-card transition hover:-translate-y-0.5 hover:shadow-soft"><div className="flex items-center justify-between"><span className="text-xs font-semibold text-muted">{label}</span><Icon size={18} className="text-navy" /></div><strong className="mt-4 block font-display text-3xl text-navy">{count}</strong><span className="mt-2 inline-flex items-center gap-1 text-[10px] font-bold text-navy">Open section <ArrowRight size={12} /></span></button>)}</div>
      <div className="mt-7 rounded-2xl border border-line bg-white p-5"><h2 className="font-display text-lg font-extrabold text-navy">Admin operations</h2><p className="mt-2 text-sm text-muted">Review submitted homes, manage account roles, and publish verified marketplace content. Database policies and moderation functions enforce these permissions independently of this interface.</p><div className="mt-4 flex flex-wrap gap-2"><Button size="sm" onClick={() => navigateSection('properties', 'pending')}>Review pending listings</Button><Button size="sm" variant="secondary" onClick={() => navigateSection('users')}>Manage users</Button><Button size="sm" variant="secondary" onClick={() => navigateSection('reports')}>Review reports</Button></div></div>
    </>;
  }

  function renderProperties() {
    return <TableShell><TableHead labels={['Property', 'Owner', 'Price', 'Status', 'Visibility', 'Actions']} /><tbody className="divide-y divide-line">
      {records.map(property => <tr key={property.id} className="align-top"><td className="px-4 py-4"><Link to={`/property/${property.id}`} className="font-bold text-navy hover:underline">{property.title || 'Untitled draft'}</Link><p className="mt-1 text-xs text-muted">{property.locality || 'Location pending'}, {property.city || ''}</p>{property.rejection_reason && <p className="mt-1 max-w-xs text-[10px] text-danger">Reason: {property.rejection_reason}</p>}</td><td className="px-4 py-4 text-xs text-muted">{property.owner_id.slice(0, 8)}…</td><td className="px-4 py-4 text-xs font-bold">{property.price == null ? '—' : `₹${Number(property.price).toLocaleString('en-IN')}`}</td><td className="px-4 py-4"><StatusBadge>{property.status}</StatusBadge></td><td className="px-4 py-4 text-xs">{property.is_published ? 'Published' : 'Unpublished'}</td><td className="px-4 py-4"><div className="flex flex-wrap gap-1.5">
        {property.status === 'pending' && <><Button size="xs" onClick={() => window.confirm('Approve this property for publication?') && perform('approve', 'Listing approved. Publish it separately when ready.', () => moderateProperty(property.id, 'approve'))}>Approve</Button><Button size="xs" variant="danger" onClick={() => setRejecting(property)}>Reject</Button></>}
        {property.status === 'approved' && <><Button size="xs" variant="secondary" onClick={() => window.confirm(`${property.is_published ? 'Unpublish' : 'Publish'} this listing?`) && perform('publish', property.is_published ? 'Listing unpublished.' : 'Listing published.', () => moderateProperty(property.id, property.is_published ? 'unpublish' : 'publish'))}>{property.is_published ? 'Unpublish' : 'Publish'}</Button><Button size="xs" variant="danger" onClick={() => window.confirm('Suspend this listing?') && perform('suspend', 'Listing suspended.', () => moderateProperty(property.id, 'suspend'))}>Suspend</Button></>}
        {property.status === 'suspended' && <Button size="xs" onClick={() => window.confirm('Approve this listing and return it to unpublished status?') && perform('approve', 'Listing reinstated.', () => moderateProperty(property.id, 'approve'))}>Reinstate</Button>}
      </div></td></tr>)}
      {!records.length && <tr><td colSpan="6" className="p-8 text-center text-sm text-muted">No property listings match these filters.</td></tr>}
    </tbody></TableShell>;
  }

  function renderUsers() {
    return <TableShell><TableHead labels={['User', 'Email', 'Phone', 'Role', 'Joined']} /><tbody className="divide-y divide-line">
      {records.map(account => <tr key={account.id}><td className="px-4 py-4"><p className="font-bold">{account.full_name || 'EstateHub member'}</p><p className="mt-1 text-[10px] text-muted">{account.id}</p></td><td className="px-4 py-4 text-xs">{account.email || '—'}</td><td className="px-4 py-4 text-xs">{account.phone || '—'}</td><td className="px-4 py-4"><select aria-label={`Role for ${account.email || account.id}`} disabled={account.id === user?.id} value={account.role} onChange={event => { const nextRole = event.target.value; if (window.confirm(`Change this account's role to ${nextRole}?`)) perform('role', 'User role updated.', () => changeUserRole(account.id, nextRole)); }} className="rounded-lg border border-line bg-white px-2 py-2 text-xs capitalize"><option value="buyer">Buyer</option><option value="seller">Seller</option><option value="agent">Agent</option><option value="admin">Admin</option></select></td><td className="px-4 py-4 text-xs text-muted">{new Date(account.created_at).toLocaleDateString()}</td></tr>)}
      {!records.length && <tr><td colSpan="5" className="p-8 text-center text-sm text-muted">No user accounts found.</td></tr>}
    </tbody></TableShell>;
  }

  function renderProjects() {
    return <>
      <div className="mb-4 flex justify-end"><Button onClick={() => setEditingProject({})}>Add project</Button></div>
      <TableShell><TableHead labels={['Project', 'Location', 'Status', 'Published', 'Actions']} /><tbody className="divide-y divide-line">
        {records.map(project => <tr key={project.id}><td className="px-4 py-4"><p className="font-bold">{project.name}</p><p className="mt-1 text-xs text-muted">{project.developer_name}</p></td><td className="px-4 py-4 text-xs">{project.locality}, {project.city}</td><td className="px-4 py-4"><StatusBadge>{project.status}</StatusBadge></td><td className="px-4 py-4 text-xs">{project.is_published ? 'Yes' : 'No'}</td><td className="px-4 py-4"><div className="flex gap-2"><Button size="xs" variant="secondary" onClick={() => setEditingProject(project)}>Edit</Button><Button size="xs" variant="danger" onClick={() => window.confirm('Delete this project?') && perform('delete-project', 'Project deleted.', () => deleteAdminProject(project.id))}>Delete</Button></div></td></tr>)}
        {!records.length && <tr><td colSpan="5" className="p-8 text-center text-sm text-muted">No projects found.</td></tr>}
      </tbody></TableShell>
    </>;
  }

  function renderDevelopers() {
    return <>
      <div className="mb-4 flex justify-end"><Button onClick={() => setEditingDeveloper({})}>Add developer</Button></div>
      <TableShell><TableHead labels={['Developer', 'City', 'Contact', 'Published', 'Actions']} /><tbody className="divide-y divide-line">
        {records.map(developer => <tr key={developer.id}><td className="px-4 py-4"><p className="font-bold">{developer.name}</p><p className="mt-1 text-xs text-muted">/{developer.slug}</p></td><td className="px-4 py-4 text-xs">{developer.city || '—'}</td><td className="px-4 py-4 text-xs">{developer.contact_email || developer.contact_phone || '—'}</td><td className="px-4 py-4 text-xs">{developer.is_published ? 'Yes' : 'No'}</td><td className="px-4 py-4"><div className="flex gap-2"><Button size="xs" variant="secondary" onClick={() => setEditingDeveloper(developer)}>Edit</Button><Button size="xs" variant="danger" onClick={() => window.confirm('Delete this developer profile? Linked projects will remain without this profile.') && perform('delete-developer', 'Developer deleted.', () => deleteAdminDeveloper(developer.id))}>Delete</Button></div></td></tr>)}
        {!records.length && <tr><td colSpan="5" className="p-8 text-center text-sm text-muted">No developer profiles found.</td></tr>}
      </tbody></TableShell>
    </>;
  }

  function renderEnquiries() {
    return <TableShell><TableHead labels={['Property', 'Enquirer', 'Phone', 'Type / message', 'Received']} /><tbody className="divide-y divide-line">
      {records.map(item => <tr key={item.id}><td className="px-4 py-4"><p className="font-bold">{item.properties?.title || 'Property'}</p><p className="mt-1 text-xs text-muted">{item.properties?.locality}, {item.properties?.city}</p></td><td className="px-4 py-4 text-xs">{item.name}</td><td className="px-4 py-4 text-xs">{item.phone}</td><td className="max-w-sm px-4 py-4 text-xs"><StatusBadge>{item.enquiry_type}</StatusBadge><p className="mt-2 whitespace-pre-wrap text-muted">{item.message}</p>{item.preferred_visit_at && <p className="mt-1 font-semibold">Requested: {new Date(item.preferred_visit_at).toLocaleString()}</p>}</td><td className="px-4 py-4 text-xs text-muted">{new Date(item.created_at).toLocaleString()}</td></tr>)}
      {!records.length && <tr><td colSpan="5" className="p-8 text-center text-sm text-muted">No enquiries found.</td></tr>}
    </tbody></TableShell>;
  }

  function renderReports() {
    return <TableShell><TableHead labels={['Listing', 'Report reason', 'Status', 'Reported', 'Update']} /><tbody className="divide-y divide-line">
      {records.map(report => <tr key={report.id}><td className="px-4 py-4"><p className="font-bold">{report.properties?.title || report.property_id}</p><p className="mt-1 text-xs text-muted">{report.properties?.locality}, {report.properties?.city}</p></td><td className="max-w-sm px-4 py-4 text-xs">{report.reason}<p className="mt-1 text-[10px] text-muted">Reporter: {report.reporter_id || 'Account removed'}</p></td><td className="px-4 py-4"><StatusBadge>{report.status}</StatusBadge></td><td className="px-4 py-4 text-xs text-muted">{new Date(report.created_at).toLocaleDateString()}</td><td className="px-4 py-4"><form onSubmit={event => { event.preventDefault(); const form = new FormData(event.currentTarget); const status = form.get('status'); const notes = form.get('admin_notes'); perform('report', 'Report updated.', () => updateListingReport(report.id, status, notes)); }} className="min-w-52 space-y-2"><select name="status" defaultValue={report.status} className="w-full rounded-lg border border-line px-2 py-2 text-xs"><option value="open">Open</option><option value="reviewing">Reviewing</option><option value="resolved">Resolved</option><option value="dismissed">Dismissed</option></select><input name="admin_notes" defaultValue={report.admin_notes} placeholder="Admin notes" className="w-full rounded-lg border border-line px-2 py-2 text-xs" /><Button type="submit" size="xs" variant="secondary">Save</Button></form></td></tr>)}
      {!records.length && <tr><td colSpan="5" className="p-8 text-center text-sm text-muted">No listing reports found.</td></tr>}
    </tbody></TableShell>;
  }

  function renderContent() {
    return <>
      <div className="mb-4 flex justify-end"><Button onClick={() => setEditingContent({ content: {} })}>Add content item</Button></div>
      <TableShell><TableHead labels={['Key', 'Content preview', 'Published', 'Updated', 'Actions']} /><tbody className="divide-y divide-line">
        {records.map(item => <tr key={item.id}><td className="px-4 py-4 font-mono text-xs">{item.content_key}</td><td className="max-w-lg truncate px-4 py-4 text-xs text-muted">{JSON.stringify(item.content)}</td><td className="px-4 py-4 text-xs">{item.is_published ? 'Yes' : 'No'}</td><td className="px-4 py-4 text-xs text-muted">{new Date(item.updated_at).toLocaleDateString()}</td><td className="px-4 py-4"><div className="flex gap-2"><Button size="xs" variant="secondary" onClick={() => setEditingContent(item)}>Edit</Button><Button size="xs" variant="danger" onClick={() => window.confirm('Delete this content item?') && perform('delete-content', 'Content item deleted.', () => deleteAdminContent(item.id))}>Delete</Button></div></td></tr>)}
        {!records.length && <tr><td colSpan="5" className="p-8 text-center text-sm text-muted">No site content has been configured.</td></tr>}
      </tbody></TableShell>
    </>;
  }

  return <div className="min-h-screen bg-surface">
    <header className="flex items-center justify-between gap-4 border-b border-line bg-navy px-5 py-4 text-white sm:px-8">
      <Link to="/" className="font-display text-lg font-extrabold">estatehub<span className="text-gold">.</span><span className="ml-3 text-xs font-semibold text-white/60">Admin</span></Link>
      <div className="flex items-center gap-3"><span className="hidden text-right sm:block"><span className="block text-xs font-bold">{profile?.full_name || 'EstateHub admin'}</span><span className="text-[10px] text-white/60">{user?.email}</span></span><Button variant="ghost" size="sm" onClick={handleLogout} className="!text-white hover:!bg-white/10"><LogOut size={14} />Sign out</Button></div>
    </header>
    <div className="mx-auto grid max-w-[1500px] gap-6 px-4 py-5 sm:px-6 lg:grid-cols-[230px_1fr] lg:gap-8 lg:px-8 lg:py-8">
      <aside className="h-fit rounded-2xl border border-line bg-white p-3 lg:sticky lg:top-6">
        <p className="px-3 py-2 text-[10px] font-extrabold uppercase tracking-widest text-muted">Workspace</p>
        <nav className="grid grid-cols-2 gap-1 sm:grid-cols-4 lg:grid-cols-1" aria-label="Admin navigation">
          {sections.map(([key, label, Icon]) => <button key={key} onClick={() => navigateSection(key)} aria-current={section === key ? 'page' : undefined} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs font-bold transition ${section === key ? 'bg-navy text-white' : 'text-muted hover:bg-surface hover:text-navy'}`}><Icon size={16} />{label}</button>)}
        </nav>
      </aside>
      <main className="min-w-0">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3"><div><p className="eyebrow">ESTATEHUB ADMINISTRATION</p><h1 className="mt-1 font-display text-3xl font-extrabold text-navy">{sectionTitle}</h1></div>{section !== 'overview' && section !== 'content' && <p className="text-xs text-muted">{recordCount.toLocaleString()} records</p>}</div>
        {error && <p role="alert" className="mb-4 rounded-xl bg-danger-soft p-3 text-xs text-danger">{error}</p>}
        {notice && <p role="status" className="mb-4 rounded-xl bg-success-soft p-3 text-xs text-success">{notice}</p>}
        {section !== 'overview' && <div className="mb-4 flex flex-wrap gap-3 rounded-2xl border border-line bg-white p-3">
          {section !== 'content' && <label className="relative min-w-56 flex-1"><Search size={15} className="absolute left-3 top-3 text-muted" /><input value={search} onChange={event => { setSearch(event.target.value); changePage(1); }} placeholder={`Search ${sectionTitle.toLowerCase()}…`} className="h-10 w-full rounded-xl border border-line pl-9 pr-3 text-xs outline-none focus:border-navy" /></label>}
          {['properties', 'users', 'reports'].includes(section) && <select aria-label={`Filter ${sectionTitle}`} value={statusFilter} onChange={event => { setStatusFilter(event.target.value); changePage(1); }} className="h-10 rounded-xl border border-line bg-white px-3 text-xs">
            {section === 'properties' && <><option value="">All statuses</option><option value="draft">Draft</option><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option><option value="suspended">Suspended</option></>}
            {section === 'users' && <><option value="">All roles</option><option value="buyer">Buyer</option><option value="seller">Seller</option><option value="agent">Agent</option><option value="admin">Admin</option></>}
            {section === 'reports' && <><option value="">All reports</option><option value="open">Open</option><option value="reviewing">Reviewing</option><option value="resolved">Resolved</option><option value="dismissed">Dismissed</option></>}
          </select>}
          {section === 'properties' && <select aria-label="Sort properties" value={sortFilter} onChange={event => { setSortFilter(event.target.value); changePage(1); }} className="h-10 rounded-xl border border-line bg-white px-3 text-xs"><option value="newest">Recently updated</option><option value="oldest">Oldest</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option></select>}
        </div>}
        {loading ? <div className="rounded-2xl border border-line bg-white p-12 text-center text-sm text-muted" role="status">Loading admin data…</div>
          : section === 'overview' ? renderOverview()
            : section === 'properties' ? renderProperties()
              : section === 'users' ? renderUsers()
                : section === 'projects' ? renderProjects()
                  : section === 'developers' ? renderDevelopers()
                    : section === 'enquiries' ? renderEnquiries()
                      : section === 'reports' ? renderReports() : renderContent()}
        {!loading && section !== 'overview' && section !== 'content' && <Pagination page={page} pageCount={pageCount} onPageChange={changePage} className="mt-6" />}
      </main>
    </div>

    <Modal open={Boolean(rejecting)} onClose={() => setRejecting(null)} title="Reject property" description="Provide a clear reason. The owner will see this on their dashboard.">
      {rejecting && <form onSubmit={event => { event.preventDefault(); const reason = new FormData(event.currentTarget).get('reason'); if (!String(reason).trim()) return; perform('reject', 'Listing rejected with feedback for its owner.', () => moderateProperty(rejecting.id, 'reject', reason)); }} className="space-y-4"><p className="text-sm font-bold">{rejecting.title}</p><label className="block text-xs font-bold text-navy">Reason<textarea name="reason" required minLength="5" maxLength="2000" rows="4" className="filter-input mt-2 resize-y" placeholder="Explain what needs to be corrected" /></label><div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setRejecting(null)}>Cancel</Button><Button type="submit" variant="danger">Reject listing</Button></div></form>}
    </Modal>

    <Modal open={Boolean(editingProject)} onClose={() => setEditingProject(null)} title={editingProject?.id ? 'Edit project' : 'Add project'} size="lg">
      {editingProject && <form onSubmit={handleProjectSave} className="grid gap-3 sm:grid-cols-2">
        <Input label="Project name" name="name" required defaultValue={editingProject.name || ''} />
        <Input label="Developer name" name="developer_name" required defaultValue={editingProject.developer_name || ''} />
        <Input label="City" name="city" required defaultValue={editingProject.city || ''} />
        <Input label="Locality" name="locality" required defaultValue={editingProject.locality || ''} />
        <Input label="URL slug" name="slug" defaultValue={editingProject.slug || ''} />
        <Input label="Developer record UUID (optional)" name="developer_id" defaultValue={editingProject.developer_id || ''} />
        <Input label="Price from" name="price_from" type="number" min="1" defaultValue={editingProject.price_from || ''} />
        <Input label="Price to" name="price_to" type="number" min="1" defaultValue={editingProject.price_to || ''} />
        <Input label="Possession date" name="possession_date" type="date" defaultValue={editingProject.possession_date || ''} />
        <label className="block text-xs font-bold text-navy">Status<select name="status" defaultValue={editingProject.status || 'draft'} className="filter-input mt-2"><option value="draft">Draft</option><option value="published">Published</option><option value="upcoming">Upcoming</option><option value="under_construction">Under construction</option><option value="ready_to_move">Ready to move</option></select></label>
        <label className="block text-xs font-bold text-navy sm:col-span-2">Description<textarea name="description" rows="3" className="filter-input mt-2" defaultValue={editingProject.description || ''} /></label>
        <label className="block text-xs font-bold text-navy sm:col-span-2">Configurations, comma separated<input name="configurations" className="filter-input mt-2" defaultValue={(editingProject.configurations || []).join(', ')} /></label>
        <label className="block text-xs font-bold text-navy sm:col-span-2">Amenities, comma separated<input name="amenities" className="filter-input mt-2" defaultValue={(editingProject.amenities || []).join(', ')} /></label>
        <label className="flex items-center gap-2 text-xs font-bold sm:col-span-2"><input type="checkbox" name="is_published" defaultChecked={editingProject.is_published} />Published on EstateHub</label>
        <div className="flex justify-end gap-2 sm:col-span-2"><Button variant="secondary" onClick={() => setEditingProject(null)}>Cancel</Button><Button type="submit">Save project</Button></div>
      </form>}
    </Modal>

    <Modal open={Boolean(editingDeveloper)} onClose={() => setEditingDeveloper(null)} title={editingDeveloper?.id ? 'Edit developer' : 'Add developer'}>
      {editingDeveloper && <form onSubmit={handleDeveloperSave} className="space-y-3">
        <Input label="Developer name" name="name" required defaultValue={editingDeveloper.name || ''} />
        <Input label="URL slug" name="slug" required defaultValue={editingDeveloper.slug || ''} />
        <Input label="City" name="city" defaultValue={editingDeveloper.city || ''} />
        <Input label="Contact email" name="contact_email" type="email" defaultValue={editingDeveloper.contact_email || ''} />
        <Input label="Contact phone" name="contact_phone" defaultValue={editingDeveloper.contact_phone || ''} />
        <Input label="Website" name="website" type="url" defaultValue={editingDeveloper.website || ''} />
        <label className="block text-xs font-bold text-navy">About<textarea name="about" rows="4" className="filter-input mt-2" defaultValue={editingDeveloper.about || ''} /></label>
        <label className="flex items-center gap-2 text-xs font-bold"><input type="checkbox" name="is_published" defaultChecked={editingDeveloper.is_published} />Published on EstateHub</label>
        <div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setEditingDeveloper(null)}>Cancel</Button><Button type="submit">Save developer</Button></div>
      </form>}
    </Modal>

    <Modal open={Boolean(editingContent)} onClose={() => setEditingContent(null)} title={editingContent?.id ? 'Edit website content' : 'Add website content'}>
      {editingContent && <form onSubmit={handleContentSave} className="space-y-3">
        <Input label="Content key" name="content_key" required defaultValue={editingContent.content_key || ''} />
        <label className="block text-xs font-bold text-navy">Content JSON<textarea name="content_json" required rows="8" className="filter-input mt-2 font-mono text-xs" defaultValue={JSON.stringify(editingContent.content || {}, null, 2)} /></label>
        <label className="flex items-center gap-2 text-xs font-bold"><input type="checkbox" name="is_published" defaultChecked={editingContent.is_published} />Published for public pages</label>
        <div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setEditingContent(null)}>Cancel</Button><Button type="submit">Save content</Button></div>
      </form>}
    </Modal>
  </div>;
}
