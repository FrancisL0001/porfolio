import type { ReactNode } from "react";

interface SectionProps {
  id: string;
  /** Display position, e.g. 1 → "01". */
  index: number;
  title: string;
  children?: ReactNode;
}

/** Shared frame for every home-page section: anchor, numbered eyebrow, heading. */
export function Section({ id, index, title, children }: SectionProps) {
  const headingId = `${id}-title`;
  return (
    <section id={id} aria-labelledby={headingId} className="border-t border-line py-24">
      <p className="font-mono text-sm text-muted">
        <span className="text-accent">{String(index).padStart(2, "0")}</span> / {id}
      </p>
      <h2 id={headingId} className="mt-2 font-display text-3xl font-semibold tracking-tight md:text-4xl">
        {title}
      </h2>
      {children && <div className="mt-10">{children}</div>}
    </section>
  );
}
