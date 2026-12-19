import { forwardRef } from 'react';

const variants = {
  primary: 'bg-gold text-navy shadow-sm hover:bg-gold/90 focus-visible:ring-gold/40',
  secondary: 'border border-line bg-white text-navy hover:border-line-strong hover:bg-surface',
  outline: 'border border-navy/25 bg-white text-navy hover:border-gold hover:bg-gold/10',
  ghost: 'bg-transparent text-navy hover:bg-secondary',
  dark: 'bg-navy text-white hover:bg-navy/90',
  danger: 'bg-danger text-white hover:bg-danger/90',
};

const sizes = {
  xs: 'min-h-8 rounded-lg px-3 text-xs',
  sm: 'min-h-9 rounded-xl px-3.5 text-xs',
  md: 'min-h-11 rounded-xl px-4 text-sm',
  lg: 'min-h-12 rounded-xl px-5 text-sm',
  icon: 'h-10 w-10 rounded-full p-0',
};

const Button = forwardRef(function Button({
  as: Component = 'button',
  variant = 'primary',
  size = 'md',
  leftIcon,
  rightIcon,
  loading = false,
  disabled,
  className = '',
  type,
  children,
  ...props
}, ref) {
  return (
    <Component
      ref={ref}
      type={Component === 'button' ? type || 'button' : type}
      disabled={Component === 'button' ? disabled || loading : undefined}
      aria-disabled={Component !== 'button' && (disabled || loading) ? true : undefined}
      aria-busy={loading || undefined}
      className={`focus-ring inline-flex shrink-0 items-center justify-center gap-2 font-bold transition duration-200 disabled:pointer-events-none disabled:opacity-55 ${variants[variant] || variants.primary} ${sizes[size] || sizes.md} ${className}`}
      {...props}
    >
      {loading && <span aria-hidden="true" className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent" />}
      {!loading && leftIcon}
      {children}
      {!loading && rightIcon}
    </Component>
  );
});

export default Button;
