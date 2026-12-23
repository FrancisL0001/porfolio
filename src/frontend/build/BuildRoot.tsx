import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useBuildContext } from "./BuildProvider";
import { agentFor, Cursor } from "./Cursor";
import { isEngaged, localRect, visibleHeight } from "./geometry";
import { frameAt, planBuild, restingPoint, spawnPoints, type BuildPlan, type Frame, type Point, type Rect } from "./timeline";

export type BuildState = "pending" | "building" | "done";

const DWELL_MS = 150; // engaged this long before a build starts (fly-bys never build)
const GRACE_MS = 450; // after data arrives, how long cursors wait for the real content to mount

interface RootContextValue {
  done: boolean;
  setWaiting: (waiting: boolean) => void;
}

const RootContext = createContext<RootContextValue>({ done: true, setWaiting: () => {} });

/** Inside a build root: while `waiting`, cursors finish the wireframe then wait for the real content. */
export function useBuildWait(waiting: boolean) {
  const { setWaiting } = useContext(RootContext);
  useEffect(() => {
    setWaiting(waiting);
    return () => setWaiting(false);
  }, [waiting, setWaiting]);
}

interface BuildRootProps {
  /** Unique per page: a root with an id already built this visit shows finished. */
  id: string;
  /** Build while true, once the enclosing root is done. Omit to build when engaged on screen. */
  active?: boolean;
  className?: string;
  children: ReactNode;
}

const toRect = (r: DOMRect): Rect => ({ left: r.left, top: r.top, width: r.width, height: r.height });

/** Blocks (`[data-build]`) that belong to this root rather than to a nested one, and are not revealed yet. */
function pendingBlocks(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>("[data-build]")).filter(
    (el) => el.closest("[data-build-root]") === root && !el.hasAttribute("data-built"),
  );
}

function clearBlock(el: HTMLElement) {
  el.style.removeProperty("opacity");
  el.style.removeProperty("clip-path");
}

/**
 * A region that agent cursors build: each `[data-build]` element inside gets a wireframe
 * box, then appears. Content is always in the DOM; only its look changes while building.
 */
