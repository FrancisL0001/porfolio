import type { Experience } from "../../data/experiences";
import { ExperienceCard } from "./ExperienceCard";

/** Flat, motion-free layout: used with reduced motion. */
export function Timeline({ experiences }: { experiences: Experience[] }) {
  return (
    <ol aria-label="Experience timeline" className="relative space-y-8 border-l border-line pl-6 md:pl-10">
      {experiences.map((experience) => (
        <li key={experience.id} className="relative">
          <span aria-hidden className="absolute top-8 -left-[29px] size-2.5 rounded-full bg-accent md:-left-[45px]" />
          <ExperienceCard experience={experience} />
        </li>
      ))}
    </ol>
  );
}
