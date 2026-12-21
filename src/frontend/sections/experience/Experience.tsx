import { ResourceView } from "../../components/ResourceView";
import { fetchExperiences } from "../../data/experiences";
import { useApiResource } from "../../data/useApiResource";
import { usePrefersReducedMotion } from "../../effects/useMediaQuery";
import { ExperienceCardSkeleton } from "./ExperienceCard";
import { Flythrough } from "./Flythrough";
import { Timeline } from "./Timeline";

export function Experience() {
  const { state, retry } = useApiResource(fetchExperiences);
  const reducedMotion = usePrefersReducedMotion();

  return (
    <ResourceView
      state={state}
      retry={retry}
      noun="experience"
      emptyText="Nothing on the timeline yet."
      skeleton={
        <div className="space-y-6">
          <ExperienceCardSkeleton />
          <ExperienceCardSkeleton />
        </div>
      }
    >
      {(experiences) =>
        reducedMotion ? <Timeline experiences={experiences} /> : <Flythrough experiences={experiences} />
      }
    </ResourceView>
  );
}
