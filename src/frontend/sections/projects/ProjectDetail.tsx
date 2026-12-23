import { useEffect, useRef, type MouseEvent } from "react";
import { ArrowUpRight, X } from "lucide-react";
import { motion } from "motion/react";
import type { Project } from "../../data/projects";
import { usePrefersReducedMotion } from "../../effects/useMediaQuery";
import { Magnetic } from "../../effects/Magnetic";
import { formatRange } from "../../lib/format";
import { ProjectMedia } from "./ProjectCard";

interface ProjectDetailProps {
  project: Project;
  /** The element that opened the dialog: the panel grows out of it, and focus returns to it. */
  origin: HTMLElement;
  onClose: () => void;
}

/** Offset from the viewport center to the origin's center, so the panel appears to grow from the card. */
function originOffset(origin: HTMLElement): { x: number; y: number } {
  const card = origin.closest("article") ?? origin;
  const rect = card.getBoundingClientRect();
  return {
    x: rect.left + rect.width / 2 - window.innerWidth / 2,
    y: rect.top + rect.height / 2 - window.innerHeight / 2,
  };
}

export function ProjectDetail({ project, origin, onClose }: ProjectDetailProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const reducedMotion = usePrefersReducedMotion();
  const from = useRef(originOffset(origin));

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => {
      dialog?.close();
      origin.focus({ preventScroll: true });
    };
  }, [origin]);

  // Clicks on the backdrop land on the <dialog> itself; clicks on content land on its children.
  const onBackdropClick = (event: MouseEvent<HTMLDialogElement>) => {
    if (event.target === event.currentTarget) onClose();
  };

  const titleId = `project-${project.id}-title`;
  const links = [
    project.repoUrl && { label: "Source", href: project.repoUrl },
    project.demoUrl && { label: "Live demo", href: project.demoUrl },
  ].filter((l): l is { label: string; href: string } => Boolean(l));

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault(); // Escape: close through React state so cleanup runs once
        onClose();
      }}
      onClick={onBackdropClick}
      className="m-auto max-h-[90svh] w-[min(92vw,44rem)] overflow-visible bg-transparent p-0 text-fg backdrop:bg-black/60 backdrop:backdrop-blur-sm"
    >
      <motion.div
        initial={reducedMotion ? false : { opacity: 0, scale: 0.4, x: from.current.x, y: from.current.y }}
        animate={{ opacity: 1, scale: 1, x: 0, y: 0 }}
        transition={{ type: "spring", stiffness: 260, damping: 28 }}
        className="max-h-[90svh] overflow-y-auto rounded-2xl border border-line bg-surface"
      >
        <ProjectMedia project={project} className="aspect-[16/9] border-b border-line" />
        <div className="p-6 md:p-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              {project.start && <p className="font-mono text-xs text-accent">{formatRange(project.start, project.end)}</p>}
              <h3 id={titleId} className="mt-2 font-display text-3xl font-semibold tracking-tight">
                {project.title}
              </h3>
            </div>
            <Magnetic>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full border border-line transition-colors duration-200 hover:border-fg"
              >
                <X aria-hidden size={18} />
              </button>
            </Magnetic>
          </div>

          <p className="mt-4 text-muted">{project.summary}</p>

          {project.bullets.length > 0 && (
            <ul className="mt-6 list-disc space-y-2 pl-5 text-sm leading-relaxed marker:text-accent">
              {project.bullets.map((bullet, i) => (
                <li key={i}>{bullet}</li>
              ))}
            </ul>
          )}

          {project.tech.length > 0 && (
            <ul aria-label="Technologies" className="mt-6 flex flex-wrap gap-2">
              {project.tech.map((t) => (
                <li key={t} className="rounded-full border border-line px-2.5 py-0.5 font-mono text-xs text-muted">
                  {t}
                </li>
              ))}
            </ul>
          )}

          {links.length > 0 && (
            <ul className="mt-8 flex flex-wrap gap-3">
              {links.map(({ label, href }) => (
                <li key={label}>
                  <Magnetic>
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${label} (opens in a new tab)`}
                      className="flex min-h-11 items-center gap-2 rounded-full bg-primary shadow-glow px-5 text-sm font-medium text-primary-fg transition-opacity duration-200 hover:opacity-90"
                    >
                      {label}
                      <ArrowUpRight aria-hidden size={16} />
                    </a>
                  </Magnetic>
                </li>
              ))}
            </ul>
          )}
        </div>
      </motion.div>
    </dialog>
  );
}
