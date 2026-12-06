"use client";

import { useMemo, useState } from "react";
import { ActionMessage } from "@/components/ui/action-message";
import { getErrorMessage } from "@/lib/utils";
import { ApplicantDetailModal } from "@/components/applicants/applicant-detail-modal";
import {
  useGetApplicantsQuery,
  useGetJobsQuery,
  useGetScreeningsQuery,
  useRunScreeningMutation,
} from "@/redux/services/api";
import type { Applicant } from "@/lib/types";
import {
  Zap,
  Trophy,
  ChevronRight,
  Star,
  AlertTriangle,
  CheckCircle,
  User,
  Briefcase,
  Target,
  TrendingUp,
  X,
  Clock,
  MapPin,
  GraduationCap,
} from "@/components/ui/icons";

function ScoreBadge({ score }: { score: number }) {
  const color =
    score >= 80 ? { bg: "#FFFFFF", text: "#000000", border: "rgba(0, 0, 0, 0.12)" }
    : score >= 65 ? { bg: "#FFFFFF", text: "#000000", border: "rgba(0, 0, 0, 0.12)" }
    : score >= 45 ? { bg: "#FFFFFF", text: "#000000", border: "rgba(0, 0, 0, 0.12)" }
    : { bg: "#FFFFFF", text: "#000000", border: "rgba(0, 0, 0, 0.12)" };

  return (
    <div
      style={{
        minWidth: "52px",
        height: "52px",
        borderRadius: "12px",
        background: color.bg,
        border: `1.5px solid ${color.border}`,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
      }}
    >
      <span style={{ fontSize: "16px", fontWeight: 800, color: color.text, lineHeight: 1 }}>{score}</span>
      <span style={{ fontSize: "9px", color: color.text, opacity: 0.7, lineHeight: 1, marginTop: "1px" }}>/100</span>
    </div>
  );
}

function RecommendationBadge({ rec }: { rec: string }) {
  const map: Record<string, { bg: string; text: string }> = {
    "Strongly Recommend": { bg: "#FFFFFF", text: "#000000" },
    Recommend: { bg: "#FFFFFF", text: "#000000" },
    Consider: { bg: "#FFFFFF", text: "#000000" },
    "Do Not Recommend": { bg: "#FFFFFF", text: "#000000" },
  };
  const s = map[rec] || { bg: "#FFFFFF", text: "#000000" };
  return (
    <span
      style={{
        background: s.bg,
        color: s.text,
        borderRadius: "6px",
        padding: "2px 8px",
        fontSize: "11px",
        fontWeight: 700,
      }}
    >
      {rec}
    </span>
  );
}

function getInitials(name: string) {
  return name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);
}

function resolveApplicantMeta(applicant: Applicant) {
  const sp = (applicant.structuredProfile || {}) as Record<string, unknown>;
  const pd = (applicant.profileData || {}) as Record<string, unknown>;
  const raw = (pd.raw || {}) as Record<string, unknown>;

  function safeParse<T>(val: unknown): T[] {
    if (Array.isArray(val)) return val as T[];
    if (typeof val === "string") { try { return JSON.parse(val) as T[]; } catch { return []; } }
    return [];
  }
  function safeObj<T>(val: unknown): T | undefined {
    if (val && typeof val === "object" && !Array.isArray(val)) return val as T;
    if (typeof val === "string") { try { return JSON.parse(val) as T; } catch { return undefined; } }
    return undefined;
  }

  const location = (sp.location || raw["Location"] || "") as string;
  const headline = (sp.headline || raw["Headline"] || applicant.summary || "") as string;
  const expEntries: { startDate?: string; endDate?: string; role?: string; company?: string }[] =
    safeParse(sp.experience || raw["experience"]);
  const eduEntries: { degree?: string; institution?: string }[] =
    safeParse(sp.education || raw["education"]);
  const skills: { name?: string }[] =
    safeParse(sp.skills || raw["skills"] || applicant.skills?.map((s) => ({ name: s })));
  const availability = safeObj<{ status?: string; type?: string }>(sp.availability || raw["availability"]);

  let calcExp = applicant.yearsOfExperience || 0;
  if (calcExp === 0 && expEntries.length > 0) {
    const total = expEntries.reduce((acc, exp) => {
      const start = new Date(((exp.startDate || "") + "-01").slice(0, 10));
      const end = !exp.endDate || exp.endDate === "Present" ? new Date() : new Date((exp.endDate + "-01").slice(0, 10));
      if (isNaN(start.getTime()) || isNaN(end.getTime())) return acc;
      return acc + Math.max(0, (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24 * 365));
    }, 0);
    calcExp = Math.round(total);
  }

  const currentJob = expEntries.find((e) => e.endDate === "Present" || !e.endDate);

  return { location, headline, skills, eduEntries, availability, calcExp, currentJob };
}

