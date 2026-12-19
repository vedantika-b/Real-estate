import { SearchX } from 'lucide-react';
import Button from './Button.jsx';

export default function EmptyState({
  icon: Icon = SearchX,
  title = 'Nothing here yet',
  description,
  action,
  actionLabel,
  onAction,
  className = '',
}) {
  return (
    <div className={`rounded-panel border border-dashed border-line-strong bg-surface px-5 py-12 text-center ${className}`}>
      <span className="mx-auto inline-flex rounded-2xl bg-white p-3 text-navy shadow-card"><Icon size={22} /></span>
      <h3 className="mt-4 font-display text-lg font-extrabold text-navy">{title}</h3>
      {description && <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">{description}</p>}
      {(action || (actionLabel && onAction)) && (
        <div className="mt-5">
          {action || <Button variant="outline" onClick={onAction}>{actionLabel}</Button>}
        </div>
      )}
    </div>
  );
}
