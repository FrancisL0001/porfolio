import { useRef, useState } from "react";
import { Download } from "lucide-react";
import { motion } from "motion/react";
import { Link } from "react-router";
import { RESUME_FILENAME, RESUME_URL, SECTIONS } from "../app/sections";
import { usePrefersReducedMotion } from "../effects/useMediaQuery";
import { Magnetic } from "../effects/Magnetic";
import { MobileMenu } from "./MobileMenu";
import { ThemeToggle } from "./ThemeToggle";
import { useNavScroll } from "./useNavScroll";

const SECTION_IDS = SECTIONS.map((s) => s.id);
const SPRING = { type: "spring", stiffness: 420, damping: 34 } as const;

export function Navbar() {
  const reducedMotion = usePrefersReducedMotion();
  const { active, visible } = useNavScroll(SECTION_IDS);
  const [menuOpen, setMenuOpen] = useState(false);
  const [focusInside, setFocusInside] = useState(false); // keyboard focus is in the navbar
  const pressing = useRef(false);
  // Never hide something the user is using, and never move it at all with reduced motion.
  const shown = visible || menuOpen || focusInside || reducedMotion;

  return (
    <motion.header
      data-hidden={shown ? undefined : true}
      animate={{ y: shown ? 0 : "-160%" }}
      transition={reducedMotion ? { duration: 0 } : SPRING}
      // Keyboard focus only: a mouse/touch press also focuses buttons and links in most browsers,
      // and that focus would otherwise pin the bar open until the user clicked elsewhere.
      // The press always arrives before the focus it causes.
      onPointerDown={() => (pressing.current = true)}
      onPointerUp={() => (pressing.current = false)}
      onPointerCancel={() => (pressing.current = false)}
      onFocus={() => setFocusInside(!pressing.current)}
      onBlur={(event) => {
        if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
        setFocusInside(false);
        setMenuOpen(false);
      }}
      className="fixed inset-x-4 top-4 z-50"
    >
      <nav
        aria-label="Main"
        className="mx-auto flex max-w-6xl items-center justify-between gap-4 rounded-full border border-line bg-surface/80 px-4 py-1 backdrop-blur"
      >
        <Link to="/" className="font-mono text-sm font-semibold tracking-tight">
          fsl<span className="text-accent">_</span>
        </Link>

        <ul className="hidden items-center gap-1 md:flex">
          {SECTIONS.map(({ id, label }) => {
            const current = id === active;
            return (
              <li key={id} className="relative">
                {current && (
                  <motion.span
                    layoutId="nav-pill"
                    aria-hidden
                    transition={reducedMotion ? { duration: 0 } : SPRING}
                    className="absolute inset-0 rounded-full bg-fg/10"
                  />
                )}
                <a
                  href={`/#${id}`}
                  aria-current={current ? "location" : undefined}
                  className={`relative block rounded-full px-3 py-2 text-sm transition-colors duration-200 hover:text-fg ${
                    current ? "text-fg" : "text-muted"
                  }`}
                >
                  {label}
                </a>
              </li>
            );
          })}
        </ul>

        <div className="flex items-center gap-1">
          <Magnetic>
            <ThemeToggle />
          </Magnetic>
          <Magnetic>
            <a
              href={RESUME_URL}
              download={RESUME_FILENAME}
              className="flex items-center gap-2 rounded-full bg-primary shadow-glow px-4 py-2 text-sm font-medium text-primary-fg transition-opacity duration-200 hover:opacity-90"
            >
              <Download aria-hidden size={16} />
              Resume
            </a>
          </Magnetic>
          <MobileMenu open={menuOpen} onOpenChange={setMenuOpen} active={active} />
        </div>
      </nav>
    </motion.header>
  );
}
