const ACTION_VERBS = [
  "developed", "built", "created", "designed", "implemented", "integrated",
  "managed", "led", "improved", "optimized", "launched", "analyzed",
  "automated", "deployed",
];

const REQUIRED_SECTIONS = ["education", "experience", "projects", "skills"];

export function calculateATS({
  text, email, phone, sections, resumeSkills, matchPercent, hasJD,
}) {
  const lower = text.toLowerCase();
  const words = text.split(/\s+/).filter(Boolean).length;

  // 1. Keywords (40 points)
  const keywords = hasJD
    ? Math.round((matchPercent / 100) * 40)
    : Math.round((Math.min(resumeSkills.length, 10) / 10) * 40);

  // 2. Sections (20 points, 5 each)
  const sectionScore =
    REQUIRED_SECTIONS.filter((s) => sections.includes(s)).length * 5;

  // 3. Length (15 points)
  let length = 3;
  if (words >= 300 && words <= 800) length = 15;
  else if ((words >= 150 && words < 300) || (words > 800 && words <= 1000))
    length = 8;

  // 4. Action verbs and numbers (15 points)
  const verbCount = ACTION_VERBS.filter((v) => lower.includes(v)).length;
  const numberCount = (text.match(/\d+(\.\d+)?\s?(%|\+|x)/gi) || []).length;
  const verbs =
    Math.round((Math.min(verbCount, 6) / 6) * 8) +
    Math.round((Math.min(numberCount, 3) / 3) * 7);

  // 5. Contact info (10 points)
  const contact = (email ? 5 : 0) + (phone ? 5 : 0);

  const total = keywords + sectionScore + length + verbs + contact;

  return {
    total,
    breakdown: { keywords, sections: sectionScore, length, verbs, contact },
  };
}