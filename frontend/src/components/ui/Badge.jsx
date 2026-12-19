const variants = {
  neutral: 'bg-secondary text-navy',
  gold: 'bg-gold/15 text-navy',
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
  outline: 'border border-line bg-white text-muted',
};

export default function Badge({ variant = 'neutral', size = 'sm', className = '', children, ...props }) {
  return (
    <span className={`inline-flex w-fit items-center rounded-full font-extrabold uppercase tracking-[.1em] ${size === 'xs' ? 'px-2 py-1 text-[9px]' : 'px-2.5 py-1.5 text-[10px]'} ${variants[variant] || variants.neutral} ${className}`} {...props}>
      {children}
    </span>
  );
}