export function BuildRoot({ id, active, className = "", children }: BuildRootProps) {
  const ctx = useBuildContext();
  const parent = useContext(RootContext);
  const rootRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<BuildState>(() => (ctx.enabled && !ctx.isBuilt(id) ? "pending" : "done"));
  const effective: BuildState = ctx.enabled ? state : "done";
  const stateRef = useRef(effective);
  stateRef.current = effective;
  const waiting = useRef(false);
  const [overlay, setOverlay] = useState<{ rects: Rect[]; owners: number[] } | null>(null);
  const cursorEls = useRef<(HTMLDivElement | null)[]>([]);
  const boxEls = useRef<(HTMLDivElement | null)[]>([]);

  const finish = useCallback(() => {
    if (stateRef.current === "done") return;
    ctx.markBuilt(id);
    setState("done");
  }, [ctx, id]);

  const begin = useCallback(() => setState((s) => (s === "pending" ? "building" : s)), []);

  const rootValue = useMemo<RootContextValue>(
    () => ({ done: effective === "done", setWaiting: (w) => void (waiting.current = w) }),
    [effective],
  );

  // Trigger: engaged on screen (sections).
  const live = effective !== "done";
  useEffect(() => {
    if (!live || active !== undefined) return;
    const el = rootRef.current;
    if (!el) return;
    let engaged = false;
    let dwell: number | undefined;
    let frame = 0;
    const check = () => {
      frame = 0;
      const r = el.getBoundingClientRect();
      const viewport = window.innerHeight;
      const visible = visibleHeight(r.top, r.bottom, viewport);
      const target = ctx.jumpTarget();
      if (target !== null && target !== id && visible > 0) return finish(); // passed on the way to an anchor
      const now = isEngaged(visible, r.height, viewport, engaged);
      if (now === engaged) return;
      engaged = now;
      window.clearTimeout(dwell);
      if (engaged) dwell = window.setTimeout(begin, DWELL_MS);
      else if (stateRef.current === "building") finish(); // scrolled away mid-build
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(check);
    };
    check();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.clearTimeout(dwell);
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [live, active, ctx, id, begin, finish]);

  // Trigger: told to (flythrough cards), only after the enclosing root is done.
  useEffect(() => {
    if (active === undefined || effective === "done") return;
    if (active && parent.done) {
      if (effective !== "pending") return;
      const dwell = window.setTimeout(begin, DWELL_MS);
      return () => window.clearTimeout(dwell);
    }
    if (effective === "building") finish();
  }, [active, parent.done, effective, begin, finish]);

  // Any pointer press or keypress finishes a running build.
  useEffect(() => {
    if (effective !== "building") return;
    return ctx.onInterrupt(finish);
  }, [effective, ctx, finish]);

  // The runner: plan, animate frame by frame, chain more passes as content arrives.
  useEffect(() => {
    if (effective !== "building") return;
    const root = rootRef.current;
    if (!root) return;
    let raf = 0;
    let plan: BuildPlan;
    let blocks: HTMLElement[] = [];
    let t0 = 0;
    let phase: "work" | "hold" | "exit" = "work";
    let wasWaiting = waiting.current;
    let graceUntil = 0;
    const touched = new Set<HTMLElement>();

    const startPass = (starts: Point[] | null) => {
      blocks = pendingBlocks(root);
      blocks.forEach((el) => touched.add(el));
      const rootBox = toRect(root.getBoundingClientRect());
      const width = root.offsetWidth;
      const rects = blocks.map((el) => localRect(toRect(el.getBoundingClientRect()), rootBox, width));
      // No idle agents: never more cursors than blocks.
      const fresh = () => spawnPoints(Math.min(ctx.cursorCount, Math.max(1, rects.length)), width, rects[0]?.top ?? 0);
      plan = planBuild(rects, starts ?? fresh(), width);
      setOverlay({ rects, owners: plan.blocks.map((b) => b.cursor) });
      boxEls.current = [];
      t0 = performance.now();
      phase = "work";
    };

    const apply = (frame: Frame, now: number) => {
      frame.cursors.forEach((c, i) => {
        const el = cursorEls.current[i];
        if (!el) return;
        const bob = phase === "hold" ? Math.sin(now / 320 + i * 1.7) * 5 : 0;
        el.style.opacity = String(c.opacity);
        el.style.transform = `translate(${c.x}px, ${c.y + bob}px) scale(${c.pressed ? 0.88 : 1})`;
      });
      frame.blocks.forEach((b, i) => {
        const el = blocks[i];
        if (el && !el.hasAttribute("data-built")) {
          el.style.opacity = String(b.reveal);
          el.style.clipPath = `inset(0 ${(1 - b.reveal) * 100}% 0 0)`;
        }
        const box = boxEls.current[i];
        if (box) {
          const cut = (1 - b.draw) * 100;
          box.style.opacity = String(b.outline);
          box.style.clipPath = `inset(0 ${cut}% ${cut}% 0)`;
        }
      });
    };

    const tick = () => {
      const now = performance.now(); // same clock as t0, whatever rAF passes
      if (wasWaiting && !waiting.current) graceUntil = now + GRACE_MS;
      wasWaiting = waiting.current;
      let t = now - t0;
      if (phase === "work" && t >= plan.workEnd) {
        // This pass's blocks are done: hand them back to the page.
        for (const el of blocks) {
          el.setAttribute("data-built", "");
          clearBlock(el);
        }
        phase = "hold";
      }
      if (phase === "hold") {
        if (pendingBlocks(root).length > 0) {
          startPass(plan.cursors.map(restingPoint)); // more content arrived: another pass
          t = 0;
        } else if (waiting.current || now < graceUntil) {
          t = plan.workEnd; // cursors hover where they stopped
        } else {
          phase = "exit"; // nothing more is coming: leave
          t0 = now - plan.workEnd;
          t = plan.workEnd;
        }
      }
      if (phase === "exit" && t >= plan.end) return finish();
      apply(frameAt(plan, t), now);
      raf = requestAnimationFrame(tick);
    };

    startPass(null);
    if (blocks.length === 0 && !waiting.current) {
      finish();
      return;
    }
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      for (const el of touched) clearBlock(el);
      setOverlay(null);
    };
  }, [effective, ctx, finish]);

  return (
    <div
      ref={rootRef}
      data-build-root={id}
      data-build-state={effective}
      className={`relative ${className}`}
      onFocus={live ? finish : undefined}
    >
      <RootContext value={rootValue}>{children}</RootContext>
      {effective === "building" && (
        // Clipped sideways just inside the page padding: spawning cursors must never widen the page
        // (phones would zoom out). Vertical overflow stays visible. The inner layer restores root coordinates.
        <div aria-hidden className="pointer-events-none absolute inset-y-0 -inset-x-4 z-30 overflow-x-clip">
          <div className="absolute top-0 left-4">
          {overlay?.rects.map((r, i) => {
            const { color } = agentFor(overlay.owners[i] ?? 0);
            return (
              <div
                key={i}
                ref={(el) => {
                  boxEls.current[i] = el;
                }}
                className="absolute rounded-lg border border-dashed"
                style={{
                  left: r.left - 4,
                  top: r.top - 4,
                  width: r.width + 8,
                  height: r.height + 8,
                  borderColor: color,
                  background: `color-mix(in srgb, ${color} 7%, transparent)`,
                  opacity: 0,
                }}
              />
            );
          })}
          {Array.from({ length: ctx.cursorCount }, (_, i) => (
            <Cursor
              key={i}
              index={i}
              ref={(el) => {
                cursorEls.current[i] = el;
              }}
            />
          ))}
          </div>
        </div>
      )}
    </div>
  );
}
