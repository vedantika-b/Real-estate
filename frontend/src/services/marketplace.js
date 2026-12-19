import { formatPrice } from '../data/properties.js';
import { formatProjectStatus } from '../data/projects.js';
import { requireSupabase, supabaseAnonKey, supabaseUrl } from '../lib/supabase.js';

const propertyImageSelect = 'property_images(id, storage_path, public_url, alt_text, sort_order)';
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function hydratePropertyImages(row, client) {
  const imageRows = Array.isArray(row.property_images) ? [...row.property_images] : [];
  imageRows.sort((left, right) => left.sort_order - right.sort_order);
  const paths = imageRows.filter(image => !image.public_url && image.storage_path).map(image => image.storage_path);
  const signedByPath = new Map();
  if (paths.length) {
    const { data, error } = await client.storage.from('property-images').createSignedUrls(paths, 3600);
    if (error) throw new Error(error.message);
    for (const signedImage of data || []) {
      if (signedImage.error) throw new Error(signedImage.error);
      signedByPath.set(signedImage.path, signedImage.signedUrl);
    }
  }
  const images = imageRows.map(image => ({
    ...image,
    url: image.public_url || signedByPath.get(image.storage_path) || '',
  }));
  return { ...row, images: images.length ? images : Array.isArray(row.images) ? row.images : [] };
}

function toPropertyView(row) {
  const images = Array.isArray(row.images) ? row.images : [];
  const price = row.price == null ? null : Number(row.price);
  return {
    ...row,
    _id: row.id,
    type: row.property_type,
    image: images[0]?.url || (typeof images[0] === 'string' ? images[0] : ''),
    priceLabel: price == null ? 'Price on request' : formatPrice(price, row.purpose),
    area: row.area == null ? null : Number(row.area),
    price,
    status: row.status ? row.status[0].toUpperCase() + row.status.slice(1) : '',
  };
}

function toProjectView(project) {
  const developer = project.developers || null;
  const images = Array.isArray(project.images) ? project.images : [];
  const priceFrom = project.price_from == null ? null : Number(project.price_from);
  const priceTo = project.price_to == null ? null : Number(project.price_to);
  const price = priceFrom == null
    ? 'Price on request'
    : `${formatPrice(priceFrom)}${priceTo ? ` - ${formatPrice(priceTo)}` : ' onwards'}`;
  return {
    ...project,
    _id: project.id,
    developer,
    builder: developer?.name || project.developer_name || 'Developer details pending',
    developerSlug: developer?.slug || '',
    location: [project.locality, project.city].filter(Boolean).join(', '),
    price,
    configuration: (project.configurations || []).join(', '),
    image: images[0]?.url || (typeof images[0] === 'string' ? images[0] : ''),
    statusLabel: formatProjectStatus(project.status),
  };
}

function safeSearchTerm(value = '') {
  return String(value).normalize('NFKC').replace(/[^\p{L}\p{N}\s-]/gu, ' ').replace(/\s+/g, ' ').trim();
}

export async function listProperties({
  purpose,
  type,
  category,
  city,
  bhk,
  minPrice,
  maxPrice,
  minArea,
  maxArea,
  furnishing,
  locality,
  amenities = [],
  sort = 'newest',
  page = 1,
  pageSize,
  limit = 24,
} = {}) {
  const client = requireSupabase();
  const resolvedPageSize = Math.min(100, Math.max(1, Number(pageSize) || Number(limit) || 24));
  const resolvedPage = Math.max(1, Number(page) || 1);
  const from = (resolvedPage - 1) * resolvedPageSize;
  let query = client.from('properties').select(`*, ${propertyImageSelect}`, { count: 'exact' })
    .eq('status', 'approved').eq('is_published', true);
  if (purpose) query = query.eq('purpose', purpose);
  if (type) query = query.eq('property_type', type);
  if (category) query = query.eq('category', category);
  if (city) {
    const searchTerm = safeSearchTerm(city.split(',')[0]);
    if (searchTerm) query = query.or(`city.ilike.%${searchTerm}%,locality.ilike.%${searchTerm}%`);
  }
  if (locality) {
    const localityTerm = safeSearchTerm(locality);
    if (localityTerm) query = query.ilike('locality', `%${localityTerm}%`);
  }
  if (bhk === '4+') query = query.gte('bhk', 4);
  else if (bhk && Number.isFinite(Number(bhk))) query = query.eq('bhk', Number(bhk));
  if (minPrice && Number.isFinite(Number(minPrice))) query = query.gte('price', Number(minPrice));
  if (maxPrice && Number.isFinite(Number(maxPrice))) query = query.lte('price', Number(maxPrice));
  if (minArea && Number.isFinite(Number(minArea))) query = query.gte('area', Number(minArea));
  if (maxArea && Number.isFinite(Number(maxArea))) query = query.lte('area', Number(maxArea));
  if (furnishing) query = query.eq('furnishing', furnishing);
  for (const amenity of amenities) query = query.contains('amenities', [amenity]);
  if (sort === 'price-low') query = query.order('price', { ascending: true });
  else if (sort === 'price-high') query = query.order('price', { ascending: false });
  else query = query.order('created_at', { ascending: false });

  const { data, error, count } = await query.range(from, from + resolvedPageSize - 1);
  if (error) throw new Error(error.message);
  const rows = await Promise.all((data || []).map(row => hydratePropertyImages(row, client)));
  return { data: rows.map(toPropertyView), count: count || 0, page: resolvedPage, pageSize: resolvedPageSize };
}

