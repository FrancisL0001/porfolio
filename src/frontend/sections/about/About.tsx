import portrait from "../../assets/profile.jpg";
import { profile } from "../../content/profile";
import { VelocityTilt } from "../../effects/VelocityTilt";

export function About() {
  return (
    <div className="grid items-start gap-12 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <figure className="mx-auto w-full max-w-xs md:mx-0">
        <VelocityTilt className="overflow-hidden rounded-2xl border border-line bg-surface">
          <img
            src={portrait}
            alt={profile.portrait.alt}
            width={638}
            height={636}
            loading="lazy"
            decoding="async"
            className="aspect-square w-full object-cover"
          />
        </VelocityTilt>
        <figcaption className="mt-3 font-mono text-xs text-muted">fig. 1: the developer, at rest</figcaption>
      </figure>

      <div>
        <div className="max-w-prose space-y-4 text-lg leading-relaxed">
          {profile.about.map((paragraph) => (
            <p key={paragraph.slice(0, 32)}>{paragraph}</p>
          ))}
        </div>

        <dl className="mt-10 grid gap-x-8 gap-y-4 sm:grid-cols-3">
          {profile.facts.map(({ label, value }) => (
            <div key={label}>
              <dt className="font-mono text-xs uppercase tracking-wider text-muted">{label}</dt>
              <dd className="mt-1">{value}</dd>
            </div>
          ))}
        </dl>

        <h3 className="mt-10 font-mono text-xs uppercase tracking-wider text-muted">off the clock</h3>
        <ul className="mt-3 flex flex-wrap gap-2">
          {profile.hobbies.map(({ label, detail }) => (
            <li key={label} className="rounded-full border border-line px-3 py-1 text-sm">
              {label}
              {detail && <span className="ml-2 font-mono text-xs text-muted">{detail}</span>}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
