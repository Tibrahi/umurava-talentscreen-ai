import { NextResponse } from "next/server";
import { PDFParse } from "pdf-parse";
import { saveApplicant } from "@/lib/db/records";
import { normalizeApplicantPayload } from "@/lib/normalize-applicant";
import { storeResume } from "@/lib/storage";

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
      const fallbackEmail = `${guessedName.toLowerCase().replace(/[^a-z0-9]+/g, ".").replace(/^\.|\.$/g, "")}@unknown.local`;
      if (seen.has(fallbackEmail)) continue;
      seen.add(fallbackEmail);
      const inferredSkills = Array.from(new Set(["typescript", "javascript", "react", "node", "python", "postgresql", "sql", "aws"].filter((skill) => resumeText.toLowerCase().includes(skill))));
      const normalized = normalizeApplicantPayload({ fullName: guessedName, email: fallbackEmail, yearsOfExperience: 0, education: "Not provided", skills: inferredSkills, summary: "Profile extracted from resume PDF upload", resumeText, source: "pdf", fileName: file.name, resumeStorageKey });
      await saveApplicant({ ...normalized, resumeStorageKey });
      insertedCount += 1;
    }
    return NextResponse.json({ insertedCount, receivedCount: files.length, skippedCount: files.length - insertedCount });
  } catch (error) { return NextResponse.json({ message: error instanceof Error ? error.message : "Unable to upload resumes." }, { status: 500 }); }
}
