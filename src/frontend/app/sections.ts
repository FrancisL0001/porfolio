/** Single source of truth for page sections: drives both the navbar and the home page. */
export const SECTIONS = [
  { id: "about", label: "About" },
  { id: "education", label: "Education" },
  { id: "experience", label: "Experience" },
  { id: "projects", label: "Projects" },
  { id: "skills", label: "Skills" },
  { id: "contact", label: "Contact" },
] as const;

export type SectionId = (typeof SECTIONS)[number]["id"];

export const RESUME_URL = "/resume.pdf";
export const RESUME_FILENAME = "Francois-Leutou-Resume.pdf";
