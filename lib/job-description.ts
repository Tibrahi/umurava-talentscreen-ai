import type { JobInput } from "./types";

const stripMarkup = (value: string) => value
  .replace(/^\s{0,3}#{1,6}\s*/, "")
  .replace(/\*\*(.*?)\*\*/g, "$1")
  .replace(/__(.*?)__/g, "$1")
  .replace(/(?<!\*)\*([^*]+)\*(?!\*)/g, "$1")
  .replace(/`([^`]+)`/g, "$1")
  .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
  .trim();

const normalizedLabel = (value: string) => stripMarkup(value).replace(/\s*:\s*$/, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const numberWords: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20 };

/** Parse field labels from Markdown/plain text while retaining a readable description. */
export function parseJobDescription(input: string): Partial<JobInput> {
  const source = input.replace(/\r\n?/g, "\n").replace(/\u0000/g, "").trim();
  const lines = source.split("\n").map((line) => line.trim()).filter(Boolean);
  const description = source
    .replace(/^\s{0,3}#{1,6}\s*/gm, "")
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/__(.*?)__/g, "$1")
    .replace(/(?<!\*)\*([^*]+)\*(?!\*)/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .trim();
  const fields: Partial<JobInput> = { description };
  const aliases: Record<string, string[]> = {
    title: ["title", "job title", "role", "position", "job role", "opening"],
    location: ["location", "work location", "based in", "job location"],
    employmentType: ["employment type", "job type", "work type", "employment"],
    minimumExperience: ["minimum experience", "minimum years of experience", "experience", "years of experience", "required experience"],
    education: ["education", "education requirement", "qualification", "qualifications", "degree", "education and qualifications"],
    requiredSkills: ["required skills", "skills", "technical skills", "key skills", "required qualifications and skills"],
  };
  const values = new Map<string, string>();
  for (const line of lines) {
    const cleanLine = stripMarkup(line.replace(/^[-*+]\s+/, ""));
    const colon = cleanLine.indexOf(":");
    if (colon < 0) continue;
    const key = normalizedLabel(cleanLine.slice(0, colon));
    const value = cleanLine.slice(colon + 1).trim();
    for (const [field, names] of Object.entries(aliases)) {
      if (names.includes(key) && value) values.set(field, value);
    }
  }

  const rawTitle = values.get("title");
  if (rawTitle) fields.title = stripMarkup(rawTitle);
  else {
    const firstHeading = lines.find((line) => /^\s{0,3}#{1,6}\s+/.test(line));
    const fallbackTitle = firstHeading ? stripMarkup(firstHeading) : stripMarkup(lines[0] ?? "");
    if (fallbackTitle && fallbackTitle.length <= 120 && !/[.!?]$/.test(fallbackTitle)) fields.title = fallbackTitle;
  }

  const location = values.get("location");
  if (location) fields.location = stripMarkup(location);
  const education = values.get("education");
  if (education) fields.education = stripMarkup(education);
  const type = values.get("employmentType");
  if (type) fields.employmentType = /part[ -]?time/i.test(type) ? "Part-time" : /contract|freelance|temporary/i.test(type) ? "Contract" : /intern/i.test(type) ? "Internship" : "Full-time";

  const skills = values.get("requiredSkills");
  if (skills) fields.requiredSkills = skills.split(/[,;|]/).map((skill) => stripMarkup(skill.replace(/^[-*+]\s*/, ""))).filter(Boolean);

  const experienceLabel = values.get("minimumExperience") ?? "";
  const experienceMatch = `${experienceLabel}\n${source}`.match(/(?:minimum|min\.?|at least)?\s*(\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty)\s*\+?\s*(?:years?|yrs?)(?:\s+of\s+(?:relevant\s+)?experience)?/i);
  if (experienceMatch) fields.minimumExperience = Number(experienceMatch[1]) || numberWords[experienceMatch[1].toLowerCase()] || 0;
  return fields;
}
