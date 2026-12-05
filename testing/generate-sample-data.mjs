import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const XLSX = require("xlsx");
const outputDir = path.dirname(new URL(import.meta.url).pathname);
const jobs = [
  { slug: "full-stack-software-engineer", title: "Senior Full-Stack Software Engineer", min: 5, skills: ["TypeScript", "React", "Node.js", "PostgreSQL", "API design", "automated testing", "cloud deployment"], degree: "Computer Science", roles: ["Senior Software Engineer", "Full-Stack Engineer", "Software Developer"] },
  { slug: "data-analyst", title: "Data Analyst", min: 3, skills: ["SQL", "PostgreSQL", "Python", "data visualization", "statistics", "data quality", "stakeholder communication"], degree: "Statistics", roles: ["Data Analyst", "Business Intelligence Analyst", "Reporting Analyst"] },
  { slug: "product-designer", title: "Product Designer", min: 4, skills: ["user research", "interaction design", "Figma", "prototyping", "design systems", "accessibility", "usability testing"], degree: "Interaction Design", roles: ["Product Designer", "UX Designer", "Product Design Consultant"] },
  { slug: "backend-engineer", title: "Backend Engineer", min: 4, skills: ["Node.js", "TypeScript", "PostgreSQL", "REST APIs", "database migrations", "authentication", "cloud infrastructure"], degree: "Software Engineering", roles: ["Backend Engineer", "API Engineer", "Platform Developer"] },
  { slug: "talent-acquisition-specialist", title: "Talent Acquisition Specialist", min: 3, skills: ["full-cycle recruiting", "structured interviewing", "applicant tracking systems", "sourcing", "stakeholder management", "candidate experience", "reporting"], degree: "Human Resource Management", roles: ["Talent Acquisition Specialist", "Recruiter", "People Operations Partner"] },
];
const firstNames = ["Aline", "Eric", "Diane", "Jean", "Grace", "Patrick", "Chantal", "Samuel", "Claudine", "David", "Mireille", "Emmanuel", "Alice", "Fabrice", "Carine", "Olivier", "Sandrine", "Claude", "Beata", "Jonathan", "Olive", "Theoneste", "Agnes", "Felix", "Marie", "Kevin", "Esther", "Benjamin", "Solange", "Daniel", "Immaculee", "Christian", "Yvonne", "Alex", "Odette", "Peter", "Beatrice", "Emile", "Jeanne", "Gilbert"];
const lastNames = ["Uwase", "Niyonsenga", "Mukamana", "Habimana", "Mutesi", "Nshimiyimana", "Iradukunda", "Munyaneza", "Uwamahoro", "Nkurunziza", "Ingabire", "Bizimana", "Nyirahabimana", "Mugisha", "Dusabimana", "Kamanzi", "Ndayisaba", "Ishimwe", "Munyakazi", "Mujawamariya", "Rukundo", "Niyonzima", "Nsengimana", "Uwayezu", "Ntakirutimana", "Murekatete", "Rugamba", "Mugabo", "Karemera", "Mutoni", "Byiringiro", "Niyitegeka", "Gatera", "Mukarwego", "Mbarushimana", "Rukundo", "Kayitesi", "Munyentwari", "Munyaneza", "Twagirayezu"];
const locations = ["Kigali, Rwanda", "Huye, Rwanda", "Musanze, Rwanda", "Rubavu, Rwanda", "Kigali, Rwanda"];
const schools = ["University of Rwanda", "University of Kigali", "INES-Ruhengeri", "Adventist University of Central Africa", "Kigali Independent University"];
const employers = ["Imena Digital", "Akazi Labs", "Umucyo Systems", "Kivu Works", "Horizon East Africa", "OpenField Rwanda", "Isoko Technologies", "Nexa Partners", "Ikaze Group", "Cedarline Digital"];
const languageSet = ["Kinyarwanda:Native", "English:Fluent", "French:Conversational"];

function quote(value) {
  const text = value == null ? "" : typeof value === "string" ? value : JSON.stringify(value);
  return `"${text.replaceAll('"', '""')}"`;
}

