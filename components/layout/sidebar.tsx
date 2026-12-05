"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { toggleSidebar } from "@/redux/slices/ui-slice";
import { cn } from "@/components/ui/cn";
import { useRouter } from "next/navigation";

const navItems = [
  { href: "/dashboard", label: "Dashboard", short: "D" },
  { href: "/jobs", label: "Jobs", short: "J" },
  { href: "/applicants", label: "Applicants", short: "A" },
  { href: "/screenings", label: "Screenings", short: "S" },
  { href: "/settings", label: "AI settings", short: "AI" },
];

export function Sidebar() {
  const pathname = usePathname();
  const dispatch = useAppDispatch();
  const router = useRouter();
  const sidebarExpanded = useAppSelector((state) => state.ui.sidebarExpanded);

  return (
    <aside
      className={cn(
        "workspace-sidebar sticky top-0 h-screen border-r border-blue-100 bg-blue-50 text-blue-950 transition-all duration-300",
        sidebarExpanded ? "w-64" : "w-20"
      )}
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between border-b border-blue-100 p-4">
          <div className={cn("font-bold tracking-tight text-blue-950", !sidebarExpanded && "hidden")}>
            Umurava TalentScreen
          </div>
          <button
            type="button"
            aria-label="Toggle sidebar"
            onClick={() => dispatch(toggleSidebar())}
            className="rounded-md border border-blue-200 bg-white px-2 py-1 text-blue-800 hover:bg-blue-100"
          >
            {sidebarExpanded ? "⇤" : "☰"}
          </button>
        </div>
        <nav className="flex-1 space-y-1 p-3">
          {navItems.map((item) => {
            const active = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium transition",
                  active ? "border border-blue-100 bg-white text-primary" : "text-blue-800 hover:bg-white"
                )}
              >
                <span
                  className={cn(
                    "inline-flex h-7 w-7 items-center justify-center rounded-md text-xs font-bold",
                    active ? "bg-primary text-white" : "bg-white text-blue-700"
                  )}
                >
                  {item.short}
                </span>
                {sidebarExpanded && <span>{item.label}</span>}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-blue-100 p-3">
          <button type="button" onClick={async () => { await fetch("/api/auth/logout", { method: "POST" }); router.push("/sign-in"); router.refresh(); }} className="w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-blue-800 hover:bg-white" aria-label="Sign out">{sidebarExpanded ? "Sign out" : "↗"}</button>
        </div>
      </div>
    </aside>
  );
}
