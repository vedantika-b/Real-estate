export default function Container({ as: Component = 'div', size = 'page', className = '', children, ...props }) {
  const widths = {
    page: 'max-w-[1320px]',
    content: 'max-w-[1160px]',
    narrow: 'max-w-[860px]',
  };
  return (
    <Component className={`mx-auto w-full px-5 lg:px-8 ${widths[size] || widths.page} ${className}`} {...props}>
      {children}
    </Component>
  );
}
