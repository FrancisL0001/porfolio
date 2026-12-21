import { useEffect, useRef, type PointerEvent, type ReactNode } from "react";
import { motion, useMotionValue, useSpring } from "motion/react";
import { tiltFromVelocity, type Point } from "./math";
import { usePointerEffects } from "./useMediaQuery";

const SPRING = { stiffness: 180, damping: 14 };
const MAX_DEG = 14;
const SENSITIVITY = 0.012; // degrees per px/s
const SETTLE_MS = 90; // pointer considered still after this long without moves

interface VelocityTiltProps {
  children: ReactNode;
  className?: string;
}

/** Tilts in the direction the pointer is moving, proportional to its speed. */
export function VelocityTilt({ children, className }: VelocityTiltProps) {
  const enabled = usePointerEffects();
  const rotateX = useSpring(useMotionValue(0), SPRING);
  const rotateY = useSpring(useMotionValue(0), SPRING);
  const last = useRef<(Point & { t: number }) | null>(null);
  const settleTimer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(settleTimer.current), []);

  if (!enabled) return <div className={className}>{children}</div>;

  const settle = () => {
    last.current = null;
    rotateX.set(0);
    rotateY.set(0);
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const now = { x: event.clientX, y: event.clientY, t: event.timeStamp };
    const prev = last.current;
    last.current = now;
    if (prev && now.t > prev.t) {
      const dt = (now.t - prev.t) / 1000;
      const tilt = tiltFromVelocity(
        { x: (now.x - prev.x) / dt, y: (now.y - prev.y) / dt },
        MAX_DEG,
        SENSITIVITY,
      );
      rotateX.set(tilt.rotateX);
      rotateY.set(tilt.rotateY);
    }
    window.clearTimeout(settleTimer.current);
    settleTimer.current = window.setTimeout(settle, SETTLE_MS);
  };

  return (
    <motion.div
      className={className}
      style={{ rotateX, rotateY, transformPerspective: 800 }}
      onPointerMove={onPointerMove}
      onPointerLeave={settle}
    >
      {children}
    </motion.div>
  );
}
