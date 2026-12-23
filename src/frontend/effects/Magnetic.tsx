import { useEffect, type PointerEvent, type ReactNode } from "react";
import { motion, useMotionValue, useSpring } from "motion/react";
import { magneticOffset } from "./math";
import { usePointerEffects } from "./useMediaQuery";

const SPRING = { stiffness: 220, damping: 18, mass: 0.4 };

interface MagneticProps {
  children: ReactNode;
  /** Fraction of the pointer's distance from center the element travels. */
  strength?: number;
  /** Stop pulling and spring back, e.g. while the child is busy. */
  disabled?: boolean;
}

/** Pulls its child toward the pointer while hovered, then springs back. */
export function Magnetic({ children, strength = 0.35, disabled = false }: MagneticProps) {
  const enabled = usePointerEffects();
  const x = useSpring(useMotionValue(0), SPRING);
  const y = useSpring(useMotionValue(0), SPRING);

  useEffect(() => {
    if (disabled) {
      x.set(0);
      y.set(0);
    }
  }, [disabled, x, y]);

  if (!enabled) return <span className="inline-block">{children}</span>;

  const onPointerMove = (event: PointerEvent<HTMLSpanElement>) => {
    if (disabled) return;
    const offset = magneticOffset(
      { x: event.clientX, y: event.clientY },
      event.currentTarget.getBoundingClientRect(),
      strength,
    );
    x.set(offset.x);
    y.set(offset.y);
  };

  const reset = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.span
      className="inline-block"
      style={{ x, y }}
      onPointerMove={onPointerMove}
      onPointerLeave={reset}
    >
      {children}
    </motion.span>
  );
}
