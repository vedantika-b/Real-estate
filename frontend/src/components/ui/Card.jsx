export default function Card({ as: Component = 'div', interactive = false, padding = 'none', className = '', children, ...props }) {
  const paddings = { none: '', sm: 'p-4', md: 'p-5', lg: 'p-6 sm:p-7' };
  return (
    <Component
      className={`rounded-card border border-line bg-white shadow-card ${interactive ? 'transition duration-200 hover:-translate-y-0.5 hover:border-line-strong hover:shadow-card-hover' : ''} ${paddings[padding] || ''} ${className}`}
      {...props}
    >
      {children}
    </Component>
  );
}
