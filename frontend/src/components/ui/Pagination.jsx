import { ChevronLeft, ChevronRight } from 'lucide-react';
import Button from './Button.jsx';

export default function Pagination({ page, pageCount, onPageChange, siblingCount = 1, className = '' }) {
  if (pageCount <= 1) return null;

  const pages = new Set([1, pageCount]);
  for (let current = Math.max(1, page - siblingCount); current <= Math.min(pageCount, page + siblingCount); current += 1) pages.add(current);
  const visiblePages = [...pages].sort((a, b) => a - b);
  const items = [];
  visiblePages.forEach((value, index) => {
    if (index && value - visiblePages[index - 1] === 2) items.push(visiblePages[index - 1] + 1);
    else if (index && value - visiblePages[index - 1] > 2) items.push('ellipsis');
    items.push(value);
  });

  return (
    <nav aria-label="Pagination" className={`flex flex-wrap items-center justify-center gap-1.5 ${className}`}>
      <Button variant="secondary" size="sm" disabled={page <= 1} aria-label="Previous page" onClick={() => onPageChange(page - 1)}>
        <ChevronLeft size={15} /><span className="hidden sm:inline">Previous</span>
      </Button>
      {items.map((item, index) => item === 'ellipsis'
        ? <span key={`ellipsis-${index}`} aria-hidden="true" className="px-2 text-sm text-muted">…</span>
        : <Button
            key={item}
            variant={item === page ? 'primary' : 'ghost'}
            size="sm"
            aria-label={`Page ${item}`}
            aria-current={item === page ? 'page' : undefined}
            onClick={() => onPageChange(item)}
          >{item}</Button>)}
      <Button variant="secondary" size="sm" disabled={page >= pageCount} aria-label="Next page" onClick={() => onPageChange(page + 1)}>
        <span className="hidden sm:inline">Next</span><ChevronRight size={15} />
      </Button>
    </nav>
  );
}
