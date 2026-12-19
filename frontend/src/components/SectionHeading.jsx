import { Container } from './ui/index.js';

export default function SectionHeading({ eyebrow, title, action, children }) {
  return (
    <Container className="mb-7 flex flex-wrap items-end justify-between gap-4 px-0 lg:px-0">
      <div>
        {eyebrow && <p className="mb-2 text-[10px] font-extrabold uppercase tracking-[.18em] text-navy">{eyebrow}</p>}
        <h2 className="font-display text-2xl font-extrabold tracking-[-.7px] text-navy sm:text-[30px]">{title}</h2>
        {children && <p className="mt-2 text-sm text-muted">{children}</p>}
      </div>
      {action}
    </Container>
  );
}
