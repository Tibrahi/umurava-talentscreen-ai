import { NextResponse } from "next/server";
import { PDFParse } from "pdf-parse";
import { saveApplicant } from "@/lib/db/records";
import { normalizeApplicantPayload } from "@/lib/normalize-applicant";
import { storeResume } from "@/lib/storage";
import { logServerError } from "@/lib/server-log";

export const runtime = "nodejs";
const MAX_FILE_SIZE = 15 * 1024 * 1024;

export async function POST(req: Request) {
  try {
    const form = await req.formData();
    const files = form.getAll("resumes").filter((entry): entry is File => entry instanceof File);
    if (!files.length) return NextResponse.json({ message: "Choose one or more PDF resumes." }, { status: 400 });
    let insertedCount = 0;
    const seen = new Set<string>();
    for (const file of files) {
      if (file.size === 0 || file.size > MAX_FILE_SIZE || !file.name.toLowerCase().endsWith(".pdf")) continue;
      const buffer = Buffer.from(await file.arrayBuffer());
      if (buffer.subarray(0, 5).toString("utf8") !== "%PDF-") continue;
      const resumeStorageKey = await storeResume(file, buffer);
      const parser = new PDFParse({ data: buffer });
      let resumeText = "";
      try { resumeText = (await parser.getText()).text.slice(0, 20000); }
      finally { await parser.destroy(); }
      const guessedName = file.name.replace(/\.pdf$/i, "").replace(/[_-]+/g, " ").trim() || "Unknown Candidate";
      const resumeLines = resumeText.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
      const email = resumeText.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0] ?? "";
      const phone = resumeText.match(/(?:\+?\d[\d\s().-]{7,}\d)/)?.[0]?.trim() ?? "";
      const candidateName = resumeLines.find((line) => line.length < 70 && !/@|https?:\/\//i.test(line) && !/resume|curriculum vitae/i.test(line)) ?? guessedName;
      const years = resumeText.match(/(?:over\s+|at least\s+)?(\d{1,2})\+?\s+years?(?:\s+of\s+(?:professional\s+)?experience)?/i);
      const skillCatalog = ["JavaScript", "TypeScript", "React", "Next.js", "Node.js", "Python", "Java", "C#", "Go", "PHP", "Ruby", "SQL", "PostgreSQL", "MySQL", "MongoDB", "AWS", "Azure", "GCP", "Docker", "Kubernetes", "HTML", "CSS", "Figma", "Excel", "Power BI", "Machine Learning", "Data Analysis", "Project Management"];
      const inferredSkills = skillCatalog.filter((skill) => new RegExp(`\\b${skill.replace(/[.+]/g, "\\$&")}\\b`, "i").test(resumeText));
      const location = resumeLines.find((line) => /^(location|based in|address)\s*:/i.test(line))?.replace(/^[^:]+:\s*/, "") ?? "";
      const education = resumeLines.find((line) => /\b(bachelor|master|ph\.?d|doctorate|diploma|associate|university|college)\b/i.test(line)) ?? "";
      const normalized = normalizeApplicantPayload({ fullName: candidateName, email, phone, location, education, yearsOfExperience: years ? Number(years[1]) : undefined, skills: inferredSkills, summary: resumeLines.slice(0, 6).join(" ").slice(0, 1000), resumeText, source: "pdf", fileName: file.name, resumeStorageKey });
      await saveApplicant({ ...normalized, resumeStorageKey });
      insertedCount += 1;
    }
    return NextResponse.json({ insertedCount, receivedCount: files.length, skippedCount: files.length - insertedCount });
  } catch (error) { logServerError("applicants.upload_resumes", error); return NextResponse.json({ message: error instanceof Error ? error.message : "Unable to upload resumes." }, { status: 500 }); }
}
