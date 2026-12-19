import { getCurrentProfile } from './auth.js';
import { requireSupabase } from '../lib/supabase.js';

const pageSizeLimit = 100;

function safeQueryTerm(value = '') {
  return String(value).normalize('NFKC').replace(/[^\p{L}\p{N}\s-]/gu, ' ').replace(/\s+/g, ' ').trim();
}

async function getAdminClient() {
  const { profile } = await getCurrentProfile();
  if (profile?.role !== 'admin') throw new Error('Administrator role required.');
  return requireSupabase();
}

function pageRange(page = 1, pageSize = 20) {
  const size = Math.min(pageSizeLimit, Math.max(1, Number(pageSize) || 20));
  const from = (Math.max(1, Number(page) || 1) - 1) * size;
  return { from, to: from + size - 1 };
}

async function countRows(client, table, column, value) {
  let query = client.from(table).select('id', { count: 'exact', head: true });
  if (column) query = query.eq(column, value);
  const { count, error } = await query;
  if (error) throw new Error(error.message);
  return count || 0;
}

export async function getAdminStats() {
  const client = await getAdminClient();
  const [users, properties, pending, approved, rejected, suspended] = await Promise.all([
    countRows(client, 'profiles'),
    countRows(client, 'properties'),
    countRows(client, 'properties', 'status', 'pending'),
    countRows(client, 'properties', 'status', 'approved'),
    countRows(client, 'properties', 'status', 'rejected'),
    countRows(client, 'properties', 'status', 'suspended'),
  ]);
  return { users, properties, pending, approved, rejected, suspended };
}

export async function listAdminProperties({ page = 1, pageSize = 20, status = '', search = '', sort = 'newest' } = {}) {
  const client = await getAdminClient();
  const range = pageRange(page, pageSize);
  let query = client.from('properties')
    .select('id, owner_id, title, description, purpose, listing_type, category, property_type, city, locality, price, area, status, is_published, rejection_reason, created_at, updated_at', { count: 'exact' });
  if (status) query = query.eq('status', status);
  const term = safeQueryTerm(search);
  if (term) query = query.or(`title.ilike.%${term}%,city.ilike.%${term}%,locality.ilike.%${term}%`);
  if (sort === 'price-low') query = query.order('price', { ascending: true });
  else if (sort === 'price-high') query = query.order('price', { ascending: false });
  else query = query.order(sort === 'oldest' ? 'created_at' : 'updated_at', { ascending: sort === 'oldest' });
  const { data, error, count } = await query.range(range.from, range.to);
  if (error) throw new Error(error.message);
  return { data: data || [], count: count || 0 };
}

export async function moderateProperty(propertyId, action, rejectionReason = '') {
  const client = await getAdminClient();
  const { error } = await client.rpc('admin_review_property', {
    target_property_id: propertyId,
    action,
    rejection_note: rejectionReason,
  });
  if (error) throw new Error(error.message);
}

export async function listAdminUsers({ page = 1, pageSize = 20, role = '', search = '' } = {}) {
  const client = await getAdminClient();
  const range = pageRange(page, pageSize);
  let query = client.from('profiles')
    .select('id, full_name, email, phone, role, created_at', { count: 'exact' });
  if (role) query = query.eq('role', role);
  const term = safeQueryTerm(search);
  if (term) query = query.or(`full_name.ilike.%${term}%,email.ilike.%${term}%,phone.ilike.%${term}%`);
  const { data, error, count } = await query.order('created_at', { ascending: false }).range(range.from, range.to);
  if (error) throw new Error(error.message);
  return { data: data || [], count: count || 0 };
}

export async function changeUserRole(userId, role) {
  if (!['buyer', 'seller', 'agent', 'admin'].includes(role)) throw new Error('Choose a valid EstateHub account role.');
  const client = await getAdminClient();
  const { error } = await client.rpc('admin_set_user_role', { target_user_id: userId, new_role: role });
  if (error) throw new Error(error.message);
}

