import { useRef, type ReactNode } from "react";
import { motion, useScroll, useTransform, type MotionValue } from "motion/react";
import { useMediaQuery, usePrefersReducedMotion } from "../effects/useMediaQuery";
import { COARSE_POINTER } from "./BuildProvider";
import { pageStyle, type PageStyle } from "./pageStyle";

interface SectionProps {
  id?: string;
  className?: string;
  "aria-labelledby"?: string;
  children: ReactNode;
}

function useStyle<K extends keyof PageStyle>(enter: MotionValue<number>, exit: MotionValue<number>, key: K) {
  return useTransform([enter, exit], ([e, x]: number[]) => pageStyle(e ?? 1, x ?? 0)[key]);
}

function FadingSection({ children, ...props }: SectionProps) {
  const ref = useRef<HTMLElement>(null);
  const blurs = !useMediaQuery(COARSE_POINTER); // blur is too costly on phones
  const { scrollYProgress: enter } = useScroll({ target: ref, offset: ["start end", "start start"] });
  const { scrollYProgress: exit } = useScroll({ target: ref, offset: ["end end", "end start"] });
  const opacity = useStyle(enter, exit, "opacity");
  const scale = useStyle(enter, exit, "scale");
  const y = useStyle(enter, exit, "y");
  const blur = useStyle(enter, exit, "blur");
  const origin = useStyle(enter, exit, "origin");
  const filter = useTransform(blur, (b) => (blurs && b > 0.05 ? `blur(${b.toFixed(2)}px)` : "none"));
  const transformOrigin = useTransform(origin, (o) => `50% ${o === "top" ? "0%" : "100%"}`);

  return (
    <motion.section ref={ref} {...props} style={{ opacity, scale, y, filter, transformOrigin }}>
      {children}
    </motion.section>
  );
}

/** A `<section>` that fades and recedes as it leaves the screen, like turning a page. Static with reduced motion. */
export function PageSection(props: SectionProps) {
  const reducedMotion = usePrefersReducedMotion();
  return reducedMotion ? <section {...props} /> : <FadingSection {...props} />;
}