export async function getProperty(id) {
  if (!uuidPattern.test(id)) return null;
  const client = requireSupabase();
  const { data, error } = await client.from('properties').select(`*, ${propertyImageSelect}`).eq('id', id).maybeSingle();
  if (error) throw new Error(error.message);
  return data ? toPropertyView(await hydratePropertyImages(data, client)) : null;
}

export async function getPropertyPostingAccess() {
  const client = requireSupabase();
  const { data: { user }, error: authError } = await client.auth.getUser();
  if (authError) throw new Error(authError.message);
  if (!user) return { user: null, role: null };
  const { data: profile, error } = await client.from('profiles').select('role').eq('id', user.id).single();
  if (error) throw new Error(error.message);
  return { user, role: profile.role };
}

function getPropertyDraftPayload(values) {
  const listingType = values.listingType || values.listing_type || null;
  return {
    title: values.title?.trim() || null,
    description: values.description?.trim() || null,
    purpose: listingType === 'rent' || values.purpose === 'Rent' ? 'Rent' : listingType === 'sale' || values.purpose === 'Buy' ? 'Buy' : null,
    listing_type: listingType || (values.purpose === 'Rent' ? 'rent' : values.purpose === 'Buy' ? 'sale' : null),
    category: values.category || null,
    property_type: values.type || values.property_type || null,
    city: values.city?.trim() || null,
    locality: values.locality?.trim() || null,
    address: values.address?.trim() || null,
    price: values.price === '' || values.price == null ? null : Number(values.price),
    area: values.area === '' || values.area == null ? null : Number(values.area),
    bhk: values.bhk === '' || values.bhk == null ? null : Number(values.bhk),
    bathrooms: values.bathrooms === '' || values.bathrooms == null ? null : Number(values.bathrooms),
    furnishing: values.furnishing || 'Unfurnished',
    possession: values.possession || '',
    built_up_area: values.builtUpArea === '' || values.builtUpArea == null ? null : Number(values.builtUpArea),
    balconies: values.balconies === '' || values.balconies == null ? null : Number(values.balconies),
    floor: values.floor || null,
    total_floors: values.totalFloors === '' || values.totalFloors == null ? null : Number(values.totalFloors),
    security_deposit: values.securityDeposit === '' || values.securityDeposit == null ? null : Number(values.securityDeposit),
    facing: values.facing || null,
    amenities: Array.isArray(values.amenities) ? values.amenities : [],
    contact_name: values.contactName?.trim() || null,
    contact_role: values.contactRole || null,
    contact_phone: values.contactPhone?.trim() || null,
    contact_email: values.contactEmail?.trim() || null,
    status: 'draft',
    is_published: false,
  };
}

export async function savePropertyDraft(values, propertyId) {
  const client = requireSupabase();
  const { user, role } = await getPropertyPostingAccess();
  if (!user) throw new Error('Sign in before saving a property draft.');
  if (!['buyer', 'seller', 'agent'].includes(role)) throw new Error('Your account role does not have permission to post properties.');

  const payload = { ...getPropertyDraftPayload(values), owner_id: user.id };
  if (propertyId) {
    const { data, error } = await client.from('properties').update(payload)
      .eq('id', propertyId).eq('owner_id', user.id).select('id').single();
    if (error) throw new Error(error.message);
    return data.id;
  }
  const { data, error } = await client.from('properties').insert(payload).select('id').single();
  if (error) throw new Error(error.message);
  return data.id;
}

