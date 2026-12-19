import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, ImagePlus, MapPin, Trash2 } from 'lucide-react';
import { Button, Container, Input, Select, Skeleton } from '../components/ui/index.js';
import {
  deletePropertyImage,
  getPropertyDraft,
  getPropertyPostingAccess,
  savePropertyDraft,
  submitPropertyForApproval,
  uploadPropertyImage,
} from '../services/marketplace.js';

const steps = ['Listing', 'Location', 'Details', 'Price & description', 'Photos', 'Contact', 'Preview'];
const stepFields = [
  ['listingType', 'category', 'type'],
  ['city', 'locality'],
  ['area'],
  ['title', 'price', 'description'],
  [],
  ['contactName', 'contactRole', 'contactPhone'],
  [],
];
const allowedRoles = ['buyer', 'seller', 'agent'];
const maxImages = 10;
const maxImageBytes = 10 * 1024 * 1024;
const acceptedImageTypes = ['image/jpeg', 'image/png', 'image/webp'];

function mapPropertyToForm(property) {
  return {
    listingType: property.listing_type || (property.purpose === 'Rent' ? 'rent' : property.purpose === 'Buy' ? 'sale' : ''),
    category: property.category || 'Residential',
    type: property.type || '',
    city: property.city || '',
    locality: property.locality || '',
    address: property.address || '',
    bhk: property.bhk == null ? '' : String(property.bhk),
    bathrooms: property.bathrooms == null ? '' : String(property.bathrooms),
    area: property.area == null ? '' : String(property.area),
    builtUpArea: property.built_up_area == null ? '' : String(property.built_up_area),
    furnishing: property.furnishing || 'Unfurnished',
    floor: property.floor || '',
    totalFloors: property.total_floors == null ? '' : String(property.total_floors),
    balconies: property.balconies == null ? '' : String(property.balconies),
    facing: property.facing || '',
    possession: property.possession || '',
    securityDeposit: property.security_deposit == null ? '' : String(property.security_deposit),
    price: property.price == null ? '' : String(property.price),
    title: property.title || '',
    description: property.description || '',
    amenities: property.amenities || [],
    contactName: property.contact_name || '',
    contactRole: property.contact_role || '',
    contactPhone: property.contact_phone || '',
    contactEmail: property.contact_email || '',
  };
}

