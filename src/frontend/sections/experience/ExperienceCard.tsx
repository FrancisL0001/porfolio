import type { Experience } from "../../data/experiences";
import { formatRange } from "../../lib/format";

export function ExperienceCard({ experience }: { experience: Experience }) {
  const { role, organization, location, start, end, bullets, tech } = experience;
  return (
    <article className="rounded-2xl border border-line bg-surface p-6 shadow-[0_20px_60px_-30px_rgb(0_0_0/0.6)] md:p-8">
      <p data-build className="w-fit font-mono text-xs text-accent">
        {formatRange(start, end)}
        {location && <span className="text-muted"> · {location}</span>}
      </p>
      <h3 data-build className="mt-3 w-fit font-display text-2xl font-semibold tracking-tight">{role}</h3>
      <p data-build className="mt-1 w-fit text-muted">{organization}</p>
      {bullets.length > 0 && (
        <ul data-build className="mt-5 list-disc space-y-2 pl-5 text-sm leading-relaxed marker:text-accent">
          {bullets.map((bullet, i) => (
            <li key={i}>{bullet}</li>
          ))}
        </ul>
      )}
      {tech.length > 0 && (
        <ul data-build aria-label="Technologies" className="mt-5 flex w-fit flex-wrap gap-2">
          {tech.map((t) => (
            <li key={t} className="rounded-full border border-line px-2.5 py-0.5 font-mono text-xs text-muted">
              {t}
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}

export function ExperienceCardSkeleton() {
  return (
    <div aria-hidden className="animate-pulse rounded-2xl border border-line bg-surface p-6 md:p-8">
      <div className="h-3 w-40 rounded bg-line" />
      <div className="mt-4 h-6 w-2/3 rounded bg-line" />
      <div className="mt-2 h-4 w-1/3 rounded bg-line" />
      <div className="mt-6 space-y-2">
        <div className="h-3 w-full rounded bg-line" />
        <div className="h-3 w-5/6 rounded bg-line" />
      </div>
    </div>
  );
}
