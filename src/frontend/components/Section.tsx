import type { ReactNode } from "react";
import { BuildRoot } from "../build/BuildRoot";
import { PageSection } from "../build/PageSection";

interface SectionProps {
  id: string;
  /** Display position, e.g. 1 → "01". */
  index: number;
  title: string;
  children?: ReactNode;
}

/** Shared frame for every home-page section: anchor, numbered eyebrow, heading; built by the agents on arrival. */
export function Section({ id, index, title, children }: SectionProps) {
  const headingId = `${id}-title`;
  return (
    <PageSection id={id} aria-labelledby={headingId} className="border-t border-line py-24">
      <BuildRoot id={id}>
        <p data-build className="w-fit font-mono text-sm text-muted">
          <span className="text-accent">{String(index).padStart(2, "0")}</span> / {id}
        </p>
        <h2 data-build id={headingId} className="mt-2 w-fit font-display text-3xl font-semibold tracking-tight md:text-4xl">
          {title}
        </h2>
        {children && <div className="mt-10">{children}</div>}
      </BuildRoot>
    </PageSection>
  );
}
