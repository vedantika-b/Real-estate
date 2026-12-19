export default function Skeleton({ className = '', rounded = 'md', ...props }) {
  const radii = { sm: 'rounded', md: 'rounded-xl', lg: 'rounded-2xl', full: 'rounded-full' };
  return <div aria-hidden="true" className={`animate-pulse bg-secondary ${radii[rounded] || radii.md} ${className}`} {...props} />;
}

export function PropertyCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-card border border-line bg-white p-3" aria-label="Loading property">
      <Skeleton className="h-48 w-full" rounded="lg" />
      <div className="space-y-3 p-2 pt-4">
        <Skeleton className="h-5 w-2/5" />
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-3 w-1/2" />
        <div className="border-t border-line pt-3"><Skeleton className="h-3 w-full" /></div>
      </div>
    </div>
  );
}
