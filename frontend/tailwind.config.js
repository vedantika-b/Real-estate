/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: 'rgb(var(--color-navy-rgb) / <alpha-value>)',
        gold: 'rgb(var(--color-gold-rgb) / <alpha-value>)',
        charcoal: 'rgb(var(--color-charcoal-rgb) / <alpha-value>)',
        muted: 'rgb(var(--color-muted-rgb) / <alpha-value>)',
        surface: 'rgb(var(--color-surface-rgb) / <alpha-value>)',
        secondary: 'rgb(var(--color-secondary-rgb) / <alpha-value>)',
        line: {
          DEFAULT: 'rgb(var(--color-secondary-rgb) / <alpha-value>)',
          strong: 'rgb(var(--color-line-strong-rgb) / <alpha-value>)',
        },
        success: 'rgb(var(--color-success-rgb) / <alpha-value>)',
        'success-soft': 'rgb(var(--color-success-rgb) / 0.1)',
        warning: 'rgb(var(--color-warning-rgb) / <alpha-value>)',
        'warning-soft': 'rgb(var(--color-warning-rgb) / 0.12)',
        danger: 'rgb(var(--color-danger-rgb) / <alpha-value>)',
        'danger-soft': 'rgb(var(--color-danger-rgb) / 0.08)',
        white: 'rgb(var(--color-white-rgb) / <alpha-value>)',
      },
      fontFamily: {
        sans: ['DM Sans', 'sans-serif'],
        display: ['Manrope', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 14px 40px rgb(var(--color-navy-rgb) / 0.08)',
        card: '0 2px 8px rgb(var(--color-navy-rgb) / 0.04)',
        'card-hover': '0 16px 35px rgb(var(--color-navy-rgb) / 0.1)',
        popover: '0 24px 70px rgb(var(--color-navy-rgb) / 0.18)',
      },
      borderRadius: {
        card: '1rem',
        panel: '1.5rem',
      },
    },
  },
  plugins: [],
};
