import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { animate, motion, useMotionValue, useTransform, type MotionValue } from "motion/react";
import type { Project } from "../../data/projects";
import { Magnetic } from "../../effects/Magnetic";
import {
  activeIndex,
  angleFromFront,
  cylinderRadius,
  faceAngle,
  momentumTarget,
  rotationToFront,
  stepDeg,
} from "./carousel";
import { ProjectCard } from "./ProjectCard";

const FACE_WIDTH = 288; // px; matches w-72
const FACE_GAP = 32;
const DRAG_THRESHOLD = 6; // px before a press counts as a drag (and not a click)
const SPRING = { type: "spring", stiffness: 140, damping: 22 } as const;

interface CylinderProps {
  projects: Project[];
  onOpen: (project: Project, trigger: HTMLButtonElement) => void;
}

function Face({
  project,
  index,
  count,
  radius,
  rotation,
  isActive,
  onActivate,
  buttonRef,
}: {
  project: Project;
  index: number;
  count: number;
  radius: number;
  rotation: MotionValue<number>;
  isActive: boolean;
  onActivate: (trigger: HTMLButtonElement) => void;
  buttonRef: (el: HTMLButtonElement | null) => void;
}) {
  // Side and back faces dim with their angle from the front.
  const opacity = useTransform(rotation, (r) => 1 - (angleFromFront(r, index, count) / 180) * 0.75);
  return (
    <motion.li
      className="absolute top-0 left-1/2 -ml-36 h-full w-72"
      style={{ opacity, transform: `rotateY(${faceAngle(index, count)}deg) translateZ(${radius}px)` }}
    >
      <ProjectCard project={project} onActivate={onActivate} tabIndex={isActive ? 0 : -1} buttonRef={buttonRef} />
    </motion.li>
  );
}

/** Cards on the outside of a rotating cylinder. Drag/swipe with momentum, arrow keys, or prev/next. */
export function Cylinder({ projects, onOpen }: CylinderProps) {
  const count = projects.length;
  const radius = cylinderRadius(count, FACE_WIDTH, FACE_GAP);
  const rotation = useMotionValue(0);
  const target = useRef(0); // where the cylinder is heading; source of truth for the active face
  const [active, setActive] = useState(0);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const drag = useRef<{ startX: number; startRotation: number; lastX: number; lastT: number; velocity: number; dragging: boolean } | null>(null);
  const suppressClick = useRef(false);

  const goTo = (nextRotation: number, velocity = 0) => {
    target.current = nextRotation;
    setActive(activeIndex(nextRotation, count));
    animate(rotation, nextRotation, { ...SPRING, velocity });
  };

  const step = (direction: 1 | -1, focus: boolean) => {
    const next = target.current - direction * stepDeg(count);
    goTo(next);
    if (focus) buttons.current[activeIndex(next, count)]?.focus({ preventScroll: true });
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    step(event.key === "ArrowRight" ? 1 : -1, true);
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    suppressClick.current = false;
    rotation.stop();
    drag.current = {
      startX: event.clientX,
      startRotation: rotation.get(),
      lastX: event.clientX,
      lastT: event.timeStamp,
      velocity: 0,
      dragging: false,
    };
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    const dx = event.clientX - d.startX;
    if (!d.dragging) {
      if (Math.abs(dx) < DRAG_THRESHOLD) return;
      d.dragging = true;
      // Capture only once it is a real drag, so plain taps still reach the card's button.
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    const degPerPx = stepDeg(count) / FACE_WIDTH; // dragging one card width moves one face
    const dt = (event.timeStamp - d.lastT) / 1000;
    if (dt > 0) d.velocity = ((event.clientX - d.lastX) * degPerPx) / dt;
    d.lastX = event.clientX;
    d.lastT = event.timeStamp;
    rotation.set(d.startRotation + dx * degPerPx);
  };

  const onPointerUp = () => {
    const d = drag.current;
    drag.current = null;
    if (!d?.dragging) return;
    suppressClick.current = true;
    goTo(momentumTarget(rotation.get(), d.velocity, count), d.velocity);
  };

  const activate = (index: number) => (trigger: HTMLButtonElement) => {
    if (suppressClick.current) {
      suppressClick.current = false;
      return;
    }
    if (index === active) onOpen(projects[index]!, trigger);
    else goTo(rotationToFront(target.current, index, count));
  };

  const current = projects[active];

  return (
    <div role="group" aria-roledescription="carousel" aria-label="Projects" onKeyDown={onKeyDown}>
      <div
        className="relative h-[27rem] cursor-grab touch-pan-y select-none overflow-hidden [perspective:1400px] active:cursor-grabbing"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <motion.ol
          aria-label="Project list"
          className="absolute inset-x-0 top-4 bottom-4 [transform-style:preserve-3d]"
          style={{ z: -radius, rotateY: rotation }}
        >
          {projects.map((project, i) => (
            <Face
              key={project.id}
              project={project}
              index={i}
              count={count}
              radius={radius}
              rotation={rotation}
              isActive={i === active}
              onActivate={activate(i)}
              buttonRef={(el) => {
                buttons.current[i] = el;
              }}
            />
          ))}
        </motion.ol>
      </div>

      <div className="mt-6 flex items-center justify-center gap-4">
        <Magnetic>
          <button
            type="button"
            aria-label="Previous project"
            onClick={() => step(-1, false)}
            className="grid size-11 cursor-pointer place-items-center rounded-full border border-line transition-colors duration-200 hover:border-fg"
          >
            <ChevronLeft aria-hidden size={18} />
          </button>
        </Magnetic>
        <p aria-live="polite" className="min-w-40 text-center font-mono text-xs text-muted">
          <span className="sr-only">Project </span>
          <span className="text-accent">{String(active + 1).padStart(2, "0")}</span>
          <span aria-hidden> / </span>
          <span className="sr-only"> of </span>
          {String(count).padStart(2, "0")}
          {current && <span className="sr-only">: {current.title}</span>}
        </p>
        <Magnetic>
          <button
            type="button"
            aria-label="Next project"
            onClick={() => step(1, false)}
            className="grid size-11 cursor-pointer place-items-center rounded-full border border-line transition-colors duration-200 hover:border-fg"
          >
            <ChevronRight aria-hidden size={18} />
          </button>
        </Magnetic>
      </div>
    </div>
  );
}
