import { vi } from "vitest";

type Row = Record<string, unknown> & { id: number };
export type Call = { method: string; path: string; body: unknown };
type Override = (method: string, path: string, body: unknown) => Response | Promise<Response> | undefined;

const stamp = { created_at: "2026-12-01T10:00:00Z", updated_at: "2026-12-01T10:00:00Z" };

export const projectRow = (id: number, title: string, extra: Partial<Row> = {}): Row => ({
  id,
  title,
  summary: `${title} summary`,
  bullets: [],
  tech: [],
  repo_url: null,
  demo_url: null,
  image_url: null,
  image_alt: null,
  start: "2024-01",
  end: null,
  position: id,
  published: true,
  ...stamp,
  ...extra,
});

export const experienceRow = (id: number, organization: string, extra: Partial<Row> = {}): Row => ({
  id,
  organization,
  role: "Engineer",
  location: null,
  start: "2023-01",
  end: "2023-06",
  bullets: [],
  tech: [],
  published: true,
  ...stamp,
  ...extra,
});

export const educationRow = (id: number, institution: string, extra: Partial<Row> = {}): Row => ({
  id,
  institution,
  program: "Sc.B. Mathematics-Computer Science",
  location: null,
  start: "2023-09",
  end: "2027-05",
  notes: [],
  courses: [],
  published: true,
  ...stamp,
  ...extra,
});

export const messageRow = (id: number, name: string, read: boolean, created_at = "2026-12-20T09:30:00Z"): Row => ({
  id,
  name,
  email: `${name.toLowerCase()}@example.com`,
  body: `Hello from ${name}.\nSecond line.`,
  read,
  created_at,
});

export const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json" } });

/**
 * A small in-memory stand-in for /api/lfs/*, installed as `fetch`. It records every call;
 * `override` lets a test answer a specific request differently (errors, 401s).
 */
export function installFakeAdmin(seed: { projects?: Row[]; experiences?: Row[]; education?: Row[]; messages?: Row[] } = {}) {
  const db: Record<string, Row[]> = {
    projects: seed.projects ?? [projectRow(1, "Widget"), projectRow(2, "Gadget", { published: false })],
    experiences: seed.experiences ?? [experienceRow(1, "Acme")],
    education: seed.education ?? [educationRow(1, "Brown University")],
    messages: seed.messages ?? [messageRow(2, "Grace", false), messageRow(1, "Ada", true, "2026-12-19T09:30:00Z")],
  };
  const calls: Call[] = [];
  const overrides: Override[] = [];
  let nextId = 100;

  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init: RequestInit = {}) => {
      const method = init.method ?? "GET";
      const path = url.replace(/^\/api/, "");
      const body: unknown = init.body ? JSON.parse(String(init.body)) : undefined;
      calls.push({ method, path, body });
      for (const override of overrides) {
        const response = override(method, path, body);
        if (response) return response;
      }

      if (path === "/lfs/session") return new Response(null, { status: 204 });
      const match = /^\/lfs\/(projects|experiences|education|messages)(?:\/(order|\d+))?$/.exec(path);
      if (!match) throw new TypeError(`network disabled in tests: ${method} ${url}`);
      const kind = match[1] as string;
      const rows = db[kind] as Row[];
      const target = match[2];

      if (!target && method === "GET") return json(rows);
      if (!target && method === "POST") {
        const row = { ...(body as object), id: nextId++, position: rows.length, ...stamp } as Row;
        rows.push(row);
        return json(row, 201);
      }
      if (target === "order" && method === "PUT") {
        const ids = (body as { ids: number[] }).ids;
        db[kind] = ids.map((id, position) => ({ ...(rows.find((r) => r.id === id) as Row), position }));
        return json(db[kind]);
      }
      const index = rows.findIndex((r) => r.id === Number(target));
      if (index < 0) return json({ detail: "Not found." }, 404);
      if (method === "DELETE") {
        rows.splice(index, 1);
        return new Response(null, { status: 204 });
      }
      rows[index] = { ...(rows[index] as Row), ...(body as object) };
      return json(rows[index]);
    }),
  );

  return {
    db,
    calls,
    override: (fn: Override) => overrides.push(fn),
    callsTo: (method: string, path: string) => calls.filter((c) => c.method === method && c.path === path),
  };
}