export async function getPropertyDraft(propertyId) {
  if (!uuidPattern.test(propertyId)) throw new Error('This property draft cannot be edited.');
  const client = requireSupabase();
  const { user, role } = await getPropertyPostingAccess();
  if (!user) throw new Error('Sign in before editing a property.');
  if (!['buyer', 'seller', 'agent'].includes(role)) throw new Error('Your account role does not have permission to post properties.');
  const { data, error } = await client.from('properties')
    .select(`*, ${propertyImageSelect}`)
    .eq('id', propertyId).eq('owner_id', user.id).in('status', ['draft', 'rejected']).single();
  if (error) throw new Error(error.message);
  return toPropertyView(await hydratePropertyImages(data, client));
}

export async function submitPropertyForApproval(propertyId) {
  const client = requireSupabase();
  const { user, role } = await getPropertyPostingAccess();
  if (!user) throw new Error('Sign in before submitting a property.');
  if (!['buyer', 'seller', 'agent'].includes(role)) throw new Error('Your account role does not have permission to post properties.');
  const { data, error } = await client.from('properties')
    .update({ status: 'pending', is_published: false })
    .eq('id', propertyId).eq('owner_id', user.id).select('id').single();
  if (error) throw new Error(error.message);
  return data.id;
}

function uploadFileWithProgress(file, path, accessToken, onProgress) {
  return new Promise((resolve, reject) => {
    const encodedPath = path.split('/').map(segment => encodeURIComponent(segment)).join('/');
    const request = new XMLHttpRequest();
    request.open('POST', `${supabaseUrl}/storage/v1/object/property-images/${encodedPath}`);
    request.setRequestHeader('apikey', supabaseAnonKey);
    request.setRequestHeader('Authorization', `Bearer ${accessToken}`);
    request.setRequestHeader('Content-Type', file.type);
    request.setRequestHeader('x-upsert', 'false');
    request.upload.onprogress = event => {
      if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100));
    };
    request.onerror = () => reject(new Error(`Could not upload ${file.name}. Check your connection and try again.`));
    request.onabort = () => reject(new Error(`Upload cancelled for ${file.name}.`));
    request.onload = () => {
      if (request.status >= 200 && request.status < 300) {
        onProgress(100);
        resolve();
        return;
      }
      let detail = '';
      try {
        detail = JSON.parse(request.responseText).message || '';
      } catch {
        detail = request.responseText;
      }
      reject(new Error(detail || `Upload failed for ${file.name} (${request.status}).`));
    };
    request.send(file);
  });
}

export async function uploadPropertyImage({ propertyId, file, onProgress = () => {} }) {
  const client = requireSupabase();
  const { data: { session }, error: sessionError } = await client.auth.getSession();
  if (sessionError) throw new Error(sessionError.message);
  if (!session) throw new Error('Sign in before uploading property images.');
  const safeName = file.name.normalize('NFKD').replace(/[^a-zA-Z0-9._-]/g, '-').slice(-80) || 'property-image';
  const path = `${session.user.id}/${propertyId}/${crypto.randomUUID()}-${safeName}`;

  await uploadFileWithProgress(file, path, session.access_token, onProgress);
  const { data, error } = await client.from('property_images')
    .insert({ property_id: propertyId, storage_path: path, alt_text: file.name })
    .select('id, storage_path, alt_text, sort_order').single();
  if (error) {
    const { error: cleanupError } = await client.storage.from('property-images').remove([path]);
    if (cleanupError) throw new Error(`${error.message} The uploaded file also needs cleanup: ${cleanupError.message}`);
    throw new Error(error.message);
  }
  const { data: signed, error: signedError } = await client.storage.from('property-images').createSignedUrl(path, 3600);
  if (signedError) throw new Error(signedError.message);
  return { ...data, url: signed.signedUrl };
}

export async function deletePropertyImage(image) {
  const client = requireSupabase();
  if (image.storage_path) {
    const { error } = await client.storage.from('property-images').remove([image.storage_path]);
    if (error) throw new Error(error.message);
  }
  const { error } = await client.from('property_images').delete().eq('id', image.id);
  if (error) throw new Error(error.message);
}

export async function listMyProperties(userId) {
  const client = requireSupabase();
  const { data, error } = await client.from('properties').select(`*, ${propertyImageSelect}`)
    .eq('owner_id', userId).order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  const rows = await Promise.all((data || []).map(row => hydratePropertyImages(row, client)));
  return rows.map(toPropertyView);
}

export async function getOwnerListingPerformance() {
  const { data, error } = await requireSupabase().rpc('get_owner_listing_performance');
  if (error) throw new Error(error.message);
  return data || [];
}