const rows = [];
for (let jobIndex = 0; jobIndex < jobs.length; jobIndex++) {
  const job = jobs[jobIndex];
  for (let localIndex = 0; localIndex < 200; localIndex++) {
    const index = jobIndex * 200 + localIndex + 1;
    const firstName = firstNames[(localIndex * 7 + jobIndex) % firstNames.length];
    const lastName = lastNames[(Math.floor(localIndex / firstNames.length) + jobIndex * 5) % lastNames.length];
    const fullName = `${firstName} ${lastName}`;
    const email = `candidate${String(index).padStart(4, "0")}@example.test`;
    const years = job.min + (localIndex % 8);
    const role = job.roles[localIndex % job.roles.length];
    const skills = [...job.skills.slice(0, 5 + (localIndex % 3)), ...(localIndex % 2 ? ["Agile delivery", "technical documentation"] : ["cross-functional collaboration", "problem solving"])];
    const currentStartYear = 2026 - Math.max(1, years - 1);
    const experience = [
      { company: employers[(index * 3) % employers.length], role, startDate: `${currentStartYear}-01`, endDate: "Present", description: `Led ${job.title.toLowerCase()} work for a regional product team, translating stakeholder needs into dependable outcomes.`, technologies: job.skills.slice(0, 4), isCurrent: true },
      { company: employers[(index * 5 + 2) % employers.length], role: job.roles[(localIndex + 1) % job.roles.length], startDate: `${currentStartYear - Math.max(1, years - 2)}-02`, endDate: `${currentStartYear - 1}-12`, description: `Delivered team projects, improved quality practices, documented decisions, and supported colleagues.`, technologies: job.skills.slice(1, 5), isCurrent: false },
    ];
    const education = [{ institution: schools[index % schools.length], degree: `Bachelor of ${job.degree}`, fieldOfStudy: job.degree, startYear: 2012 + (index % 9), endYear: 2016 + (index % 9) }];
    const certifications = [
      { name: jobIndex === 0 ? "Professional Scrum Developer" : jobIndex === 1 ? "Microsoft Power BI Data Analyst Associate" : jobIndex === 2 ? "Google UX Design Certificate" : jobIndex === 3 ? "AWS Certified Developer - Associate" : "Professional in Human Resources Foundations", issuer: jobIndex < 4 ? "Professional Learning Institute" : "People Practice Institute", issueDate: `202${index % 6}-0${(index % 9) + 1}` },
      { name: "Data Privacy and Responsible Practice", issuer: "East Africa Learning Network", issueDate: "2024-06" },
    ];
    const projects = [
      { name: `${job.title} Portfolio Project ${String(localIndex + 1).padStart(3, "0")}`, description: `A documented case study demonstrating ${job.skills.slice(0, 3).join(", ")}, delivery decisions, and measurable team outcomes.`, technologies: job.skills.slice(0, 4), role, link: `https://portfolio.example.test/candidate-${String(index).padStart(4, "0")}` },
      { name: "Community Skills Mentorship", description: "Supported a small peer group through practical workshops and shared learning resources.", technologies: ["mentoring", "communication"], role: "Volunteer mentor" },
    ];
    const summary = `${role} with ${years} years of experience supporting ${job.title.toLowerCase()} work. Brings practical strengths in ${skills.slice(0, 4).join(", ")}, collaborative delivery, documentation, and responsible handling of user and organizational data.`;
    rows.push({
      fullName,
      firstName,
      lastName,
      email,
      phone: `+250 000 000 ${String(index).padStart(3, "0")}`,
      headline: `${role} | ${job.skills.slice(0, 3).join(" · ")}`,
      bio: summary,
      summary,
      location: locations[index % locations.length],
      yearsOfExperience: years,
      education: JSON.stringify(education),
      skills: skills.join(", "),
      languages: JSON.stringify(languageSet.map((language) => { const [name, proficiency] = language.split(":"); return { name, proficiency }; })),
      experience: JSON.stringify(experience),
      certifications: JSON.stringify(certifications),
      projects: JSON.stringify(projects),
      availability: JSON.stringify({ status: "Open to Opportunities", type: "Full-time", startDate: "2027-01-15" }),
      socialLinks: JSON.stringify({ linkedin: `https://www.linkedin.com/in/sample-candidate-${String(index).padStart(4, "0")}`, github: `https://github.com/sample-candidate-${String(index).padStart(4, "0")}`, portfolio: `https://portfolio.example.test/candidate-${String(index).padStart(4, "0")}` }),
      targetJobTitle: job.title,
      targetJobSlug: job.slug,
      source: "csv",
      resumeText: `${summary}\n\nExperience: ${experience.map((item) => `${item.role} at ${item.company} (${item.startDate} to ${item.endDate})`).join("; ")}\nEducation: ${education[0].degree} at ${education[0].institution}.\nSkills: ${skills.join(", ")}.\nProjects: ${projects.map((item) => item.name).join("; ")}.`,
    });
  }
}

const columns = Object.keys(rows[0]);
const csv = [columns.map(quote).join(","), ...rows.map((row) => columns.map((column) => quote(row[column])).join(","))].join("\n") + "\n";
fs.writeFileSync(path.join(outputDir, "sample_applicants.csv"), csv, "utf8");
const workbook = XLSX.utils.book_new();
XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(rows), "Applicants");
XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(jobs.map((job) => ({ ...job, requiredSkills: job.skills.join(", ") }))), "Jobs");
XLSX.writeFile(workbook, path.join(outputDir, "sample_applicants.xlsx"));
console.log(`Generated ${rows.length} synthetic sample applicants, 200 for each of ${jobs.length} jobs.`);
