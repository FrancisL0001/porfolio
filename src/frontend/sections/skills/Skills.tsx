import { useId, useRef, useState, type KeyboardEvent } from "react";
import { motion } from "motion/react";
import { SKILL_GROUPS } from "../../content/skills";
import { usePrefersReducedMotion } from "../../effects/useMediaQuery";
import { nextTabIndex } from "./tabs";

const DOT_COLORS = ["bg-accent", "bg-agent-cyan", "bg-agent-violet", "bg-agent-coral"];

export function Skills() {
  const [selected, setSelected] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const reducedMotion = usePrefersReducedMotion();
  const baseId = useId();
  const group = SKILL_GROUPS[selected]!;

  const onKeyDown = (event: KeyboardEvent) => {
    const next = nextTabIndex(selected, event.key, SKILL_GROUPS.length);
    if (next === null) return;
    event.preventDefault();
    setSelected(next);
    tabs.current[next]?.focus();
  };

  return (
    <div>
      <div
        data-build
        role="tablist"
        aria-label="Skill categories"
        onKeyDown={onKeyDown}
        className="flex gap-1 overflow-x-auto rounded-full border border-line bg-surface p-1 sm:inline-flex"
      >
        {SKILL_GROUPS.map((g, i) => {
          const isSelected = i === selected;
          return (
            <button
              key={g.id}
              ref={(el) => {
                tabs.current[i] = el;
              }}
              id={`${baseId}-tab-${g.id}`}
              role="tab"
              type="button"
              aria-selected={isSelected}
              aria-controls={`${baseId}-panel`}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => setSelected(i)}
              className={`relative min-h-11 shrink-0 cursor-pointer rounded-full px-4 font-mono text-sm transition-colors duration-200 ${
                isSelected ? "text-primary-fg" : "text-muted hover:text-fg"
              }`}
            >
              {/* Tap pill glide: one shared pill that slides to the selected tab. */}
              {isSelected && (
                <motion.span
                  layoutId={`${baseId}-pill`}
                  aria-hidden
                  className="absolute inset-0 rounded-full bg-primary shadow-glow"
                  transition={reducedMotion ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 32 }}
                />
              )}
              <span className="relative">{g.label}</span>
            </button>
          );
        })}
      </div>

      <div
        id={`${baseId}-panel`}
        data-build
        role="tabpanel"
        aria-labelledby={`${baseId}-tab-${group.id}`}
        tabIndex={0}
        className="mt-8 rounded-2xl border border-line bg-surface p-6 md:p-8"
      >
        <p aria-hidden className="font-mono text-sm text-muted">
          <span className="text-accent">$</span> ls ~/skills/{group.id}
        </p>
        <ul aria-label={`${group.label} skills`} className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3 lg:grid-cols-4">
          {group.skills.map((skill, i) => (
            <li key={skill} className="flex items-center gap-2.5 font-mono text-sm">
              <span aria-hidden className={`size-1.5 shrink-0 rounded-full ${DOT_COLORS[i % DOT_COLORS.length]}`} />
              {skill}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
