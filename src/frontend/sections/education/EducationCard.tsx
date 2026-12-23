import type { Education } from "../../data/education";
import { formatStudyRange } from "../../lib/format";

export function EducationCard({ education }: { education: Education }) {
  const { institution, program, location, start, end, notes, courses } = education;
  return (
    <article className="rounded-2xl border border-line bg-surface p-6 md:p-8">
      <p data-build className="w-fit font-mono text-xs text-accent">
        {formatStudyRange(start, end)}
        {location && <span className="text-muted"> · {location}</span>}
      </p>
      <h3 data-build className="mt-3 w-fit font-display text-2xl font-semibold tracking-tight">
        {institution}
      </h3>
      <p data-build className="mt-1 w-fit text-muted">
        {program}
      </p>
      {notes.length > 0 && (
        <ul data-build className="mt-5 list-disc space-y-2 pl-5 text-sm leading-relaxed marker:text-accent">
          {notes.map((note, i) => (
            <li key={i}>{note}</li>
          ))}
        </ul>
      )}
      {courses.length > 0 && (
        <div data-build className="mt-6">
          <h4 className="font-mono text-xs uppercase tracking-wider text-muted">Relevant coursework</h4>
          <ul className="mt-3 grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2">
            {courses.map((course, i) => (
              <li key={i} className="flex gap-2">
                <span aria-hidden className="text-accent">
                  ›
                </span>
                {course}
              </li>
            ))}
          </ul>
        </div>
      )}
    </article>
  );
}