export async function createPropertyEnquiry(values) {
  const client = requireSupabase();
  const { data: { user }, error: authError } = await client.auth.getUser();
  if (authError) throw new Error(authError.message);
  const { error } = await client.from('enquiries').insert({
    property_id: values.propertyId,
    user_id: user?.id || null,
    name: values.name,
    phone: values.phone,
    message: values.message || '',
    enquiry_type: values.enquiryType === 'site_visit' ? 'site_visit' : 'property',
    preferred_visit_at: values.preferredVisitAt || null,
  });
  if (error) throw new Error(error.message);
}

async function getRequiredUser(userId) {
  if (userId) return { id: userId };
  const { data: { user }, error } = await requireSupabase().auth.getUser();
  if (error) throw new Error(error.message);
  if (!user) throw new Error('Sign in to access your EstateHub account data.');
  return user;
}

async function getPropertiesByIds(ids) {
  if (!ids.length) return [];
  const client = requireSupabase();
  const { data, error } = await client.from('properties')
    .select(`*, ${propertyImageSelect}`)
    .in('id', ids);
  if (error) throw new Error(error.message);
  const hydrated = await Promise.all((data || []).map(row => hydratePropertyImages(row, client)));
  const byId = new Map(hydrated.map(row => [row.id, toPropertyView(row)]));
  return ids.map(id => byId.get(id)).filter(Boolean);
}

export async function listFavoriteProperties(userId) {
  const user = await getRequiredUser(userId);
  const { data, error } = await requireSupabase().from('favorites')
    .select('property_id, created_at')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return getPropertiesByIds((data || []).map(row => row.property_id));
}

export async function listSavedSearches(userId) {
  const user = await getRequiredUser(userId);
  const { data, error } = await requireSupabase().from('saved_searches')
    .select('id, name, filters, alerts_enabled, created_at, updated_at')
    .eq('user_id', user.id)
    .order('updated_at', { ascending: false });
  if (error) throw new Error(error.message);
  return data || [];
}

export async function saveSearch({ name, filters, alertsEnabled = false }) {
  const user = await getRequiredUser();
  const { data, error } = await requireSupabase().from('saved_searches')
    .insert({ user_id: user.id, name, filters, alerts_enabled: alertsEnabled })
    .select('id, name, filters, alerts_enabled, created_at')
    .single();
  if (error) throw new Error(error.message);
  return data;
}

export async function deleteSavedSearch(searchId) {
  const user = await getRequiredUser();
  const { error } = await requireSupabase().from('saved_searches')
    .delete().eq('id', searchId).eq('user_id', user.id);
  if (error) throw new Error(error.message);
}

export async function recordRecentlyViewed(propertyId) {
  if (!uuidPattern.test(propertyId)) return;
  const user = await getRequiredUser();
  const { error } = await requireSupabase().from('recently_viewed').upsert({
    user_id: user.id,
    property_id: propertyId,
    viewed_at: new Date().toISOString(),
  }, { onConflict: 'user_id,property_id' });
  if (error) throw new Error(error.message);
}

export async function listRecentlyViewed(limit = 12, userId) {
  const user = await getRequiredUser(userId);
  const { data, error } = await requireSupabase().from('recently_viewed')
    .select('property_id, viewed_at')
    .eq('user_id', user.id)
    .order('viewed_at', { ascending: false })
    .limit(Math.min(50, Math.max(1, limit)));
  if (error) throw new Error(error.message);
  return getPropertiesByIds((data || []).map(row => row.property_id));
}

export async function listMyEnquiries({ received = false, limit = 50, userId } = {}) {
  const user = await getRequiredUser(userId);
  let query = requireSupabase().from('enquiries')
    .select('id, property_id, name, phone, message, enquiry_type, preferred_visit_at, created_at, user_id, properties!inner(title, city, locality, owner_id)')
    .order('created_at', { ascending: false })
    .limit(Math.min(100, Math.max(1, limit)));
  query = received
    ? query.eq('properties.owner_id', user.id)
    : query.eq('user_id', user.id);
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data || [];
}

export async function listMyNotifications(limit = 50, userId) {
  const user = await getRequiredUser(userId);
  const { data, error } = await requireSupabase().from('notifications')
    .select('id, title, body, kind, read_at, created_at')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(Math.min(100, Math.max(1, limit)));
  if (error) throw new Error(error.message);
  return data || [];
}

