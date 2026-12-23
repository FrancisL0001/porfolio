import { ArrowDown, ArrowUpRight, Send } from "lucide-react";
import { BuildRoot } from "../../build/BuildRoot";
import { PageSection } from "../../build/PageSection";
import { profile } from "../../content/profile";
import { Magnetic } from "../../effects/Magnetic";

/** The first "page": built by the agents as the site loads. */
export function Hero() {
  return (
    <PageSection aria-labelledby="hero-title" className="relative flex min-h-[80svh] flex-col justify-center py-16">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(var(--line)_1px,transparent_1px)] [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)] bg-size-[24px_24px]"
      />
      <BuildRoot id="hero">
        <p data-build className="w-fit font-mono text-sm text-accent">
          ~/portfolio $ whoami
          <span aria-hidden className="ml-1 inline-block h-4 w-2 translate-y-0.5 animate-blink bg-accent" />
        </p>

        <h1
          data-build
          id="hero-title"
          className="mt-4 w-fit font-display text-6xl font-bold leading-[0.95] tracking-tight md:text-8xl"
        >
          {profile.name}
        </h1>

        <p data-build className="mt-6 max-w-xl text-lg text-muted md:text-xl">
          {profile.summary}
        </p>

        <ul data-build aria-label="Focus areas" className="mt-6 flex w-fit flex-wrap gap-2">
          {profile.tags.map((tag) => (
            <li key={tag} className="rounded-full border border-line px-3 py-1 font-mono text-xs text-muted">
              {tag}
            </li>
          ))}
        </ul>

        <div data-build className="mt-10 flex w-fit flex-wrap gap-3">
          <Magnetic>
            <a
              href="#projects"
              className="flex min-h-11 items-center gap-2 rounded-full bg-primary shadow-glow px-6 font-medium text-primary-fg transition-opacity duration-200 hover:opacity-90"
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
        </div>

        <ul data-build aria-label="Elsewhere" className="mt-8 flex w-fit gap-6">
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
        </ul>
      </BuildRoot>
    </PageSection>
  );
}