export default function SellPage() {
  const { id: routeDraftId } = useParams();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(true);
  const [access, setAccess] = useState(null);
  const [accessError, setAccessError] = useState('');
  const [draftId, setDraftId] = useState('');
  const [pendingImages, setPendingImages] = useState([]);
  const [savedImages, setSavedImages] = useState([]);
  const [previewValues, setPreviewValues] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [fileError, setFileError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [removingImageId, setRemovingImageId] = useState('');
  const previewUrls = useRef(new Set());
  const loadedDraftId = useRef('');
  const {
    register,
    trigger,
    getValues,
    setValue,
    watch,
    formState: { errors },
  } = useForm({ defaultValues: { category: 'Residential', furnishing: 'Unfurnished', amenities: [] } });
  const watchedValues = watch();
  const values = step === steps.length - 1 && previewValues ? previewValues : watchedValues;
  const isRent = values.listingType === 'rent';
  const propertyTypes = values.category === 'Commercial'
    ? ['Office', 'Shop', 'Warehouse', 'Co-working space']
    : ['Apartment', 'Independent house', 'Villa', 'Plot', 'Builder floor'];

  useEffect(() => () => {
    previewUrls.current.forEach(url => URL.revokeObjectURL(url));
    previewUrls.current.clear();
  }, []);

  useEffect(() => {
    let active = true;
    async function loadAccessAndDraft() {
      setLoading(true);
      setAccessError('');
      try {
        const account = await getPropertyPostingAccess();
        if (!active) return;
        if (!account.user) {
          setAccess({ ...account, permitted: false, needsSignIn: true });
          return;
        }
        if (!allowedRoles.includes(account.role)) {
          setAccess({ ...account, permitted: false, needsSignIn: false });
          return;
        }
        setAccess({ ...account, permitted: true, needsSignIn: false });
        if (routeDraftId && loadedDraftId.current !== routeDraftId) {
          const draft = await getPropertyDraft(routeDraftId);
          if (!active) return;
          if (draft.status === 'Pending' || draft.status === 'Approved') {
            throw new Error('This listing has already been submitted and can no longer be edited.');
          }
          Object.entries(mapPropertyToForm(draft)).forEach(([key, value]) => setValue(key, value));
          setDraftId(routeDraftId);
          setSavedImages(draft.images || []);
          loadedDraftId.current = routeDraftId;
        }
      } catch (loadError) {
        if (active) setAccessError(loadError.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadAccessAndDraft();
    return () => { active = false; };
  }, [routeDraftId, setValue]);

  function registerRequired(field, label, options = {}) {
    return register(field, {
      required: `${label} is required`,
      ...options,
    });
  }

  async function continueStep() {
    setError('');
    setMessage('');
    setFileError('');
    const fields = stepFields[step];
    if (fields.length && !(await trigger(fields))) return;
    if (step === 4 && savedImages.length + pendingImages.length === 0) {
      setFileError('Add at least one property image before continuing.');
      return;
    }
    if (step === steps.length - 2) {
      const currentValues = getValues();
      setPreviewValues({
        ...currentValues,
        amenities: [...(currentValues.amenities || [])],
      });
    }
    setStep(current => Math.min(current + 1, steps.length - 1));
  }

  async function uploadPendingFiles(propertyId) {
    const queue = [...pendingImages];
    for (const item of queue) {
      setPendingImages(current => current.map(image => image.id === item.id ? { ...image, status: 'uploading', progress: 0, error: '' } : image));
      try {
        const saved = await uploadPropertyImage({
          propertyId,
          file: item.file,
          onProgress: progress => setPendingImages(current => current.map(image => image.id === item.id ? { ...image, progress } : image)),
        });
        URL.revokeObjectURL(item.preview);
        previewUrls.current.delete(item.preview);
        setSavedImages(current => [...current, saved]);
        setPendingImages(current => current.filter(image => image.id !== item.id));
      } catch (uploadError) {
        setPendingImages(current => current.map(image => image.id === item.id ? { ...image, status: 'error', error: uploadError.message } : image));
        throw uploadError;
      }
    }
  }

  async function saveDraft() {
    setIsSaving(true);
    setError('');
    setMessage('');
    try {
      const propertyId = await savePropertyDraft(getValues(), draftId || undefined);
      setDraftId(propertyId);
      loadedDraftId.current = propertyId;
      if (!routeDraftId) navigate(`/sell/${propertyId}`, { replace: true });
      await uploadPendingFiles(propertyId);
      setMessage('Draft saved. You can continue editing or return to your dashboard.');
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setIsSaving(false);
    }
  }

  async function submitListing(data) {
    setIsSubmitting(true);
    setError('');
    setMessage('');
    setFileError('');
    try {
      for (let index = 0; index < stepFields.length; index += 1) {
        const fields = stepFields[index];
        if (fields.length && !(await trigger(fields))) {
          setStep(index);
          return;
        }
      }
      if (!savedImages.length && !pendingImages.length) {
        setStep(4);
        setFileError('Add at least one property image before submitting.');
        setIsSubmitting(false);
        return;
      }
      const propertyId = await savePropertyDraft(data, draftId || undefined);
      setDraftId(propertyId);
      await uploadPendingFiles(propertyId);
      await submitPropertyForApproval(propertyId);
      setMessage('');
      setStep(steps.length);
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  function addImageFiles(event) {
    const selected = Array.from(event.target.files || []);
    event.target.value = '';
    setFileError('');
    const availableSlots = maxImages - savedImages.length - pendingImages.length;
    if (selected.length > availableSlots) {
      setFileError(`You can add up to ${maxImages} images to a listing.`);
      return;
    }
    const invalid = selected.find(file => !acceptedImageTypes.includes(file.type) || file.size > maxImageBytes);
    if (invalid) {
      setFileError(`${invalid.name} is not a supported image. Use JPG, PNG or WebP under 10 MB.`);
      return;
    }
    const additions = selected.map((file, index) => {
      const preview = URL.createObjectURL(file);
      previewUrls.current.add(preview);
      return { id: `${Date.now()}-${index}-${file.name}`, file, preview, progress: 0, status: 'ready', error: '' };
    });
    setPendingImages(current => [...current, ...additions]);
  }

  function removePendingImage(imageId) {
    const image = pendingImages.find(item => item.id === imageId);
    if (image) {
      URL.revokeObjectURL(image.preview);
      previewUrls.current.delete(image.preview);
      setPendingImages(current => current.filter(item => item.id !== imageId));
    }
  }

  async function removeSavedImage(image) {
    if (!image.id) {
      setFileError('This image cannot be removed until the property schema migration is applied.');
      return;
    }
    setRemovingImageId(image.id);
    setFileError('');
    try {
      await deletePropertyImage(image);
      setSavedImages(current => current.filter(item => item.id !== image.id));
    } catch (removeError) {
      setFileError(removeError.message);
    } finally {
      setRemovingImageId('');
    }
  }

  function setAmenity(amenity, checked) {
    const current = getValues('amenities') || [];
    setValue('amenities', checked ? [...new Set([...current, amenity])] : current.filter(item => item !== amenity), { shouldDirty: true });
  }

  const allImages = [...savedImages, ...pendingImages];

  if (loading) return <Container className="py-12"><Skeleton className="h-[520px] rounded-3xl" /></Container>;
  if (accessError) return <Container className="py-24 text-center"><h1 className="font-display text-2xl font-extrabold">We couldn’t open this listing</h1><p role="alert" className="mt-3 text-sm text-danger">{accessError}</p><Link to="/dashboard" className="mt-5 inline-block text-sm font-bold text-navy">Go to dashboard</Link></Container>;
  if (access?.needsSignIn) return (
    <Container className="py-24 text-center">
      <h1 className="font-display text-2xl font-extrabold">Sign in to post a property</h1>
      <p className="mt-2 text-sm text-muted">Your listing will be saved privately as a draft until you submit it for review.</p>
      <Button as={Link} to="/login?redirect=%2Fsell" className="mt-5">Sign in to continue</Button>
    </Container>
  );
  if (!access?.permitted) return (
    <Container className="py-24 text-center">
      <h1 className="font-display text-2xl font-extrabold">Property posting is unavailable</h1>
      <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-muted">Posting is limited to authenticated buyer, seller or agent accounts. Your role is {access?.role || 'not assigned'}.</p>
      <Link to="/dashboard" className="mt-5 inline-block text-sm font-bold text-navy">Return to dashboard</Link>
    </Container>
  );

  if (step === steps.length) return (
    <Container className="max-w-2xl py-20 text-center">
      <span className="mx-auto inline-flex rounded-2xl bg-success-soft p-4 text-success"><CheckCircle2 size={32} /></span>
      <h1 className="mt-5 font-display text-3xl font-extrabold">Submitted for review</h1>
      <p className="mt-3 text-sm leading-6 text-muted">Your listing is pending admin approval. It is not published and won’t appear in public search until an administrator approves and publishes it.</p>
      <Button as={Link} to="/dashboard" className="mt-6">View your dashboard</Button>
    </Container>
  );

  return (
    <Container className="pb-14 pt-8">
      <Link to="/dashboard" className="inline-flex items-center gap-2 text-xs font-bold text-muted"><ArrowLeft size={15} />Back to dashboard</Link>
      <div className="mx-auto mt-6 grid max-w-6xl gap-8 lg:grid-cols-[.72fr_1.28fr]">
        <aside>
          <p className="eyebrow">LIST YOUR PROPERTY</p>
          <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">Put your property in the right light.</h1>
          <p className="mt-3 text-sm leading-6 text-muted">Save a private draft as you go, preview all details, then submit it for admin review.</p>
          <div className="mt-7 space-y-3">
            {steps.map((label, index) => <button key={label} type="button" onClick={() => index < step && setStep(index)} disabled={index >= step} className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left ${index === step ? 'bg-white shadow-sm' : ''}`}>
              <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${index < step ? 'bg-success-soft text-success' : index === step ? 'bg-gold text-navy' : 'bg-soft-gray text-muted'}`}>{index < step ? '✓' : index + 1}</span>
              <span className={`text-xs font-semibold ${index === step ? 'text-navy' : 'text-muted'}`}>{label}</span>
            </button>)}
          </div>
          <div className="mt-7 rounded-2xl bg-soft-gray p-4 text-xs leading-5 text-muted">
            Drafts and uploaded images are private to you. Only an administrator can approve and publish a listing.
          </div>
        </aside>

        <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-8">
          <div className="mb-6 flex items-start justify-between gap-4">
            <div><p className="text-[10px] font-bold uppercase tracking-widest text-muted">STEP {step + 1} OF {steps.length}</p><h2 className="mt-1 font-display text-2xl font-extrabold">{steps[step]}</h2></div>
            {draftId && <span className="rounded-full bg-soft-gray px-3 py-1.5 text-[10px] font-bold text-muted">Draft saved</span>}
          </div>

          <form onSubmit={event => { event.preventDefault(); submitListing(getValues()); }} noValidate>
            {step === 0 && <div className="space-y-6">
              <fieldset><legend className="mb-3 text-xs font-bold text-navy">What would you like to do?</legend><div className="grid grid-cols-2 gap-3">{[['sale', 'Sell property'], ['rent', 'Rent property']].map(([value, label]) => <label key={value} className="cursor-pointer"><input type="radio" value={value} {...registerRequired('listingType', 'Listing type')} className="peer sr-only" /><span className="block rounded-xl border border-line px-4 py-4 text-center text-sm font-semibold peer-checked:border-gold peer-checked:bg-gold/10 peer-checked:text-navy">{label}</span></label>)}</div>{errors.listingType && <p className="mt-2 text-xs text-danger">{errors.listingType.message}</p>}</fieldset>
              <fieldset><legend className="mb-3 text-xs font-bold text-navy">Property category</legend><div className="grid grid-cols-2 gap-3">{['Residential', 'Commercial'].map(category => <label key={category} className="cursor-pointer"><input type="radio" value={category} {...registerRequired('category', 'Property category')} className="peer sr-only" /><span className="block rounded-xl border border-line px-4 py-3 text-center text-sm font-semibold peer-checked:border-gold peer-checked:bg-gold/10 peer-checked:text-navy">{category}</span></label>)}</div>{errors.category && <p className="mt-2 text-xs text-danger">{errors.category.message}</p>}</fieldset>
              <Select label="Property type" {...registerRequired('type', 'Property type')} options={[{ value: '', label: 'Choose a property type' }, ...propertyTypes]} error={errors.type?.message} />
            </div>}

            {step === 1 && <div className="space-y-5">
              <span className="inline-flex rounded-xl bg-gold/10 p-3 text-navy"><MapPin size={20} /></span>
              <p className="text-sm text-muted">Add the city and locality where the property is situated.</p>
              <Input label="City" placeholder="e.g. Bengaluru" {...registerRequired('city', 'City')} error={errors.city?.message} />
              <Input label="Locality or neighbourhood" placeholder="e.g. Whitefield" {...registerRequired('locality', 'Locality')} error={errors.locality?.message} />
              <Input label="Street address (optional)" placeholder="Building, street or landmark" {...register('address')} />
            </div>}

            {step === 2 && <div className="space-y-5">
              <p className="text-sm text-muted">Add the key specifications. Details not relevant to your property can be left blank.</p>
              <div className="grid gap-4 sm:grid-cols-2">
                {values.category !== 'Commercial' && <Select label="Bedrooms" {...register('bhk')} options={[{ value: '', label: 'Select BHK' }, { value: '1', label: '1 BHK' }, { value: '2', label: '2 BHK' }, { value: '3', label: '3 BHK' }, { value: '4', label: '4 BHK' }, { value: '5', label: '5+ BHK' }]} />}
                <Input label="Bathrooms" type="number" min="0" max="30" {...register('bathrooms', { min: { value: 0, message: 'Cannot be negative' }, max: { value: 30, message: 'Maximum is 30' } })} error={errors.bathrooms?.message} />
                  <Input label="Carpet area (sq. ft.)" type="number" min="1" {...registerRequired('area', 'Carpet area', { setValueAs: value => value === '' ? '' : Number(value), min: { value: 1, message: 'Area must be positive' } })} error={errors.area?.message} />
                  <Input label="Built-up area (sq. ft.)" type="number" min="1" {...register('builtUpArea', { setValueAs: value => value === '' ? '' : Number(value), min: { value: 1, message: 'Area must be positive' } })} error={errors.builtUpArea?.message} />
                <Select label="Furnishing" {...register('furnishing')} options={['Unfurnished', 'Semi-furnished', 'Fully furnished']} />
                <Input label="Floor" placeholder="e.g. 4" {...register('floor')} />
                <Input label="Total floors" type="number" min="1" {...register('totalFloors', { min: { value: 1, message: 'Must be at least one' } })} error={errors.totalFloors?.message} />
                <Input label="Balconies" type="number" min="0" max="30" {...register('balconies', { min: { value: 0, message: 'Cannot be negative' }, max: { value: 30, message: 'Maximum is 30' } })} error={errors.balconies?.message} />
                <Input label="Facing" placeholder="e.g. East" {...register('facing')} />
                <Input label="Possession" placeholder="e.g. Ready to move" {...register('possession')} />
                {isRent && <Input label="Security deposit (₹)" type="number" min="0" {...register('securityDeposit', { min: { value: 0, message: 'Cannot be negative' } })} error={errors.securityDeposit?.message} />}
              </div>
              <fieldset><legend className="mb-3 text-xs font-bold text-navy">Amenities</legend><div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{['Lift', 'Parking', 'Swimming pool', 'Gym', 'Clubhouse', 'Garden', 'Power backup', 'Security'].map(amenity => <label key={amenity} className="flex items-center gap-2 text-xs text-charcoal"><input type="checkbox" checked={(values.amenities || []).includes(amenity)} onChange={event => setAmenity(amenity, event.target.checked)} className="h-4 w-4 accent-gold" />{amenity}</label>)}</div></fieldset>
            </div>}

            {step === 3 && <div className="space-y-5">
              <p className="text-sm text-muted">Set a clear title, expected {isRent ? 'monthly rent' : 'sale price'} and helpful description.</p>
              <Input label="Listing title" placeholder="e.g. Bright 3 BHK apartment near the metro" {...registerRequired('title', 'Listing title', { minLength: { value: 4, message: 'Use at least 4 characters' }, maxLength: { value: 140, message: 'Keep the title under 140 characters' } })} error={errors.title?.message} />
              <Input label={isRent ? 'Monthly rent (₹)' : 'Expected price (₹)'} type="number" min="1" {...registerRequired('price', 'Price', { setValueAs: value => value === '' ? '' : Number(value), min: { value: 1, message: 'Price must be positive' } })} error={errors.price?.message} />
              <label className="block text-xs font-bold text-navy">Description<textarea rows="6" placeholder="Describe the home, its layout and what makes the location useful." {...registerRequired('description', 'Description', { minLength: { value: 20, message: 'Please add at least 20 characters' }, maxLength: { value: 5000, message: 'Keep the description under 5,000 characters' } })} className="filter-input mt-2 resize-y" />{errors.description && <span className="mt-1 block text-xs text-danger">{errors.description.message}</span>}</label>
            </div>}

            {step === 4 && <div className="space-y-5">
              <div><span className="inline-flex rounded-xl bg-gold/10 p-3 text-navy"><ImagePlus size={20} /></span><p className="mt-3 text-sm leading-6 text-muted">Add up to {maxImages} JPG, PNG or WebP photos (10 MB max each). Images stay private while your listing is a draft or awaiting review.</p></div>
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-surface px-5 py-8 text-center transition hover:border-gold">
                <ImagePlus size={24} className="text-navy" /><span className="mt-2 text-sm font-bold text-navy">Choose property photos</span><span className="mt-1 text-[10px] text-muted">{savedImages.length + pendingImages.length} / {maxImages} selected</span>
                <input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={addImageFiles} className="sr-only" />
              </label>
              {fileError && <p role="alert" className="rounded-lg bg-danger-soft p-3 text-xs text-danger">{fileError}</p>}
              <div className="grid gap-3 sm:grid-cols-2">{allImages.map(image => {
                const isPending = Boolean(image.file);
                return <div key={image.id} className="overflow-hidden rounded-xl border border-line">
                  <img src={image.preview || image.url} alt={image.alt_text || image.file?.name || 'Property preview'} className="h-36 w-full bg-soft-gray object-cover" />
                  <div className="flex items-center justify-between gap-2 p-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[10px] font-semibold text-charcoal">{image.file?.name || image.alt_text || 'Uploaded property image'}</p>
                      {isPending && image.status === 'uploading' && <div className="mt-2"><progress max="100" value={image.progress} className="h-1.5 w-full accent-gold" /><p className="mt-1 text-[9px] text-muted">Uploading {image.progress}%</p></div>}
                      {image.error && <p role="alert" className="mt-1 text-[9px] text-danger">{image.error}</p>}
                      {!isPending && <p className="mt-1 text-[9px] text-success">Saved to private storage</p>}
                    </div>
                    <button type="button" aria-label="Remove image" disabled={image.status === 'uploading' || removingImageId === image.id} onClick={() => isPending ? removePendingImage(image.id) : removeSavedImage(image)} className="rounded-lg p-2 text-muted hover:bg-danger-soft hover:text-danger disabled:opacity-50"><Trash2 size={15} /></button>
                  </div>
                </div>;
              })}</div>
            </div>}

            {step === 5 && <div className="space-y-5">
              <p className="text-sm leading-6 text-muted">These details will be shared with interested home seekers after the listing is approved and published.</p>
              <Input label="Owner or agent name" {...registerRequired('contactName', 'Contact name', { minLength: { value: 2, message: 'Enter at least 2 characters' } })} error={errors.contactName?.message} />
              <Select label="Contact role" {...registerRequired('contactRole', 'Contact role')} options={[{ value: '', label: 'Choose role' }, { value: 'Owner', label: 'Owner' }, { value: 'Agent', label: 'Agent' }, { value: 'Builder', label: 'Builder' }]} error={errors.contactRole?.message} />
              <Input label="Contact phone" type="tel" {...registerRequired('contactPhone', 'Contact phone', { pattern: { value: /^[0-9+() -]{8,18}$/, message: 'Enter a valid phone number' } })} error={errors.contactPhone?.message} />
              <Input label="Contact email (optional)" type="email" {...register('contactEmail', { pattern: { value: /^\S+@\S+\.\S+$/, message: 'Enter a valid email address' } })} error={errors.contactEmail?.message} />
            </div>}

            {step === 6 && <div className="space-y-6">
              <p className="text-sm leading-6 text-muted">Review your listing. Use Edit to go back to any step before submitting.</p>
              <div className="rounded-2xl bg-surface p-5">
                <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-[9px] font-bold uppercase tracking-widest text-navy">{isRent ? 'FOR RENT' : 'FOR SALE'} · {values.category}</p><h3 className="mt-2 font-display text-xl font-extrabold">{values.title || 'Untitled draft'}</h3><p className="mt-1 flex items-center gap-1 text-xs text-muted"><MapPin size={13} />{[values.locality, values.city].filter(Boolean).join(', ') || 'Location not set'}</p></div><p className="font-display text-xl font-extrabold text-navy">{values.price ? formatPrice(Number(values.price), isRent ? 'Rent' : 'Buy') : 'Price on request'}</p></div>
                <div className="mt-5 grid grid-cols-2 gap-3 text-xs sm:grid-cols-3">
                  <p><span className="text-muted">Type: </span>{values.type || 'Not set'}</p>
                  <p><span className="text-muted">Address: </span>{values.address || 'Not provided'}</p>
                  <p><span className="text-muted">Carpet area: </span>{values.area ? `${values.area} sq. ft.` : 'Not set'}</p>
                  <p><span className="text-muted">Built-up area: </span>{values.builtUpArea ? `${values.builtUpArea} sq. ft.` : 'Not provided'}</p>
                  <p><span className="text-muted">BHK: </span>{values.bhk || 'N/A'}</p>
                  <p><span className="text-muted">Bathrooms: </span>{values.bathrooms || 'Not provided'}</p>
                  <p><span className="text-muted">Balconies: </span>{values.balconies || 'Not provided'}</p>
                  <p><span className="text-muted">Floor: </span>{values.floor || 'Not provided'}</p>
                  <p><span className="text-muted">Total floors: </span>{values.totalFloors || 'Not provided'}</p>
                  <p><span className="text-muted">Furnishing: </span>{values.furnishing || 'Not set'}</p>
                  <p><span className="text-muted">Facing: </span>{values.facing || 'Not provided'}</p>
                  <p><span className="text-muted">Possession: </span>{values.possession || 'Not provided'}</p>
                  {isRent && <p><span className="text-muted">Security deposit: </span>{values.securityDeposit ? formatPrice(Number(values.securityDeposit)) : 'Not provided'}</p>}
                  <p><span className="text-muted">Contact: </span>{values.contactName || 'Not set'}{values.contactRole ? ` · ${values.contactRole}` : ''}</p>
                  <p><span className="text-muted">Phone: </span>{values.contactPhone || 'Not provided'}</p>
                  {values.contactEmail && <p><span className="text-muted">Email: </span>{values.contactEmail}</p>}
                </div>
                <p className="mt-4 whitespace-pre-line text-xs leading-5 text-muted">{values.description || 'Description not added yet.'}</p>
                {values.amenities?.length > 0 && <p className="mt-3 text-xs"><span className="font-bold text-navy">Amenities: </span>{values.amenities.join(', ')}</p>}
                <div className="mt-4 flex flex-wrap gap-2">{allImages.map(image => <img key={image.id} src={image.preview || image.url} alt="" className="h-16 w-20 rounded-lg object-cover" />)}</div>
              </div>
              <div className="flex flex-wrap gap-2">{steps.slice(0, 6).map((label, index) => <Button key={label} type="button" variant="secondary" size="xs" onClick={() => setStep(index)}>Edit {label}</Button>)}</div>
              <p className="rounded-xl bg-gold/10 p-4 text-xs leading-5 text-navy">Submitting changes the status to pending. Only an administrator can approve and publish this property.</p>
            </div>}

            {error && <p role="alert" className="mt-5 rounded-lg bg-danger-soft p-3 text-xs text-danger">{error}</p>}
            {message && <p role="status" className="mt-5 rounded-lg bg-success-soft p-3 text-xs text-success">{message}</p>}
            <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
              <div>{step > 0 && <Button type="button" variant="ghost" onClick={() => { setError(''); setStep(current => current - 1); }}><ArrowLeft size={14} />Back</Button>}</div>
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="secondary" onClick={saveDraft} loading={isSaving} disabled={isSubmitting}>Save draft</Button>
                {step < steps.length - 1
                  ? <Button type="button" onClick={continueStep}><span>Continue</span><ArrowRight size={14} /></Button>
                  : <Button type="submit" loading={isSubmitting} disabled={isSaving}>Submit for admin approval <ArrowRight size={14} /></Button>}
              </div>
            </div>
          </form>
        </section>
      </div>
    </Container>
  );
}