export async function markNotificationRead(notificationId) {
  const user = await getRequiredUser();
  const { error } = await requireSupabase().from('notifications')
    .update({ read_at: new Date().toISOString() })
    .eq('id', notificationId).eq('user_id', user.id);
  if (error) throw new Error(error.message);
}

export async function updateMyProfile(values) {
  const user = await getRequiredUser();
  const profileUpdates = {
    full_name: values.full_name?.trim() || '',
    phone: values.phone?.trim() || null,
  };
  if (Object.hasOwn(values, 'avatar_url')) profileUpdates.avatar_url = values.avatar_url?.trim() || null;
  const { data, error } = await requireSupabase().from('profiles')
    .update(profileUpdates)
    .eq('id', user.id)
    .select('id, full_name, email, role, phone, avatar_url')
    .single();
  if (error) throw new Error(error.message);
  return data;
}

export async function reportProperty({ propertyId, reason }) {
  const user = await getRequiredUser();
  const { error } = await requireSupabase().from('listing_reports').insert({
    property_id: propertyId,
    reporter_id: user.id,
    reason: reason.trim(),
  });
  if (error) throw new Error(error.message);
}

export async function createProjectEnquiry(values) {
  const client = requireSupabase();
  const { data: { user }, error: authError } = await client.auth.getUser();
  if (authError) throw new Error(authError.message);
  const { error } = await client.from('project_enquiries').insert({
    project_id: values.projectId || null,
    user_id: user?.id || null,
    name: values.name,
    phone: values.phone,
    interest: values.interest || '',
  });
  if (error) throw new Error(error.message);
}

export async function listProjects(filters = {}) {
  const client = requireSupabase();
  let query = client.from('projects')
    .select('*, developers(id, name, slug, logo_url, contact_email, contact_phone)')
    .eq('is_published', true)
    .order('created_at', { ascending: false });
  const searchTerm = safeSearchTerm(filters.search);
  if (searchTerm) query = query.or(`name.ilike.%${searchTerm}%,developer_name.ilike.%${searchTerm}%,city.ilike.%${searchTerm}%,locality.ilike.%${searchTerm}%`);
  if (filters.city) {
    const cityTerm = safeSearchTerm(filters.city);
    if (cityTerm) query = query.ilike('city', `%${cityTerm}%`);
  }
  if (filters.status) query = query.eq('status', filters.status);
  if (filters.configuration) query = query.contains('configurations', [filters.configuration]);
  if (filters.minPrice && Number.isFinite(Number(filters.minPrice))) query = query.gte('price_from', Number(filters.minPrice));
  if (filters.maxPrice && Number.isFinite(Number(filters.maxPrice))) query = query.lte('price_from', Number(filters.maxPrice));
  if (filters.developerId) query = query.eq('developer_id', filters.developerId);
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data || []).map(toProjectView);
}

export async function getProject(identifier) {
  const client = requireSupabase();
  let query = client.from('projects').select('*, developers(*)');
  query = uuidPattern.test(identifier) ? query.eq('id', identifier) : query.eq('slug', identifier);
  const { data, error } = await query.maybeSingle();
  if (error) throw new Error(error.message);
  return data ? toProjectView(data) : null;
}

export async function listDevelopers(filters = {}) {
  const client = requireSupabase();
  let query = client.from('developers').select('*').eq('is_published', true).order('name');
  const searchTerm = safeSearchTerm(filters.search);
  if (searchTerm) query = query.or(`name.ilike.%${searchTerm}%,about.ilike.%${searchTerm}%,city.ilike.%${searchTerm}%`);
  if (filters.city) {
    const cityTerm = safeSearchTerm(filters.city);
    if (cityTerm) query = query.ilike('city', `%${cityTerm}%`);
  }
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data || [];
}

export async function getDeveloper(identifier) {
  const client = requireSupabase();
  let query = client.from('developers').select('*');
  query = uuidPattern.test(identifier) ? query.eq('id', identifier) : query.eq('slug', identifier);
  const { data, error } = await query.maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

export async function getPublishedSiteContent(contentKey) {
  const { data, error } = await requireSupabase().from('site_content')
    .select('content_key, content')
    .eq('content_key', contentKey)
    .eq('is_published', true)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data?.content || null;
}

export async function listActiveLocations(limit = 12) {
  const { data, error } = await requireSupabase().from('locations')
    .select('id, city, locality, state')
    .eq('is_active', true)
    .order('city')
    .order('locality')
    .limit(Math.min(50, Math.max(1, limit)));
  if (error) throw new Error(error.message);
  return data || [];
}
