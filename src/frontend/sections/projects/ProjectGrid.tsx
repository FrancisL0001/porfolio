import type { Project } from "../../data/projects";
import { ProjectCard } from "./ProjectCard";

/** Motion-free layout: used with reduced motion or too few projects for a cylinder. */
export function ProjectGrid({
  projects,
  onOpen,
}: {
  projects: Project[];
  onOpen: (project: Project, trigger: HTMLButtonElement) => void;
}) {
  return (
    <ol aria-label="Project list" className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {projects.map((project) => (
        <li key={project.id}>
          <ProjectCard project={project} onActivate={(trigger) => onOpen(project, trigger)} />
        </li>
      ))}
    </ol>
  );
}
