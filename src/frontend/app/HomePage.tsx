import type { ComponentType } from "react";
import { BuildProvider } from "../build/BuildProvider";
import { Section } from "../components/Section";
import { About } from "../sections/about/About";
import { Education } from "../sections/education/Education";
import { Experience } from "../sections/experience/Experience";
import { Contact } from "../sections/contact/Contact";
import { Projects } from "../sections/projects/Projects";
import { Skills } from "../sections/skills/Skills";
import { Hero } from "../sections/hero/Hero";
import { SECTIONS, type SectionId } from "./sections";

/** Section bodies built so far. Unbuilt sections render as empty, titled shells. */
const SECTION_BODIES: Partial<Record<SectionId, ComponentType>> = {
  about: About,
  education: Education,
  experience: Experience,
  projects: Projects,
  skills: Skills,
  contact: Contact,
};

export function HomePage() {
  return (
    <BuildProvider>
      <Hero />
      {SECTIONS.map(({ id, label }, i) => {
        const Body = SECTION_BODIES[id];
        return (
          <Section key={id} id={id} index={i + 1} title={label}>
            {Body && <Body />}
          </Section>
        );
      })}
    </BuildProvider>
  );
}
