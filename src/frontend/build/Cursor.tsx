import type { Ref } from "react";

/** The agents: one colour and role each. Phones use the first two. */
export const AGENTS = [
  { label: "layout", color: "var(--color-agent-coral)", ink: "#0b0d10" },
  { label: "copy", color: "var(--color-agent-cyan)", ink: "#0b0d10" },
  { label: "style", color: "var(--color-agent-violet)", ink: "#0b0d10" },
  { label: "data", color: "var(--color-accent)", ink: "var(--color-accent-fg)" },
] as const;

export const agentFor = (index: number) => AGENTS[index % AGENTS.length]!;

/** A multiplayer-style pointer with a name tag. Positioned by its parent, frame by frame. */
export function Cursor({ index, ref }: { index: number; ref: Ref<HTMLDivElement> }) {
  const { label, color, ink } = agentFor(index);
  return (
    <div ref={ref} className="absolute top-0 left-0 will-change-transform" style={{ opacity: 0 }}>
      <svg width="18" height="20" viewBox="0 0 18 20" className="drop-shadow-[0_2px_4px_rgb(0_0_0/0.35)]">
        <path d="M1 1 L1 16.5 L5.2 12.6 L8 19 L10.8 17.8 L8.1 11.6 L13.8 11.4 Z" fill={color} stroke="var(--bg)" strokeWidth="1.4" strokeLinejoin="round" />
      </svg>
      <span
        className="absolute top-4 left-3.5 rounded-md px-1.5 py-0.5 font-mono text-[11px] leading-none whitespace-nowrap"
        style={{ background: color, color: ink }}
      >
        {label}
      </span>
    </div>
  );
}
