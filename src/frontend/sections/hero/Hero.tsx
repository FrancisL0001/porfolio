import { ArrowDown, ArrowUpRight, Send } from "lucide-react";
import { motion, type Variants } from "motion/react";
import { profile } from "../../content/profile";
import { Magnetic } from "../../effects/Magnetic";
import { usePrefersReducedMotion } from "../../effects/useMediaQuery";

const container: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08, delayChildren: 0.1 } },
};

const item: Variants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] } },
};

export function Hero() {
  // With reduced motion, render the final state immediately: nothing starts hidden.
  const reducedMotion = usePrefersReducedMotion();

  return (
    <section aria-labelledby="hero-title" className="relative flex min-h-[80svh] flex-col justify-center py-16">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(var(--line)_1px,transparent_1px)] [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)] bg-size-[24px_24px]"
      />
      <motion.div variants={container} initial={reducedMotion ? false : "hidden"} animate="show">
        <motion.p variants={item} className="font-mono text-sm text-accent">
          ~/portfolio $ whoami
          <span aria-hidden className="ml-1 inline-block h-4 w-2 translate-y-0.5 animate-blink bg-accent" />
        </motion.p>

        <motion.h1
          id="hero-title"
          variants={item}
          className="mt-4 font-display text-6xl font-bold leading-[0.95] tracking-tight md:text-8xl"
        >
          {profile.name}
        </motion.h1>

        <motion.p variants={item} className="mt-6 max-w-xl text-lg text-muted md:text-xl">
          {profile.summary}
        </motion.p>

        <motion.ul variants={item} aria-label="Focus areas" className="mt-6 flex flex-wrap gap-2">
          {profile.tags.map((tag) => (
            <li key={tag} className="rounded-full border border-line px-3 py-1 font-mono text-xs text-muted">
              {tag}
            </li>
          ))}
        </motion.ul>

        <motion.div variants={item} className="mt-10 flex flex-wrap gap-3">
          <Magnetic>
            <a
              href="#projects"
              className="flex min-h-11 items-center gap-2 rounded-full bg-accent px-6 font-medium text-accent-fg transition-opacity duration-200 hover:opacity-90"
            >
              See my work
              <ArrowDown aria-hidden size={16} />
            </a>
          </Magnetic>
          <Magnetic>
            <a
              href="#contact"
              className="flex min-h-11 items-center gap-2 rounded-full border border-line px-6 font-medium transition-colors duration-200 hover:border-fg"
            >
              Get in touch
              <Send aria-hidden size={16} />
            </a>
          </Magnetic>
        </motion.div>

        <motion.ul variants={item} aria-label="Elsewhere" className="mt-8 flex gap-6">
          {profile.links.map(({ label, href }) => (
            <li key={label}>
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${label} (opens in a new tab)`}
                className="group flex min-h-11 items-center gap-1 font-mono text-sm text-muted transition-colors duration-200 hover:text-fg"
              >
                {label.toLowerCase()}
                <ArrowUpRight
                  aria-hidden
                  size={14}
                  className="transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                />
              </a>
            </li>
          ))}
        </motion.ul>
      </motion.div>
    </section>
  );
}
