import { SECTIONS } from "./sections";

/** Section shells only; each is replaced by its real component as it is built. */
export function HomePage() {
  return (
    <>
      <section aria-labelledby="hero-title" className="py-24">
        <p className="font-mono text-sm text-accent">~/portfolio $</p>
        <h1 id="hero-title" className="mt-4 font-display text-5xl font-bold tracking-tight md:text-7xl">
          Francois Leutou
        </h1>
      </section>
      {SECTIONS.map(({ id, label }) => (
        <section key={id} id={id} aria-labelledby={`${id}-title`} className="border-t border-line py-24">
          <h2 id={`${id}-title`} className="font-display text-3xl font-semibold">
            {label}
          </h2>
        </section>
      ))}
    </>
  );
}
