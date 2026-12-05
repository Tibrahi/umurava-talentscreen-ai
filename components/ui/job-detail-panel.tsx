import type { Job } from "@/lib/types";

interface JobDetailPanelProps {
  job: Job | null;
  isOpen: boolean;
  onClose: () => void;
}

/** Inline job detail view. Kept in normal document flow so job context stays on the jobs page. */
export function JobDetailPanel({ job, isOpen, onClose }: JobDetailPanelProps) {
  if (!isOpen || !job) return null;
  const paragraphs = job.description.split(/\n\s*\n/).map((part) => part.trim()).filter(Boolean);

  return (
    <section aria-labelledby="selected-job-title" style={{ marginTop: 16, padding: 24, border: "1px solid #2563EB", borderRadius: 16, background: "#FFFFFF", color: "#000000" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start", gap: 16 }}>
        <div>
          <h2 id="selected-job-title" style={{ margin: 0, fontSize: 22, color: "#000000" }}>{job.title}</h2>
          <p style={{ margin: "8px 0 0", color: "#000000" }}>{[job.employmentType, job.location].filter(Boolean).join(" · ")}</p>
        </div>
        <button type="button" onClick={onClose} style={{ border: "1px solid #2563EB", borderRadius: 8, padding: "8px 12px", color: "#2563EB", background: "#FFFFFF", cursor: "pointer" }}>Close</button>
      </div>
      <dl style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: 12, margin: "20px 0", padding: 0 }}>
        {[["Experience", `${job.minimumExperience}+ years`], ["Education", job.education || "Not specified"], ["Skills", job.requiredSkills.join(", ") || "Not specified"]].map(([label, value]) => (
          <div key={label} style={{ padding: 12, border: "1px solid #2563EB", borderRadius: 10 }}><dt style={{ color: "#2563EB", fontSize: 12, fontWeight: 700 }}>{label}</dt><dd style={{ margin: "5px 0 0", overflowWrap: "anywhere" }}>{value}</dd></div>
        ))}
      </dl>
      <h3 style={{ margin: "0 0 10px", fontSize: 16 }}>Job description</h3>
      <div style={{ lineHeight: 1.7, overflowWrap: "anywhere" }}>
        {paragraphs.length ? paragraphs.map((paragraph, index) => <p key={index} style={{ margin: "0 0 12px", whiteSpace: "pre-wrap" }}>{paragraph}</p>) : <p style={{ margin: 0, whiteSpace: "pre-wrap" }}>{job.description}</p>}
      </div>
    </section>
  );
}
