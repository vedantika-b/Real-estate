export default function Loader({ label = 'Loading', size = 'md', className = '' }) {
  const dimensions = { sm: 'h-4 w-4 border-2', md: 'h-6 w-6 border-[3px]', lg: 'h-9 w-9 border-4' };
  return (
    <span className={`inline-flex items-center gap-3 text-sm text-muted ${className}`} role="status">
      <span aria-hidden="true" className={`animate-spin rounded-full border-gold border-r-transparent ${dimensions[size] || dimensions.md}`} />
      <span>{label}</span>
    </span>
  );
}
