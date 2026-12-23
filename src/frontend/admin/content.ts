import { apiRequest } from "../data/client";
import { asArray } from "../data/validate";
import { formatRange } from "../lib/format";
import { parseItem, type AdminItem, type FieldSpec } from "./fields";

export interface ContentKind {
  path: "/lfs/projects" | "/lfs/experiences" | "/lfs/education";
  noun: string;
  fields: readonly FieldSpec[];
  title: (item: AdminItem) => string;
  subtitle: (item: AdminItem) => string;
  reorderable: boolean;
}

const MONTH_HINT = "YYYY-MM";
const dates = (item: AdminItem) =>
  typeof item.start === "string" ? formatRange(item.start, (item.end as string | null) ?? null) : "Undated";

// Limits mirror app/schemas/*.py; the server stays the authority.
export const PROJECTS: ContentKind = {
  path: "/lfs/projects",
  noun: "project",
  reorderable: true,
  title: (item) => String(item.title),
  subtitle: (item) => `${dates(item)} · ${String(item.summary)}`,
  fields: [
    { name: "title", label: "Title", kind: "text", required: true, maxLength: 120 },
    { name: "summary", label: "Summary", kind: "textarea", required: true, maxLength: 280 },
    { name: "bullets", label: "Bullets", kind: "lines", hint: "One per line." },
    { name: "tech", label: "Tech", kind: "tags", hint: "Comma-separated." },
    { name: "repo_url", label: "Repository URL", kind: "url", maxLength: 500 },
    { name: "demo_url", label: "Demo URL", kind: "url", maxLength: 500 },
    { name: "image_url", label: "Image", kind: "text", maxLength: 500, hint: "/projects/file.png or an https:// URL." },
    { name: "image_alt", label: "Image alt text", kind: "text", maxLength: 200, hint: "Required with an image." },
    { name: "start", label: "Start", kind: "month", hint: MONTH_HINT },
    { name: "end", label: "End", kind: "month", hint: `${MONTH_HINT}. Empty if ongoing.` },
    { name: "published", label: "Published", kind: "checkbox" },
  ],
};

export const EXPERIENCES: ContentKind = {
  path: "/lfs/experiences",
  noun: "experience",
  reorderable: false,
  title: (item) => String(item.organization),
  subtitle: (item) => `${String(item.role)} · ${dates(item)}`,
  fields: [
    { name: "organization", label: "Organization", kind: "text", required: true, maxLength: 120 },
    { name: "role", label: "Role", kind: "text", required: true, maxLength: 120 },
    { name: "location", label: "Location", kind: "text", maxLength: 120 },
    { name: "start", label: "Start", kind: "month", required: true, hint: MONTH_HINT },
    { name: "end", label: "End", kind: "month", hint: `${MONTH_HINT}. Empty if ongoing.` },
    { name: "bullets", label: "Bullets", kind: "lines", hint: "One per line." },
    { name: "tech", label: "Tech", kind: "tags", hint: "Comma-separated." },
    { name: "published", label: "Published", kind: "checkbox" },
  ],
};

export const EDUCATION: ContentKind = {
  path: "/lfs/education",
  noun: "education item",
  reorderable: false,
  title: (item) => String(item.institution),
  subtitle: (item) => `${String(item.program)} · ${dates(item)}`,
  fields: [
    { name: "institution", label: "Institution", kind: "text", required: true, maxLength: 120 },
    { name: "program", label: "Program", kind: "text", required: true, maxLength: 160, hint: "Degree, major or course, e.g. Sc.B. Mathematics-Computer Science." },
    { name: "location", label: "Location", kind: "text", maxLength: 120 },
    { name: "start", label: "Start", kind: "month", required: true, hint: MONTH_HINT },
    { name: "end", label: "End", kind: "month", hint: `${MONTH_HINT}. A future month shows as expected; empty if ongoing.` },
    { name: "courses", label: "Relevant courses", kind: "lines", hint: "One per line." },
    { name: "notes", label: "Notes", kind: "lines", hint: "Honors, GPA, thesis… One per line." },
    { name: "published", label: "Published", kind: "checkbox" },
  ],
};

const parseList = (kind: ContentKind) => (data: unknown) =>
  asArray(data, "items").map((value) => parseItem(kind.fields, value));

export function listItems(kind: ContentKind, signal?: AbortSignal): Promise<AdminItem[]> {
  return apiRequest(kind.path, parseList(kind), { signal });
}

export function saveItem(kind: ContentKind, id: number | null, body: Record<string, unknown>): Promise<AdminItem> {
  return apiRequest(id === null ? kind.path : `${kind.path}/${id}`, (data) => parseItem(kind.fields, data), {
    method: id === null ? "POST" : "PUT",
    body,
  });
}

export function deleteItem(kind: ContentKind, id: number): Promise<void> {
  return apiRequest(`${kind.path}/${id}`, () => undefined, { method: "DELETE" });
}

export function saveProjectOrder(ids: number[]): Promise<AdminItem[]> {
  return apiRequest("/lfs/projects/order", parseList(PROJECTS), { method: "PUT", body: { ids } });
}
