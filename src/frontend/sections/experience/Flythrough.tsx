import { useEffect, useRef, useState } from "react";
import {
  motion,
  useMotionValueEvent,
  useScroll,
  useTransform,
  type MotionValue,
} from "motion/react";
import { BuildRoot } from "../../build/BuildRoot";
import type { Experience } from "../../data/experiences";
import { ExperienceCard } from "./ExperienceCard";
import { cardPose, focusFromProgress, stageOnScreen } from "./pose";
import { formatRange } from "../../lib/format";

const SCROLL_PER_CARD_SVH = 80;

interface FlyCardProps {
  experience: Experience;
  index: number;
  focus: MotionValue<number>;
  /** At the front of a stage that is on screen: the agents build it. */
  building: boolean;
}

function FlyCard({ experience, index, focus, building }: FlyCardProps) {
  const z = useTransform(focus, (f) => cardPose(index, f).z);
  const x = useTransform(focus, (f) => cardPose(index, f).x);
  const opacity = useTransform(focus, (f) => cardPose(index, f).opacity);
  // Cards that are nearly invisible should not intercept text selection or clicks.
  const pointerEvents = useTransform(opacity, (o) => (o > 0.5 ? "auto" : "none"));

  return (
    <motion.li
      className="absolute w-[min(88vw,38rem)]"
      style={{ z, x, opacity, pointerEvents, zIndex: -index }}
    >
      <BuildRoot id={`experience-${experience.id}`} active={building}>
        <ExperienceCard experience={experience} />
      </BuildRoot>
    </motion.li>
  );
}

/**
 * Scroll-driven 3D flight through the timeline, oldest first. The section is
 * tall; a sticky viewport holds the scene while scroll moves the camera forward.
 */
export function Flythrough({ experiences }: { experiences: Experience[] }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const count = experiences.length;
  const { scrollYProgress } = useScroll({ target: trackRef, offset: ["start start", "end end"] });
  const focus = useTransform(scrollYProgress, (p) => focusFromProgress(p, count));
  const [current, setCurrent] = useState(0);
  useMotionValueEvent(focus, "change", (f) => setCurrent(Math.round(f)));
  // Cards build only while the stage fills the screen: not while it rises into view or after it has left.
  const { scrollY } = useScroll();
  const [staged, setStaged] = useState(false);
  const checkStaged = () => {
    const r = trackRef.current?.getBoundingClientRect();
    setStaged(r ? stageOnScreen(r.top, r.bottom, window.innerHeight) : false);
  };
  useMotionValueEvent(scrollY, "change", checkStaged);
  useEffect(checkStaged, []);

  const active = experiences[current];

  return (
    <div
      ref={trackRef}
      className="relative"
      style={{ height: `calc(100svh + ${(count - 1) * SCROLL_PER_CARD_SVH}svh)` }}
    >
      <div className="sticky top-0 flex h-svh flex-col items-center justify-center overflow-hidden [perspective:1100px]">
        <ol
          aria-label="Experience timeline"
          className="relative grid h-full w-full place-items-center [transform-style:preserve-3d]"
        >
          {experiences.map((experience, i) => (
            <FlyCard key={experience.id} experience={experience} index={i} focus={focus} building={staged && i === current} />
          ))}
        </ol>

        {/* HUD: decorative position readout; the list above carries the real content. */}
        <div aria-hidden className="absolute inset-x-0 bottom-8 flex flex-col items-center gap-3 font-mono text-xs text-muted">
          <p>
            <span className="text-accent">{String(current + 1).padStart(2, "0")}</span>
            {" / "}
            {String(count).padStart(2, "0")}
            {active && <span> · {formatRange(active.start, active.end)}</span>}
          </p>
          <div className="flex gap-1.5">
            {experiences.map((e, i) => (
              <span
                key={e.id}
                className={`h-1 w-6 rounded-full transition-colors duration-300 ${i <= current ? "bg-accent" : "bg-line"}`}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
