import { ArrowUp } from "lucide-react";
import { RESUME_FILENAME, RESUME_URL } from "../app/sections";
import { profile } from "../content/profile";

const linkClass = "rounded-sm text-muted transition-colors duration-200 hover:text-fg";

export function Footer() {
  return (
    <footer className="mx-auto mt-12 max-w-6xl border-t border-line px-6 py-10 font-mono text-sm">
      <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <p className="text-muted">
          <span className="text-fg">
            fsl<span className="text-accent">_</span>
          </span>{" "}
          © {new Date().getFullYear()} {profile.name}
        </p>
        <nav aria-label="Footer">
          <ul className="flex flex-wrap items-center gap-x-6 gap-y-3">
            {profile.links.map(({ label, href }) => (
              <li key={label}>
                <a href={href} target="_blank" rel="noopener noreferrer" className={linkClass}>
                  {label}
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              </li>
            ))}
            <li>
              <a href={RESUME_URL} download={RESUME_FILENAME} className={linkClass}>
                Resume
              </a>
            </li>
            <li>
              <a href="#top" className={`${linkClass} inline-flex items-center gap-1.5`}>
                <ArrowUp aria-hidden size={14} />
                Back to top
              </a>
            </li>
          </ul>
        </nav>
      </div>
      <p aria-hidden className="mt-8 text-xs text-muted/70">
        <span className="text-accent">$</span> exit 0<span className="animate-blink">▍</span>
      </p>
    </footer>
  );
}
