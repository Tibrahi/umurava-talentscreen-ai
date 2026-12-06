import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Briefcase, Clock, Users } from "@/components/ui/icons";
import { getCurrentUser } from "@/lib/auth";
import { getDashboardOverview } from "@/lib/db/dashboard";
import { redirect } from "next/navigation";

function text(value: unknown, fallback = "") {
  return typeof value === "string" ? value.trim() || fallback : fallback;
}

function dateLabel(value: Date | string) {
  return new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "Africa/Kigali" }).format(new Date(value));
}

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  const overview = await getDashboardOverview();
  const profile = user.profileData ?? {};
  const initials = user.name.trim().split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase() || "U";
  const hasAvatar = typeof profile.avatarKey === "string" && Boolean(profile.avatarKey);

  return (
    <div className="mx-auto grid w-full max-w-7xl gap-7 pb-10">
      <header className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <span className="page-kicker">RECRUITER WORKSPACE</span>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-neutral-950 sm:text-4xl">Workspace overview</h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-neutral-600">Your open roles, applicant pool, and latest screening work in one place.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/jobs" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-black px-5 text-sm font-semibold text-white transition hover:bg-neutral-800"><Briefcase size={15}/>Manage jobs</Link>
          <Link href="/applicants" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-neutral-100 px-5 text-sm font-semibold text-neutral-900 transition hover:bg-neutral-200"><Users size={15}/>Applicants</Link>
        </div>
      </header>

      <section className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="grid gap-5">
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              { label: "Job openings", value: overview.counts.jobs },
              { label: "Applicants", value: overview.counts.applicants },
              { label: "Screening runs", value: overview.counts.screenings },
            ].map((item) => (
              <article key={item.label} className="rounded-2xl bg-neutral-100 p-5 sm:p-6">
                <p className="text-xs font-medium uppercase tracking-[0.12em] text-neutral-500">{item.label}</p>
                <p className="mt-3 text-4xl font-semibold tracking-tight text-neutral-950">{item.value.toLocaleString()}</p>
              </article>
            ))}
          </div>

          <section className="rounded-2xl bg-neutral-50 p-5 sm:p-6">
            <div className="flex items-center justify-between gap-4">
              <div><p className="text-xs font-medium uppercase tracking-[0.12em] text-neutral-500">Recent activity</p><h2 className="mt-1 text-lg font-semibold text-neutral-950">Screening runs</h2></div>
              <Link href="/screenings" className="inline-flex items-center gap-2 text-sm font-semibold text-neutral-700 hover:text-black">Open screenings<ArrowRight size={14}/></Link>
            </div>
            <div className="mt-5 space-y-2">
              {overview.recentRuns.map((run) => (
                <div key={run.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0"><p className="truncate text-sm font-semibold text-neutral-900">{run.jobTitle}</p><p className="mt-1 text-xs text-neutral-500">Top {run.topN} · {dateLabel(run.createdAt)}</p></div>
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${run.status === "completed" ? "bg-black text-white" : "bg-neutral-200 text-neutral-700"}`}>{run.status === "processing" ? "In progress" : run.status === "completed" ? "Complete" : "Failed"}</span>
                </div>
              ))}
              {!overview.recentRuns.length && <p className="py-6 text-sm text-neutral-500">No screening runs yet. Start with a role and its applicants.</p>}
            </div>
          </section>

          <section className="rounded-2xl bg-white p-1 sm:p-2">
            <div className="flex flex-wrap items-end justify-between gap-3 px-3 pb-3">
              <div><p className="text-xs font-medium uppercase tracking-[0.12em] text-neutral-500">Latest completed screening</p><h2 className="mt-1 text-lg font-semibold text-neutral-950">{overview.latestScreeningJobTitle ?? "Shortlist"}</h2></div>
              {overview.shortlisted.length > 0 && <Link href="/screenings" className="text-sm font-semibold text-neutral-700 hover:text-black">View evaluation<ArrowRight className="ml-2 inline" size={14}/></Link>}
            </div>
            <div className="space-y-1">
              {overview.shortlisted.map((entry) => {
                const candidate = entry as Record<string, unknown> & { _id: string; insight: Record<string, unknown> };
                const score = Number(candidate.insight.matchScore ?? 0);
                return <Link key={candidate._id} href="/applicants" className="flex items-center justify-between gap-4 rounded-xl px-3 py-3 transition hover:bg-neutral-50">
                  <div className="flex min-w-0 items-center gap-3"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-neutral-100 text-xs font-semibold text-neutral-600">#{String(candidate.insight.rank ?? "–")}</span><span className="min-w-0"><span className="block truncate text-sm font-semibold text-neutral-900">{text(candidate.fullName, "Applicant")}</span><span className="mt-1 block truncate text-xs text-neutral-500">{text(candidate.insight.recommendation, "Evaluation available")}</span></span></div>
                  <span className="shrink-0 text-sm font-semibold tabular-nums text-neutral-900">{Number.isFinite(score) ? `${score}%` : "—"}</span>
                </Link>;
              })}
              {!overview.shortlisted.length && <p className="px-3 py-6 text-sm text-neutral-500">Shortlist results will appear here after your first completed screening.</p>}
            </div>
          </section>
        </div>

        <aside className="self-start rounded-2xl bg-black p-6 text-white lg:sticky lg:top-5">
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-neutral-400">Your account</p>
          <div className="mt-5 flex items-center gap-4">
            <span className="relative grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-full bg-neutral-800 text-lg font-semibold text-white">
              {hasAvatar ? <Image src={`/api/profile/image?kind=avatar&v=${encodeURIComponent(String(profile.avatarKey))}`} alt={`${user.name}'s profile`} fill sizes="64px" unoptimized className="object-cover"/> : initials}
            </span>
            <div className="min-w-0"><h2 className="truncate text-lg font-semibold">{user.name}</h2><p className="mt-1 truncate text-xs text-neutral-400">{user.role === "admin" ? "Administrator" : "Recruiter"}</p></div>
          </div>
          <div className="mt-6 space-y-4 text-sm">
            <div><p className="text-xs text-neutral-400">Email</p><p className="mt-1 break-all text-neutral-100">{user.email}</p></div>
            <div><p className="text-xs text-neutral-400">Professional headline</p><p className="mt-1 text-neutral-100">{text(profile.headline, "Add a headline to complete your profile.")}</p></div>
            {text(profile.location) && <div><p className="text-xs text-neutral-400">Location</p><p className="mt-1 text-neutral-100">{text(profile.location)}</p></div>}
          </div>
          <Link href="/profile" className="mt-7 inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-full bg-white px-4 text-sm font-semibold text-black transition hover:bg-neutral-200">View and edit profile<ArrowRight size={14}/></Link>
          <p className="mt-4 flex items-center gap-2 text-[11px] text-neutral-400"><Clock size={12}/>Profile details are private to your account.</p>
        </aside>
      </section>
    </div>
  );
}
