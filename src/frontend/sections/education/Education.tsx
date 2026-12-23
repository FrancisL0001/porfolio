import { useBuildWait } from "../../build/BuildRoot";
import { ResourceView } from "../../components/ResourceView";
import { fetchEducation } from "../../data/education";
import { useApiResource } from "../../data/useApiResource";
import { ExperienceCardSkeleton } from "../experience/ExperienceCard";
import { EducationCard } from "./EducationCard";

/** Degrees, programs and courses of study: plain cards in one column, newest first (the API's order). */
export function Education() {
  const { state, retry } = useApiResource(fetchEducation);
  useBuildWait(state.status === "loading");

  return (
    <ResourceView
      state={state}
      retry={retry}
      noun="education"
      emptyText="No education listed yet."
      skeleton={
        <div data-build>
          <ExperienceCardSkeleton />
        </div>
      }
    >
      {(items) => (
        <ol aria-label="Education history" className="space-y-6">
          {items.map((education) => (
            <li key={education.id}>
              <EducationCard education={education} />
            </li>
          ))}
        </ol>
      )}
    </ResourceView>
  );
}
