import type { JobInput } from "./types";

const cleanValue = (value: string) => value.replace(/^\s*[-*•]\s*/, "").trim();

/** Convert a plain text job description into form fields without discarding its original prose. */
export function parseJobDescription(input: string): Partial<JobInput> {
  const text = input.replace(/\r\n?/g, "\n").replace(/\u0000/g, "").trim();
  const lines = text.split("\n").map(cleanValue).filter(Boolean);
  const fields: Partial<JobInput> = { description: text };
  const label = (names: string[]) => {
    const match = lines.find((line) => {
      const key = line.split(/:|–|—/)[0]?.trim().toLowerCase();
      return names.includes(key);
    });
    return match?.replace(/^[^:–—]+\s*[:–—]\s*/, "").trim() ?? "";
  };

  const explicitTitle = label(["job title", "position", "role", "title"]);
  if (explicitTitle) fields.title = explicitTitle;
  else if (lines[0] && lines[0].length <= 100 && !/[.!?]$/.test(lines[0])) fields.title = lines[0].replace(/^#+\s*/, "");

  const location = label(["location", "work location", "based in"]);
  if (location) fields.location = location;
  const education = label(["education", "education requirement", "qualification", "qualifications"]);
  if (education) fields.education = education;
  const type = label(["employment type", "job type", "work type"]);
  if (type) fields.employmentType = /part.?time/i.test(type) ? "Part-time" : /contract/i.test(type) ? "Contract" : /intern/i.test(type) ? "Internship" : "Full-time";

  const skillText = label(["required skills", "skills", "technical skills"]);
  if (skillText) fields.requiredSkills = skillText.split(/[,;|\n]/).map((skill) => skill.trim()).filter(Boolean);
  const experienceText = label(["minimum experience", "experience", "years of experience"]);
  const years = `${experienceText}\n${text}`.match(/(?:minimum|min\.?|at least)?\s*(\d{1,2})\s*\+?\s*(?:years?|yrs?)(?:\s+of\s+experience)?/i);
  if (years) fields.minimumExperience = Number(years[1]);
  if (!fields.requiredSkills?.length) {
    const required = lines.find((line) => /^(required skills|technical skills|key skills)\s*:?$/i.test(line));
    if (required) {
      const index = lines.indexOf(required);
      fields.requiredSkills = lines.slice(index + 1).filter((line) => line.length < 70).slice(0, 20);
    }
  }
  return fields;
}
