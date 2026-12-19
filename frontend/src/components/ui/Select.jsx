import { forwardRef, useId } from 'react';
import { ChevronDown } from 'lucide-react';

const Select = forwardRef(function Select({
  label,
  hint,
  error,
  id,
  options = [],
  placeholder,
  className = '',
  containerClassName = '',
  children,
  ...props
}, ref) {
  const generatedId = useId();
  const selectId = id || generatedId;
  const messageId = `${selectId}-message`;

  return (
    <div className={containerClassName}>
      {label && <label htmlFor={selectId} className="mb-2 block text-xs font-bold text-navy">{label}</label>}
      <div className="relative">
        <select
          ref={ref}
          id={selectId}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={error || hint ? messageId : undefined}
          className={`filter-input appearance-none pr-9 ${error ? 'border-danger' : ''} ${className}`}
          {...props}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {children || options.map(option => {
            const item = typeof option === 'string' ? { label: option, value: option } : option;
            return <option key={item.value} value={item.value} disabled={item.disabled}>{item.label}</option>;
          })}
        </select>
        <ChevronDown size={15} aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted" />
      </div>
      {(error || hint) && <p id={messageId} className={`mt-1.5 text-xs ${error ? 'text-danger' : 'text-muted'}`}>{error || hint}</p>}
    </div>
  );
});

export default Select;