export default function ScreeningsPage() {
  const { data: jobs } = useGetJobsQuery();
  const { data: applicants } = useGetApplicantsQuery();
  const { data: screenings, error: screeningsError } = useGetScreeningsQuery(undefined, {
    pollingInterval: 6000,
  });
  const [runScreening] = useRunScreeningMutation();
  const [runningJobIds, setRunningJobIds] = useState<Set<string>>(() => new Set());
  const [selectedJobId, setSelectedJobId] = useState<string>("");
  const [activeScreeningId, setActiveScreeningId] = useState<string | null>(null);
  const [topNByJob, setTopNByJob] = useState<Record<string, 10 | 20>>({});
  const [selectedCandidateId, setSelectedCandidateId] = useState<string | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const [profileModalApplicant, setProfileModalApplicant] = useState<Applicant | null>(null);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [status, setStatus] = useState<{ type: "success" | "error" | "info"; text: string } | null>(null);

  const latestCompleted = useMemo(() => {
    const belongsToSelectedJob = (item: NonNullable<typeof screenings>[number]) =>
      item.status === "completed" && (!selectedJobId || item.jobId === selectedJobId);
    return screenings?.find((item) => item._id === activeScreeningId && belongsToSelectedJob(item))
      ?? screenings?.find(belongsToSelectedJob);
  }, [screenings, selectedJobId, activeScreeningId]);

  const selectedTopN = selectedJobId ? topNByJob[selectedJobId] ?? 10 : 10;
  const isSelectedJobRunning = selectedJobId ? runningJobIds.has(selectedJobId) : false;
  const isRunning = runningJobIds.size > 0;

  const selectedCandidate = useMemo(() => {
    if (!selectedCandidateId || !latestCompleted) return null;
    return latestCompleted.rankedCandidates?.find(
      (c) => String(c.applicantId) === String(selectedCandidateId)
    ) ?? null;
  }, [selectedCandidateId, latestCompleted]);

  const selectedApplicant = useMemo(() => {
    if (!selectedCandidateId) return null;
    return applicants?.find((a) => String(a._id) === String(selectedCandidateId)) ?? null;
  }, [selectedCandidateId, applicants]);

  const handleRunScreening = async (jobId: string) => {
    if (!jobId || runningJobIds.has(jobId)) return;
    setRunningJobIds((current) => new Set(current).add(jobId));
    setSelectedJobId(jobId);
    setSelectedCandidateId(null);
    setPanelOpen(false);
    const target = topNByJob[jobId] ?? 10;
    const jobTitle = jobs?.find((job) => job._id === jobId)?.title ?? "selected job";
    let activeRunId: string | undefined;
    try {
      setStatus({ type: "info", text: `Screening applicants for ${jobTitle} and preparing a top ${target} shortlist…` });
      const started = await runScreening({ action: "start", jobId, topN: target }).unwrap();
      if (!started.screeningId || !started.applicantIds?.length) throw new Error("Screening could not be started. Please retry.");
      activeRunId = started.screeningId;
      for (let index = 0; index < started.applicantIds.length; index += 1) {
        const applicantId = started.applicantIds[index];
        if (!applicantId) continue;
        setStatus({ type: "info", text: `Evaluating applicant ${index + 1} of ${started.applicantIds.length} for ${jobTitle}…` });
        await runScreening({ action: "evaluate", screeningId: started.screeningId, applicantId }).unwrap();
      }
      const response = await runScreening({ action: "finish", screeningId: started.screeningId }).unwrap();
      setActiveScreeningId(response._id);
      setStatus({
        type: "success",
        text: `Screening complete for ${jobTitle}. Results below.`,
      });
    } catch (error) {
      if (activeRunId) await runScreening({ action: "cancel", screeningId: activeRunId }).unwrap().catch(() => undefined);
      setStatus({ type: "error", text: getErrorMessage(error, "Screening failed. Check OpenRouter configuration.") });
    } finally {
      setRunningJobIds((current) => {
        const next = new Set(current);
        next.delete(jobId);
        return next;
      });
    }
  };

  return (
    <div style={{ fontFamily: "Roboto, sans-serif", display: "flex", flexDirection: "column", gap: "24px" }}>

      {/* Status toast */}
      {status && (
        <div
          style={{
            position: "fixed",
            top: "20px",
            right: "20px",
            zIndex: 9999,
            display: "flex",
            alignItems: "center",
            gap: "10px",
            background: status.type === "success" ? "#FFFFFF" : status.type === "error" ? "#FFFFFF" : "#FFFFFF",
            color: status.type === "success" ? "#000000" : status.type === "error" ? "#000000" : "#000000",
            borderRadius: "10px",
            padding: "12px 16px",
            fontSize: "13px",
            fontWeight: 600,
            boxShadow: "0 4px 20px rgba(0,0,0,0.12)",
          }}
        >
          <CheckCircle style={{ width: "16px", height: "16px" }} />
          {status.text}
        </div>
      )}

      {screeningsError && (
        <ActionMessage type="error" message="Could not load screenings. Verify MongoDB settings." />
      )}

      {/* ── Trigger Panel ─────────────────────────────────── */}
      <section
        style={{
          background: "white",
          borderRadius: "20px",
          border: "none",
          overflow: "hidden",
          boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
        }}
      >
        <div
          style={{
            padding: "20px 24px",
            background: "linear-gradient(135deg, #000000, #000000)",
            display: "flex",
            alignItems: "center",
            gap: "12px",
          }}
        >
          <div
            style={{
              width: "36px",
              height: "36px",
              borderRadius: "10px",
              background: "rgba(255,255,255,0.14)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Zap style={{ width: "18px", height: "18px", color: "white" }} />
          </div>
          <div>
            <h2 style={{ margin: 0, fontSize: "17px", fontWeight: 700, color: "white" }}>AI Screening</h2>
            <p style={{ margin: 0, fontSize: "12px", color: "rgba(255,255,255,0.5)" }}>
              The AI creates a rubric for one selected job, then evaluates applicants against it
            </p>
          </div>
        </div>

        <div style={{ padding: "20px 24px" }}>
          {/* Quick trigger */}
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "10px",
              alignItems: "center",
              padding: "16px",
              background: "#FFFFFF",
              borderRadius: "12px",
              border: "none",
              marginBottom: "16px",
            }}
          >
            <select
              style={{
                flex: "1 1 200px",
                padding: "9px 12px",
                borderRadius: "10px",
                border: "none",
                fontSize: "13px",
                color: "#000000",
                background: "white",
                outline: "none",
                cursor: "pointer",
                fontFamily: "inherit",
              }}
              value={selectedJobId}
              onChange={(e) => setSelectedJobId(e.target.value)}
            >
              <option value="">Select a job to screen against…</option>
              {(jobs ?? []).map((job) => (
                <option key={job._id} value={job._id}>
                  {job.title}
                </option>
              ))}
            </select>

            <button
              onClick={() =>
                selectedJobId &&
                setTopNByJob((prev) => ({
                  ...prev,
                  [selectedJobId]: prev[selectedJobId] === 20 ? 10 : 20,
                }))
              }
              disabled={!selectedJobId}
              style={{
                padding: "9px 16px",
                borderRadius: "10px",
                border: "none",
                background: "white",
                fontWeight: 600,
                fontSize: "13px",
                cursor: selectedJobId ? "pointer" : "not-allowed",
                color: "#000000",
                opacity: selectedJobId ? 1 : 0.5,
                display: "flex",
                alignItems: "center",
                gap: "6px",
                fontFamily: "inherit",
              }}
            >
              <Target style={{ width: "14px", height: "14px" }} />
              Top {selectedTopN}
            </button>

            <button
              disabled={!selectedJobId || isSelectedJobRunning}
              onClick={() => handleRunScreening(selectedJobId)}
              style={{
                padding: "10px 20px",
                borderRadius: "10px",
                border: "none",
                background:
                  !selectedJobId || isSelectedJobRunning
                    ? "rgba(0, 0, 0, 0.12)"
                    : "linear-gradient(135deg, #000000, #000000)",
                color: !selectedJobId || isSelectedJobRunning ? "#000000" : "white",
                fontWeight: 700,
                fontSize: "14px",
                cursor: !selectedJobId || isSelectedJobRunning ? "not-allowed" : "pointer",
                display: "flex",
                alignItems: "center",
                gap: "7px",
                fontFamily: "inherit",
              }}
            >
              <Zap style={{ width: "15px", height: "15px" }} />
              {isSelectedJobRunning ? "Analyzing…" : "Run Screening"}
            </button>

            {!jobs?.length && (
              <p style={{ fontSize: "12px", color: "#000000", margin: 0 }}>
                Create a job first to enable screening.
              </p>
            )}
          </div>

          {/* Per-job trigger cards */}
          {jobs && jobs.length > 0 && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: "12px" }}>
              {(jobs ?? []).map((job) => (
                <div
                  key={job._id}
                  style={{
                    background: "white",
                    borderRadius: "12px",
                    border: "none",
                    padding: "14px 16px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "10px",
                  }}
                >
                  <div>
                    <h3 style={{ margin: "0 0 3px", fontSize: "14px", fontWeight: 700, color: "#000000" }}>{job.title}</h3>
                    <p
                      style={{
                        margin: 0,
                        fontSize: "12px",
                        color: "#000000",
                        display: "-webkit-box",
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: "vertical",
                        overflow: "hidden",
                      }}
                    >
                      {job.description}
                    </p>
                  </div>
                  <div style={{ display: "flex", gap: "6px" }}>
                    <button
                      onClick={() =>
                        setTopNByJob((prev) => ({ ...prev, [job._id]: prev[job._id] === 20 ? 10 : 20 }))
                      }
                      style={{
                        padding: "6px 12px",
                        borderRadius: "8px",
                        border: "none",
                        background: "#FFFFFF",
                        fontSize: "12px",
                        fontWeight: 600,
                        color: "#000000",
                        cursor: "pointer",
                        fontFamily: "inherit",
                      }}
                    >
                      Top {topNByJob[job._id] ?? 10}
                    </button>
                    <button
                      disabled={runningJobIds.has(job._id)}
                      onClick={() => handleRunScreening(job._id)}
                      style={{
                        flex: 1,
                        padding: "6px 12px",
                        borderRadius: "8px",
                        border: "none",
                        background: runningJobIds.has(job._id) ? "#e5e5e5" : "#000000",
                        color: runningJobIds.has(job._id) ? "#000000" : "white",
                        fontSize: "12px",
                        fontWeight: 700,
                        cursor: runningJobIds.has(job._id) ? "not-allowed" : "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "5px",
                        fontFamily: "inherit",
                      }}
                    >
                      <Zap style={{ width: "12px", height: "12px" }} />
                      {runningJobIds.has(job._id) ? "Analyzing…" : "Screen this job"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Loading skeletons */}
      {isRunning && (
        <section
          style={{
            background: "white",
            borderRadius: "16px",
            border: "none",
            padding: "24px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "16px" }}>
            <TrendingUp style={{ width: "18px", height: "18px", color: "#000000" }} />
            <h3 style={{ margin: 0, fontSize: "16px", fontWeight: 700, color: "#000000" }}>
              {`AI is evaluating applicants for ${jobs?.find((job) => job._id === selectedJobId)?.title ?? "the selected job"}…`}
            </h3>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: "12px" }}>
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                style={{
                  height: "90px",
                  borderRadius: "10px",
                  background: "linear-gradient(90deg, #FFFFFF 0%, rgba(0, 0, 0, 0.12) 50%, #FFFFFF 100%)",
                  backgroundSize: "200% 100%",
                  animation: "shimmer 1.5s infinite",
                }}
              />
            ))}
          </div>
        </section>
      )}

      {/* ── Results ─────────────────────────────────────────── */}
      {!isRunning && latestCompleted && latestCompleted.rankedCandidates && latestCompleted.rankedCandidates.length > 0 && (
        <section
          style={{
            background: "white",
            borderRadius: "20px",
            border: "none",
            overflow: "hidden",
            boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
          }}
        >
          <div
            style={{
              padding: "18px 24px",
              borderBottom: "1px solid #FFFFFF",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "10px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <Trophy style={{ width: "20px", height: "20px", color: "#000000" }} />
              <h3 style={{ margin: 0, fontSize: "17px", fontWeight: 700, color: "#000000" }}>
                {`Screening Results${jobs?.find((job) => job._id === latestCompleted.jobId)?.title ? ` · ${jobs.find((job) => job._id === latestCompleted.jobId)?.title}` : ""}`}
              </h3>
              <span
                style={{
                  background: "#FFFFFF",
                  color: "#000000",
                  borderRadius: "999px",
                  padding: "2px 10px",
                  fontSize: "12px",
                  fontWeight: 600,
                  border: "1px solid #FFFFFF",
                }}
              >
                {latestCompleted.rankedCandidates.length} candidates ranked
              </span>
            </div>
            <p style={{ flexBasis: "100%", margin: 0, paddingLeft: "30px", fontSize: "12px", lineHeight: 1.5, color: "#4b4b4b" }}>
              The AI generated a weighted rubric for this job. Each candidate’s score is the weighted average of criterion scores; evidence and gaps are shown in the evaluation report.
            </p>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: "0" }}>
            {latestCompleted.rankedCandidates.map((candidate, index) => {
              const applicant = applicants?.find(
                (a) => String(a._id) === String(candidate.applicantId)
              );
              const meta = applicant ? resolveApplicantMeta(applicant) : null;
              const isSelected = selectedCandidateId === String(candidate.applicantId);

              return (
                <div
                  key={`${candidate.applicantId}-${index}`}
                  onClick={() => {
                    setSelectedCandidateId(String(candidate.applicantId));
                    setPanelOpen(true);
                  }}
                  style={{
                    padding: "16px 24px",
                    borderBottom: "none",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "14px",
                    background: isSelected ? "#FFFFFF" : "transparent",
                    transition: "background 0.15s",
                  }}
                  onMouseEnter={(e) => {
                    if (!isSelected) (e.currentTarget as HTMLDivElement).style.background = "#FFFFFF";
                  }}
                  onMouseLeave={(e) => {
                    if (!isSelected) (e.currentTarget as HTMLDivElement).style.background = "transparent";
                  }}
                >
                  {/* Rank */}
                  <div
                    style={{
                      width: "32px",
                      height: "32px",
                      borderRadius: "8px",
                      background:
                        index === 0 ? "#FFFFFF" : index === 1 ? "#FFFFFF" : index === 2 ? "#FFFFFF" : "#FFFFFF",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontWeight: 800,
                      fontSize: "13px",
                      color:
                        index === 0 ? "#000000" : index === 1 ? "#000000" : index === 2 ? "#000000" : "#000000",
                      flexShrink: 0,
                    }}
                  >
                    {candidate.rank || index + 1}
                  </div>

                  {/* Avatar */}
                  <div
                    style={{
                      width: "40px",
                      height: "40px",
                      borderRadius: "10px",
                      background: "linear-gradient(135deg, #000000, #000000)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: "13px",
                      fontWeight: 700,
                      color: "white",
                      flexShrink: 0,
                    }}
                  >
                    {getInitials(applicant?.fullName || "?")}
                  </div>

                  {/* Info */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "3px", flexWrap: "wrap" }}>
                      <span style={{ fontSize: "14px", fontWeight: 700, color: "#000000" }}>
                        {applicant?.fullName || "Unknown Candidate"}
                      </span>
                      <RecommendationBadge rec={candidate.recommendation} />
                    </div>
                    {meta?.headline && (
                      <p
                        style={{
                          margin: "0 0 3px",
                          fontSize: "12px",
                          color: "#000000",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                          maxWidth: "300px",
                        }}
                      >
                        {meta.headline}
                      </p>
                    )}
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                      {meta?.location && (
                        <span style={{ display: "flex", alignItems: "center", gap: "3px", fontSize: "11px", color: "#000000" }}>
                          <MapPin style={{ width: "10px", height: "10px" }} />
                          {meta.location}
                        </span>
                      )}
                      {meta && meta.calcExp > 0 && (
                        <span style={{ display: "flex", alignItems: "center", gap: "3px", fontSize: "11px", color: "#000000" }}>
                          <Clock style={{ width: "10px", height: "10px" }} />
                          {meta.calcExp}y exp
                        </span>
                      )}
                      {meta?.eduEntries && meta.eduEntries.length > 0 && (
                        <span style={{ display: "flex", alignItems: "center", gap: "3px", fontSize: "11px", color: "#000000" }}>
                          <GraduationCap style={{ width: "10px", height: "10px" }} />
                          {meta.eduEntries[0].degree}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Score + arrow */}
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", flexShrink: 0 }}>
                    <ScoreBadge score={candidate.matchScore} />
                    <ChevronRight style={{ width: "16px", height: "16px", color: "white" }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ── Side Panel ───────────────────────────────────────── */}
      {panelOpen && selectedCandidate && selectedApplicant && (
        <>
          {/* Backdrop */}
          <div
            style={{
              position: "fixed",
              inset: 0,
              background: "rgba(0,0,0,0.3)",
              zIndex: 40,
            }}
            onClick={() => setPanelOpen(false)}
          />
          {/* Panel */}
          <div
            style={{
              position: "fixed",
              right: 0,
              top: 0,
              bottom: 0,
              width: "min(480px, 95vw)",
              background: "white",
              boxShadow: "-4px 0 30px rgba(0,0,0,0.15)",
              zIndex: 50,
              overflowY: "auto",
              display: "flex",
              flexDirection: "column",
            }}
          >
            {/* Panel header */}
            <div
              style={{
                padding: "20px 24px",
                background: "linear-gradient(135deg, #000000, #000000)",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexShrink: 0,
              }}
            >
              <div>
                <h3 style={{ margin: "0 0 3px", fontSize: "16px", fontWeight: 700, color: "white" }}>
                  AI Evaluation Report
                </h3>
                <p style={{ margin: 0, fontSize: "12px", color: "rgba(255,255,255,0.5)" }}>
                  #{selectedCandidate.rank || "–"} · {selectedApplicant.fullName}
                </p>
              </div>
              <button
                onClick={() => setPanelOpen(false)}
                style={{
                  width: "32px",
                  height: "32px",
                  borderRadius: "8px",
                  border: "none",
                  background: "rgba(255,255,255,0.1)",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "white",
                }}
              >
                <X style={{ width: "15px", height: "15px" }} />
              </button>
            </div>

            {/* Panel body */}
            <div style={{ padding: "20px 24px", display: "flex", flexDirection: "column", gap: "16px" }}>
              {/* Score + recommendation */}
              <div
                style={{
                  display: "flex",
                  gap: "12px",
                  alignItems: "center",
                  padding: "16px",
                  background: "#FFFFFF",
                  borderRadius: "12px",
                  border: "none",
                }}
              >
                <ScoreBadge score={selectedCandidate.matchScore} />
                <div>
                  <RecommendationBadge rec={selectedCandidate.recommendation} />
                  <p style={{ margin: "4px 0 0", fontSize: "12px", color: "#000000" }}>
                    Weighted score from this job’s AI-generated rubric
                  </p>
                </div>
              </div>

              {/* Applicant quick info */}
              <div
                style={{
                  padding: "14px 16px",
                  background: "white",
                  borderRadius: "12px",
                  border: "none",
                }}
              >
                {(() => {
                  const meta = resolveApplicantMeta(selectedApplicant);
                  return (
                    <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <div
                          style={{
                            width: "36px",
                            height: "36px",
                            borderRadius: "8px",
                            background: "linear-gradient(135deg, #000000, #000000)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontSize: "12px",
                            fontWeight: 700,
                            color: "white",
                          }}
                        >
                          {getInitials(selectedApplicant.fullName || "?")}
                        </div>
                        <div>
                          <p style={{ margin: 0, fontSize: "14px", fontWeight: 700, color: "#000000" }}>
                            {selectedApplicant.fullName}
                          </p>
                          {meta.headline && (
                            <p style={{ margin: 0, fontSize: "12px", color: "#000000" }}>{meta.headline}</p>
                          )}
                        </div>
                      </div>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginTop: "4px" }}>
                        {meta.location && (
                          <span style={{ fontSize: "12px", color: "#000000", display: "flex", alignItems: "center", gap: "3px" }}>
                            <MapPin style={{ width: "11px", height: "11px" }} /> {meta.location}
                          </span>
                        )}
                        {meta.calcExp > 0 && (
                          <span style={{ fontSize: "12px", color: "#000000", display: "flex", alignItems: "center", gap: "3px" }}>
                            <Clock style={{ width: "11px", height: "11px" }} /> {meta.calcExp}y experience
                          </span>
                        )}
                        {meta.availability?.status && (
                          <span
                            style={{
                              fontSize: "11px",
                              fontWeight: 600,
                              color: meta.availability.status === "Available" ? "#000000" : "#000000",
                              background: meta.availability.status === "Available" ? "#FFFFFF" : "#FFFFFF",
                              padding: "1px 7px",
                              borderRadius: "5px",
                            }}
                          >
                            {meta.availability.status}
                          </span>
                        )}
                      </div>
                      {meta.skills.length > 0 && (
                        <div style={{ display: "flex", flexWrap: "wrap", gap: "4px", marginTop: "4px" }}>
                          {meta.skills.slice(0, 5).map((s, i) => (
                            <span
                              key={i}
                              style={{
                                background: "#FFFFFF",
                                color: "#000000",
                                border: "1px solid #FFFFFF",
                                borderRadius: "5px",
                                padding: "1px 7px",
                                fontSize: "11px",
                                fontWeight: 600,
                              }}
                            >
                              {s.name}
                            </span>
                          ))}
                          {meta.skills.length > 5 && (
                            <span style={{ fontSize: "11px", color: "#000000" }}>+{meta.skills.length - 5} more</span>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>

              {/* AI Explanation */}
              {selectedCandidate.explanation && (
                <div
                  style={{
                    padding: "14px 16px",
                    background: "#FFFFFF",
                    borderRadius: "12px",
                    border: "none",
                    borderLeft: "none",
                  }}
                >
                  <p style={{ margin: "0 0 6px", fontSize: "12px", fontWeight: 700, color: "#000000", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                    AI Assessment
                  </p>
                  <p style={{ margin: 0, fontSize: "13px", color: "#000000", lineHeight: 1.65 }}>
                    {selectedCandidate.explanation}
                  </p>
                </div>
              )}

              {selectedCandidate.criteria && selectedCandidate.criteria.length > 0 && (
                <section aria-label="Job-specific evaluation criteria">
                  <div style={{ marginBottom: "10px" }}>
                    <h4 style={{ margin: 0, fontSize: "13px", fontWeight: 700, color: "#000000" }}>AI-generated evaluation criteria</h4>
                    <p style={{ margin: "4px 0 0", fontSize: "11px", color: "#4b4b4b", lineHeight: 1.5 }}>The AI selected these job-specific factors and weights. Criterion ratings are 0–100; the overall score uses the displayed weights.</p>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                    {selectedCandidate.criteria.map((criterion) => (
                      <article key={criterion.id} style={{ padding: "11px 12px", border: "none", borderRadius: "9px", background: "#ffffff" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "10px" }}>
                          <strong style={{ fontSize: "12px", color: "#000000" }}>{criterion.title}</strong>
                          <span style={{ whiteSpace: "nowrap", fontSize: "11px", color: "#000000", fontWeight: 700 }}>{criterion.weight}% weight · {criterion.score}/100</span>
                        </div>
                        <p style={{ margin: "5px 0 0", fontSize: "11px", color: "#4b4b4b", lineHeight: 1.5 }}><b>Why this criterion:</b> {criterion.rationale}</p>
                        <p style={{ margin: "5px 0 0", fontSize: "11px", color: "#4b4b4b", lineHeight: 1.5 }}>{criterion.reasoning}</p>
                        {criterion.evidence.length > 0 && <p style={{ margin: "7px 0 0", fontSize: "11px", color: "#222222", lineHeight: 1.5 }}><b>Evidence:</b> {criterion.evidence.join(" · ")}</p>}
                        {criterion.gaps.length > 0 && <p style={{ margin: "6px 0 0", fontSize: "11px", color: "#222222", lineHeight: 1.5 }}><b>Gap:</b> {criterion.gaps.join(" · ")}</p>}
                      </article>
                    ))}
                  </div>
                </section>
              )}

              {/* Strengths */}
              {selectedCandidate.strengths && selectedCandidate.strengths.length > 0 && (
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: "7px", marginBottom: "10px" }}>
                    <Star style={{ width: "15px", height: "15px", color: "#000000" }} />
                    <h4 style={{ margin: 0, fontSize: "13px", fontWeight: 700, color: "#000000" }}>Strengths</h4>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    {selectedCandidate.strengths.map((s, i) => (
                      <div
                        key={i}
                        style={{
                          display: "flex",
                          alignItems: "flex-start",
                          gap: "8px",
                          padding: "8px 12px",
                          background: "#FFFFFF",
                          borderRadius: "8px",
                          border: "1px solid #FFFFFF",
                        }}
                      >
                        <CheckCircle style={{ width: "13px", height: "13px", color: "#000000", flexShrink: 0, marginTop: "1px" }} />
                        <span style={{ fontSize: "12px", color: "#000000", lineHeight: 1.55 }}>{s}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Gaps */}
              {((selectedCandidate.gapsAndRisks?.length ?? 0) > 0 || (((selectedCandidate as { gaps?: string[] }).gaps?.length ?? 0) > 0)) && (
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: "7px", marginBottom: "10px" }}>
                    <AlertTriangle style={{ width: "15px", height: "15px", color: "#000000" }} />
                    <h4 style={{ margin: 0, fontSize: "13px", fontWeight: 700, color: "#000000" }}>Gaps & Risks</h4>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    {(selectedCandidate.gapsAndRisks || (selectedCandidate as { gaps?: string[] }).gaps || []).map((g, i) => (
                      <div
                        key={i}
                        style={{
                          display: "flex",
                          alignItems: "flex-start",
                          gap: "8px",
                          padding: "8px 12px",
                          background: "#FFFFFF",
                          borderRadius: "8px",
                          border: "none",
                        }}
                      >
                        <AlertTriangle style={{ width: "12px", height: "12px", color: "#000000", flexShrink: 0, marginTop: "2px" }} />
                        <span style={{ fontSize: "12px", color: "#000000", lineHeight: 1.55 }}>{g}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* View full profile button */}
              <button
                onClick={() => {
                  setProfileModalApplicant(selectedApplicant);
                  setProfileModalOpen(true);
                }}
                style={{
                  padding: "12px",
                  borderRadius: "10px",
                  border: "none",
                  background: "white",
                  cursor: "pointer",
                  fontWeight: 700,
                  fontSize: "13px",
                  color: "#000000",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "7px",
                  transition: "background 0.15s",
                  fontFamily: "inherit",
                }}
                onMouseEnter={(e) => ((e.currentTarget as HTMLButtonElement).style.background = "#FFFFFF")}
                onMouseLeave={(e) => ((e.currentTarget as HTMLButtonElement).style.background = "white")}
              >
                <User style={{ width: "14px", height: "14px" }} />
                View Full Talent Profile
              </button>
            </div>
          </div>
        </>
      )}

      {/* Full profile modal */}
      <ApplicantDetailModal
        applicant={profileModalApplicant}
        isOpen={profileModalOpen}
        onClose={() => { setProfileModalOpen(false); setProfileModalApplicant(null); }}
      />

      <style>{`
        @keyframes shimmer {
          0% { background-position: -200% 0; }
          100% { background-position: 200% 0; }
        }
      `}</style>
    </div>
  );
}
