const SKILLS = [
  "javascript", "typescript", "react", "node", "express", "mongodb",
  "sql", "mysql", "postgresql", "python", "java", "c++", "html", "css",
  "tailwind", "bootstrap", "git", "github", "docker", "aws", "redux",
  "next.js", "rest api", "figma", "postman", "linux", "machine learning",
  "data structures", "algorithms", "jwt", "firebase",
];

const SECTIONS = [
  "education", "experience", "projects", "skills", "summary", "certifications",
];

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function findSkills(text) {
  const lower = text.toLowerCase();
  return SKILLS.filter((skill) =>
    new RegExp(`(^|[^a-z0-9])${escape(skill)}($|[^a-z0-9])`).test(lower)
  );
}

export function findSections(text) {
  const lower = text.toLowerCase();
  return SECTIONS.filter((s) => lower.includes(s));
}