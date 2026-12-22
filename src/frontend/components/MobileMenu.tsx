import { useEffect, useId, useRef, useState } from "react";
import { Menu, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { SECTIONS } from "../app/sections";
import { usePrefersReducedMotion } from "../effects/useMediaQuery";

interface MobileMenuProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  active: string | null;
}

interface Origin {
  x: number;
  y: number;
  radius: number;
}

const PANEL_GAP = 8; // px between the bar and the panel

/** Small-screen section menu. The panel grows out of the button with a circular reveal. */
export function MobileMenu({ open, onOpenChange, active }: MobileMenuProps) {
  const reducedMotion = usePrefersReducedMotion();
  const panelId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [origin, setOrigin] = useState<Origin>({ x: 0, y: 0, radius: 0 });

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      onOpenChange(false);
      buttonRef.current?.focus();
    };
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) onOpenChange(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open, onOpenChange]);

  const toggle = () => {
    const button = buttonRef.current;
    const bar = rootRef.current?.closest("header");
    if (!open && button && bar) {
      // Circle centre: the button, in the panel's coordinates (the panel sits just below the bar).
      const b = button.getBoundingClientRect();
      const h = bar.getBoundingClientRect();
      const x = b.left + b.width / 2 - h.left;
      const y = b.top + b.height / 2 - (h.bottom + PANEL_GAP);
      setOrigin({ x, y, radius: Math.hypot(Math.max(x, h.width - x), 400 - y) });
    }
    onOpenChange(!open);
  };

  const clip = (radius: number) => `circle(${radius}px at ${origin.x}px ${origin.y}px)`;

  return (
    <div ref={rootRef} className="md:hidden">
      <button
        ref={buttonRef}
        type="button"
        aria-label="Menu"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={toggle}
        className="grid size-11 cursor-pointer place-items-center rounded-full text-muted transition-colors duration-200 hover:text-fg"
      >
        {open ? <X aria-hidden size={18} /> : <Menu aria-hidden size={18} />}
      </button>
      <AnimatePresence>
        {open && (
          <motion.nav
            id={panelId}
            aria-label="Sections"
            initial={reducedMotion ? false : { clipPath: clip(0) }}
            animate={{ clipPath: clip(origin.radius) }}
            exit={reducedMotion ? { opacity: 0, transition: { duration: 0 } } : { clipPath: clip(0) }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            style={{ top: `calc(100% + ${PANEL_GAP}px)` }}
            className="absolute inset-x-0 rounded-3xl border border-line bg-surface/95 p-3 backdrop-blur"
          >
            <ul>
              {SECTIONS.map(({ id, label }, index) => {
                const current = id === active;
                return (
                  <li key={id}>
                    <a
                      href={`/#${id}`}
                      aria-current={current ? "location" : undefined}
                      onClick={() => onOpenChange(false)}
                      className={`flex min-h-12 items-center gap-3 rounded-2xl px-4 font-display text-lg transition-colors duration-200 hover:bg-fg/5 ${
                        current ? "text-fg" : "text-muted"
                      }`}
                    >
                      <span aria-hidden className={`font-mono text-xs ${current ? "text-accent" : "text-muted"}`}>
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      {label}
                    </a>
                  </li>
                );
              })}
            </ul>
          </motion.nav>
        )}
      </AnimatePresence>
    </div>
  );
}
