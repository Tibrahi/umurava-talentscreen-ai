"use client";

import { Sidebar } from "@/components/layout/sidebar";

// App shell controls the core recruiter dashboard layout: left navigation + right content.
// Keeping this shared wrapper avoids layout duplication and ensures UX consistency.
export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="workspace-shell flex min-h-screen bg-white">
      <Sidebar />
      <main className="workspace-main min-w-0 flex-1 bg-white">
        <div className="workspace-topbar border-b border-border bg-white px-6 py-4">
          <div><h1 className="text-lg font-semibold text-blue-950">TalentScreen AI</h1><p className="text-sm text-blue-800">Recruitment workspace</p></div>
          <a className="workspace-profile-link" href="/profile" aria-label="Open profile"><span>Account</span></a>
        </div>
        <section className="workspace-content p-6">{children}</section>
      </main>
    </div>
  );
}
