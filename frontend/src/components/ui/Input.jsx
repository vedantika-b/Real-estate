import { forwardRef, useId } from 'react';

const Input = forwardRef(function Input({
  label,
  hint,
  error,
  id,
  className = '',
  containerClassName = '',
  ...props
}, ref) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const messageId = `${inputId}-message`;

  return (
    <div className={containerClassName}>
      {label && <label htmlFor={inputId} className="mb-2 block text-xs font-bold text-navy">{label}</label>}
      <input
        ref={ref}
        id={inputId}
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={error || hint ? messageId : undefined}
        className={`filter-input ${error ? 'border-danger focus:border-danger focus:ring-danger/15' : ''} ${className}`}
        {...props}
      />
      {(error || hint) && <p id={messageId} className={`mt-1.5 text-xs ${error ? 'text-danger' : 'text-muted'}`}>{error || hint}</p>}
    </div>
  );
});

export default Input;
