import { AlertCircle, RefreshCw } from 'lucide-react';
import Button from './Button.jsx';

export default function ErrorState({ title = 'Something went wrong', description, onRetry, className = '' }) {
  return (
    <div className={`rounded-panel border border-danger/20 bg-danger-soft px-5 py-10 text-center ${className}`} role="alert">
      <span className="mx-auto inline-flex rounded-2xl bg-white p-3 text-danger shadow-card"><AlertCircle size={22} /></span>
      <h3 className="mt-4 font-display text-lg font-extrabold text-navy">{title}</h3>
      {description && <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">{description}</p>}
      {onRetry && <Button className="mt-5" variant="secondary" leftIcon={<RefreshCw size={15} />} onClick={onRetry}>Try again</Button>}
    </div>
  );
}
