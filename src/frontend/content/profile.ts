/**
 * Static personal content (hero + about). Projects and experiences come from
 * the API; this is the copy that only changes when the site is redeployed.
 */
export const profile = {
  name: "Francois Sandy Leutou",
  summary: "Math-CS at Brown University. I build full-stack web apps and machine learning systems.",
  tags: ["software engineering", "machine learning", "system design"],
  links: [
    { label: "GitHub", href: "https://github.com/FrancisL0001" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/francois-leutou" },
  ],
  about: [
    "I'm a Mathematics-Computer Science student at Brown University with a passion for software engineering, machine learning, and a growing interest in system design and architecture. I enjoy exploring new technologies and frameworks, and I'm always looking for opportunities to apply my skills to real-world problems.",
    "In my free time, I work on personal projects, read, hike, and play chess. I built a chess engine in Python and I'm now optimizing it with C++ for performance.",
  ],
  facts: [
    { label: "school", value: "Brown University" },
    { label: "degree", value: "Sc.B. Mathematics-Computer Science" },
    { label: "class of", value: "2029" },
  ],
  hobbies: [
    { label: "chess", detail: "engine in Python → C++" },
    { label: "reading", detail: null },
    { label: "hiking", detail: null },
  ],
  portrait: { alt: "Portrait of Francois Leutou" },
} as const;
