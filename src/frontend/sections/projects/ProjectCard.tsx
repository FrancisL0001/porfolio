import type { Ref } from "react";
import type { Project } from "../../data/projects";
import { formatRange } from "../../lib/format";
import { CodeVisual } from "./CodeVisual";

export function ProjectMedia({ project, className = "" }: { project: Project; className?: string }) {
  return (
    <div className={`overflow-hidden bg-bg ${className}`}>
      {project.image ? (
        <img
          src={project.image.src}
          alt={project.image.alt}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover"
        />
      ) : (
        <CodeVisual project={project} />
      )}
    </div>
  );
}

interface ProjectCardProps {
  project: Project;
  onActivate: (trigger: HTMLButtonElement) => void;
  tabIndex?: number;
  buttonRef?: Ref<HTMLButtonElement>;
}

/**
 * The whole card is clickable via a stretched title button (a heading can't live
 * inside a button, but a button can live inside a heading).
 */
export function ProjectCard({ project, onActivate, tabIndex, buttonRef }: ProjectCardProps) {
  return (
    <article data-build className="relative flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface transition-colors duration-200 hover:border-muted">
      <ProjectMedia project={project} className="aspect-[16/10] border-b border-line" />
      <div className="flex flex-1 flex-col p-5">
        {project.start && <p className="font-mono text-xs text-accent">{formatRange(project.start, project.end)}</p>}
        <h3 className="mt-2 font-display text-xl font-semibold tracking-tight">
          <button
            ref={buttonRef}
            type="button"
            tabIndex={tabIndex}
            onClick={(e) => onActivate(e.currentTarget)}
            className="cursor-pointer text-left after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-accent"
          >
            {project.title}
          </button>
        </h3>
        <p className="mt-2 line-clamp-3 text-sm text-muted">{project.summary}</p>
        {project.tech.length > 0 && (
          <ul aria-label="Technologies" className="mt-auto flex flex-wrap gap-1.5 pt-4">
            {project.tech.map((t) => (
              <li key={t} className="rounded-full border border-line px-2 py-0.5 font-mono text-[11px] text-muted">
                {t}
              </li>
            ))}
          </ul>
        )}
      </div>
    </article>
  );
}

export function ProjectCardSkeleton() {
  return (
    <div aria-hidden className="animate-pulse overflow-hidden rounded-2xl border border-line bg-surface">
      <div className="aspect-[16/10] bg-line/60" />
      <div className="space-y-3 p-5">
        <div className="h-3 w-24 rounded bg-line" />
        <div className="h-5 w-2/3 rounded bg-line" />
        <div className="h-3 w-full rounded bg-line" />
      </div>
    </div>
  );
}
