import { apiRequest } from "./client";
import {
  asArray,
  asNullableMonth,
  asNullableString,
  asNumber,
  asRecord,
  asSafeImageSrc,
  asSafeLink,
  asString,
  asStringArray,
  type MonthString,
} from "./validate";

export interface ProjectImage {
  src: string;
  alt: string;
}

export interface Project {
  id: number;
  title: string;
  summary: string;
  bullets: string[];
  tech: string[];
  repoUrl: string | null;
  demoUrl: string | null;
  image: ProjectImage | null;
  start: MonthString | null;
  end: MonthString | null;
}

export function parseProject(value: unknown): Project {
  const r = asRecord(value, "project");
  const src = asSafeImageSrc(r.image_url);
  const alt = asNullableString(r.image_alt, "image_alt");
  return {
    id: asNumber(r.id, "id"),
    title: asString(r.title, "title"),
    summary: asString(r.summary, "summary"),
    bullets: asStringArray(r.bullets, "bullets"),
    tech: asStringArray(r.tech, "tech"),
    repoUrl: asSafeLink(r.repo_url),
    demoUrl: asSafeLink(r.demo_url),
    // An image is only usable with alt text; without it, fall back to the generated visual.
    image: src && alt ? { src, alt } : null,
    start: asNullableMonth(r.start, "start"),
    end: asNullableMonth(r.end, "end"),
  };
}

export function parseProjects(value: unknown): Project[] {
  return asArray(value, "projects").map(parseProject);
}

export function fetchProjects(signal?: AbortSignal): Promise<Project[]> {
  return apiRequest("/projects", parseProjects, { signal });
}
