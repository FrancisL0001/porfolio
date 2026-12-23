import { useState } from "react";
import { useBuildWait } from "../../build/BuildRoot";
import { ResourceView } from "../../components/ResourceView";
import { fetchProjects, type Project } from "../../data/projects";
import { useApiResource } from "../../data/useApiResource";
import { usePrefersReducedMotion } from "../../effects/useMediaQuery";
import { MIN_CYLINDER_FACES } from "./carousel";
import { Cylinder } from "./Cylinder";
import { ProjectCardSkeleton } from "./ProjectCard";
import { ProjectDetail } from "./ProjectDetail";
import { ProjectGrid } from "./ProjectGrid";

export function Projects() {
  const { state, retry } = useApiResource(fetchProjects);
  const reducedMotion = usePrefersReducedMotion();
  useBuildWait(state.status === "loading");
  const [open, setOpen] = useState<{ project: Project; origin: HTMLElement } | null>(null);
  const onOpen = (project: Project, origin: HTMLElement) => setOpen({ project, origin });

  return (
    <>
      <ResourceView
        state={state}
        retry={retry}
        noun="projects"
        emptyText="No projects to show yet."
        skeleton={
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} data-build>
                <ProjectCardSkeleton />
              </div>
            ))}
          </div>
        }
      >
        {(projects) =>
          reducedMotion || projects.length < MIN_CYLINDER_FACES ? (
            <ProjectGrid projects={projects} onOpen={onOpen} />
          ) : (
            <Cylinder projects={projects} onOpen={onOpen} />
          )
        }
      </ResourceView>
      {open && <ProjectDetail project={open.project} origin={open.origin} onClose={() => setOpen(null)} />}
    </>
  );
}
