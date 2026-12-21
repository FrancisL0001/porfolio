import { Download } from "lucide-react";
import { Link } from "react-router";
import { RESUME_FILENAME, RESUME_URL, SECTIONS } from "../app/sections";
import { ThemeToggle } from "./ThemeToggle";

export function Navbar() {
  return (
    <header className="fixed inset-x-4 top-4 z-50">
      <nav
        aria-label="Main"
        className="mx-auto flex max-w-6xl items-center justify-between gap-4 rounded-full border border-line bg-surface/80 px-4 py-1 backdrop-blur"
      >
        <Link to="/" className="font-mono text-sm font-semibold tracking-tight">
          fsl<span className="text-accent">_</span>
        </Link>

        {/* Mobile menu (origin-aware) arrives with the navbar polish pass. */}
        <ul className="hidden items-center gap-1 md:flex">
          {SECTIONS.map(({ id, label }) => (
            <li key={id}>
              <a
                href={`/#${id}`}
                className="rounded-full px-3 py-2 text-sm text-muted transition-colors duration-200 hover:text-fg"
              >
                {label}
              </a>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-1">
          <ThemeToggle />
          <a
            href={RESUME_URL}
            download={RESUME_FILENAME}
            className="flex items-center gap-2 rounded-full bg-accent px-4 py-2 text-sm font-medium text-accent-fg transition-opacity duration-200 hover:opacity-90"
          >
            <Download aria-hidden size={16} />
            Resume
          </a>
        </div>
      </nav>
    </header>
  );
}
