import type { Project } from "../../data/projects";

/** "Document Search & Tagging" → "documentSearchTagging" */
export function toIdentifier(title: string): string {
  const words = title.toLowerCase().match(/[a-z0-9]+/g) ?? ["project"];
  const [first, ...rest] = words;
  const id = first + rest.map((w) => w[0]!.toUpperCase() + w.slice(1)).join("");
  return /^[0-9]/.test(id) ? `_${id}` : id;
}

/** Generated stand-in for a missing screenshot: a tiny editor "writing" the project. Decorative. */
export function CodeVisual({ project }: { project: Project }) {
  const id = toIdentifier(project.title);
  const stack = project.tech.slice(0, 3).join(", ") || "ideas";

  return (
    <div aria-hidden className="flex h-full flex-col bg-code-bg p-4 text-code-fg font-mono text-[11px] leading-5">
      <div className="mb-3 flex gap-1.5">
        <span className="size-2 rounded-full bg-agent-coral" />
        <span className="size-2 rounded-full bg-agent-cyan" />
        <span className="size-2 rounded-full bg-agent-violet" />
      </div>
      <p className="truncate">
        <span className="text-code-muted">01 </span>
        <span className="text-agent-violet">import</span> {"{ "}
        <span className="text-agent-cyan">{stack}</span>
        {" }"}
      </p>
      <p className="truncate">
        <span className="text-code-muted">02 </span>
        <span className="text-agent-violet">const</span> {id} = <span className="text-code-accent">build</span>()
      </p>
      <p className="truncate">
        <span className="text-code-muted">03 </span>
        <span className="text-code-accent">ship</span>({id})
        <span className="ml-0.5 inline-block h-3 w-1.5 translate-y-0.5 animate-blink bg-code-accent" />
      </p>
    </div>
  );
}
