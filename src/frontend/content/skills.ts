/** Static skills content, grouped from the resume. Edit here; no API involved. */
export interface SkillGroup {
  id: string;
  label: string;
  skills: readonly string[];
}

export const SKILL_GROUPS: readonly SkillGroup[] = [
  {
    id: "languages",
    label: "languages",
    skills: ["Python", "TypeScript", "JavaScript", "C", "C++", "SQL", "HTML/CSS", "Racket"],
  },
  {
    id: "frameworks",
    label: "frameworks",
    skills: ["React", "Next.js", "FastAPI", "Flask", "PyTorch", "scikit-learn", "SQLAlchemy", "Tailwind CSS"],
  },
  {
    id: "infra",
    label: "infra",
    skills: ["PostgreSQL", "Docker", "GitHub Actions", "Branch protection", "Vercel", "Railway", "Cloudflare R2"],
  },
  {
    id: "tools",
    label: "tools",
    skills: ["Git", "Bash", "Linux", "Claude Code", "GitHub Copilot", "Codex", "Cosmic CMS"],
  },
  {
    id: "practices",
    label: "practices",
    skills: ["API design", "Unit testing", "Integration testing", "CI/CD", "Functional programming", "Documentation"],
  },
];
