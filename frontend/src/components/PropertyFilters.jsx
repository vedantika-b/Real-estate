import { useId } from 'react';
import { Input, Select } from './ui/index.js';
import { cities } from '../data/properties.js';

const amenityOptions = ['Swimming pool', 'Gym', 'Clubhouse', 'Garden', 'Parking', 'Lift'];

export default function PropertyFilters({ filters, category, purpose, onChange, onClear }) {
  const cityOptionsId = useId();
  const propertyTypes = category === 'Commercial'
    ? ['Office', 'Shop', 'Warehouse', 'Co-working space']
    : ['Apartment', 'Independent house', 'Villa', 'Plot', 'Builder floor'];

  function toggleAmenity(amenity, checked) {
    const next = checked
      ? [...filters.amenities, amenity]
      : filters.amenities.filter(item => item !== amenity);
    onChange('amenities', next);
  }

  return (
    <div className="space-y-5">
      <Input
        label="City or locality"
        value={filters.city}
        onChange={event => onChange('city', event.target.value)}
        placeholder="City, locality or landmark"
        autoComplete="off"
        list={cityOptionsId}
      />
      <datalist id={cityOptionsId}>
        {cities.map(city => <option key={city.name} value={city.name} />)}
      </datalist>
      <Select
        label="Property type"
        value={filters.type}
        onChange={event => onChange('type', event.target.value)}
        options={[{ value: '', label: 'All property types' }, ...propertyTypes]}
      />
      <Select
        label="Bedrooms"
        value={filters.bhk}
        onChange={event => onChange('bhk', event.target.value)}
        options={[{ value: '', label: 'Any BHK' }, { value: '1', label: '1 BHK' }, { value: '2', label: '2 BHK' }, { value: '3', label: '3 BHK' }, { value: '4+', label: '4+ BHK' }]}
      />
      <fieldset>
        <legend className="mb-2 text-xs font-bold text-navy">Price range {purpose === 'Rent' ? '(monthly)' : ''}</legend>
        <div className="grid grid-cols-2 gap-2">
          <Input label="Minimum" type="number" min="0" value={filters.minPrice} onChange={event => onChange('minPrice', event.target.value)} placeholder="₹ Min" />
          <Input label="Maximum" type="number" min="0" value={filters.maxPrice} onChange={event => onChange('maxPrice', event.target.value)} placeholder="₹ Max" />
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-2 text-xs font-bold text-navy">Area (sq. ft.)</legend>
        <div className="grid grid-cols-2 gap-2">
          <Input label="Minimum" type="number" min="0" value={filters.minArea} onChange={event => onChange('minArea', event.target.value)} placeholder="Min area" />
          <Input label="Maximum" type="number" min="0" value={filters.maxArea} onChange={event => onChange('maxArea', event.target.value)} placeholder="Max area" />
        </div>
      </fieldset>
      <Select
        label="Furnishing"
        value={filters.furnishing}
        onChange={event => onChange('furnishing', event.target.value)}
        options={[{ value: '', label: 'Any furnishing' }, 'Unfurnished', 'Semi-furnished', 'Fully furnished']}
      />
      <fieldset>
        <legend className="mb-3 text-xs font-bold text-navy">Amenities</legend>
        <div className="grid grid-cols-2 gap-x-3 gap-y-2">
          {amenityOptions.map(amenity => (
            <label key={amenity} className="flex items-center gap-2 text-xs text-charcoal">
              <input
                type="checkbox"
                checked={filters.amenities.includes(amenity)}
                onChange={event => toggleAmenity(amenity, event.target.checked)}
                className="h-4 w-4 accent-gold"
              />
              {amenity}
            </label>
          ))}
        </div>
      </fieldset>
      <button type="button" onClick={onClear} className="text-xs font-bold text-navy underline-offset-4 hover:underline">Clear all filters</button>
    </div>
  );
}