export async function listAdminEnquiries({ page = 1, pageSize = 20 } = {}) {
  const client = await getAdminClient();
  const range = pageRange(page, pageSize);
  const { data, error, count } = await client.from('enquiries')
    .select('id, property_id, user_id, name, phone, message, enquiry_type, preferred_visit_at, created_at, properties(title, city, locality)', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(range.from, range.to);
  if (error) throw new Error(error.message);
  return { data: data || [], count: count || 0 };
}

export async function listAdminReports({ page = 1, pageSize = 20, status = '' } = {}) {
  const client = await getAdminClient();
  const range = pageRange(page, pageSize);
  let query = client.from('listing_reports')
    .select('id, property_id, reporter_id, reason, status, admin_notes, created_at, properties(title, city, locality)', { count: 'exact' });
  if (status) query = query.eq('status', status);
  const { data, error, count } = await query.order('created_at', { ascending: false }).range(range.from, range.to);
  if (error) throw new Error(error.message);
  return { data: data || [], count: count || 0 };
}

export async function updateListingReport(reportId, status, adminNotes = '') {
  if (!['open', 'reviewing', 'resolved', 'dismissed'].includes(status)) throw new Error('Choose a valid report status.');
  const client = await getAdminClient();
  const { error } = await client.from('listing_reports').update({ status, admin_notes: adminNotes }).eq('id', reportId);
  if (error) throw new Error(error.message);
}

export async function listAdminProjects({ page = 1, pageSize = 30, search = '' } = {}) {
  const client = await getAdminClient();
  const range = pageRange(page, pageSize);
  let query = client.from('projects')
    .select('*', { count: 'exact' });
  const term = safeQueryTerm(search);
  if (term) query = query.or(`name.ilike.%${term}%,developer_name.ilike.%${term}%,city.ilike.%${term}%`);
  const { data, error, count } = await query.order('created_at', { ascending: false }).range(range.from, range.to);
  if (error) throw new Error(error.message);
  return { data: data || [], count: count || 0 };
}

export async function saveAdminProject(values, projectId = '') {
  const client = await getAdminClient();
  const payload = {
    name: values.name.trim(),
    developer_name: values.developer_name.trim(),
    description: values.description.trim(),
    city: values.city.trim(),
    locality: values.locality.trim(),
    status: values.status,
    price_from: values.price_from === '' ? null : Number(values.price_from),
    price_to: values.price_to === '' ? null : Number(values.price_to),
    possession_date: values.possession_date || null,
    slug: values.slug.trim() || null,
    developer_id: values.developer_id || null,
    configurations: Array.isArray(values.configurations) ? values.configurations : String(values.configurations || '').split(',').map(value => value.trim()).filter(Boolean),
    amenities: Array.isArray(values.amenities) ? values.amenities : String(values.amenities || '').split(',').map(value => value.trim()).filter(Boolean),
    images: Array.isArray(values.images) ? values.images : [],
    is_published: Boolean(values.is_published),
  };
  const query = projectId
    ? client.from('projects').update(payload).eq('id', projectId)
    : client.from('projects').insert(payload);
  const { error } = await query;
  if (error) throw new Error(error.message);
}

export async function deleteAdminProject(projectId) {
  const { error } = await (await getAdminClient()).from('projects').delete().eq('id', projectId);
  if (error) throw new Error(error.message);
}

export async function listAdminDevelopers({ page = 1, pageSize = 30, search = '' } = {}) {
  const client = await getAdminClient();
  const range = pageRange(page, pageSize);
  let query = client.from('developers')
    .select('*', { count: 'exact' });
  const term = safeQueryTerm(search);
  if (term) query = query.or(`name.ilike.%${term}%,city.ilike.%${term}%`);
  const { data, error, count } = await query.order('name').range(range.from, range.to);
  if (error) throw new Error(error.message);
  return { data: data || [], count: count || 0 };
}

export async function saveAdminDeveloper(values, developerId = '') {
  const client = await getAdminClient();
  const payload = {
    name: values.name.trim(),
    slug: values.slug.trim(),
    about: values.about.trim(),
    city: values.city.trim() || null,
    website: values.website.trim() || null,
    contact_email: values.contact_email.trim() || null,
    contact_phone: values.contact_phone.trim() || null,
    is_published: Boolean(values.is_published),
  };
  const query = developerId
    ? client.from('developers').update(payload).eq('id', developerId)
    : client.from('developers').insert(payload);
  const { error } = await query;
  if (error) throw new Error(error.message);
}

export async function deleteAdminDeveloper(developerId) {
  const { error } = await (await getAdminClient()).from('developers').delete().eq('id', developerId);
  if (error) throw new Error(error.message);
}

export async function listAdminContent() {
  const client = await getAdminClient();
  const { data, error } = await client.from('site_content')
    .select('id, content_key, content, is_published, updated_at')
    .order('content_key');
  if (error) throw new Error(error.message);
  return data || [];
}

export async function saveAdminContent(values, contentId = '') {
  const client = await getAdminClient();
  const { data: { user }, error: authError } = await client.auth.getUser();
  if (authError) throw new Error(authError.message);
  if (!user) throw new Error('Sign in again before saving site content.');
  const payload = {
    content_key: values.content_key.trim(),
    content: values.content,
    is_published: Boolean(values.is_published),
    updated_by: user.id,
  };
  const query = contentId
    ? client.from('site_content').update(payload).eq('id', contentId)
    : client.from('site_content').insert(payload);
  const { error } = await query;
  if (error) throw new Error(error.message);
}

export async function deleteAdminContent(contentId) {
  const { error } = await (await getAdminClient()).from('site_content').delete().eq('id', contentId);
  if (error) throw new Error(error.message);
}
