"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { toggleSidebar } from "@/redux/slices/ui-slice";
import { cn } from "@/components/ui/cn";
import { Activity, ArrowRight, Briefcase, KeyRound, Search, UserRound, Users } from "@/components/ui/icons";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: Activity },
  { href: "/jobs", label: "Jobs", icon: Briefcase },
  { href: "/applicants", label: "Applicants", icon: Users },
  { href: "/screenings", label: "Screenings", icon: Search },
  { href: "/profile", label: "Profile", icon: UserRound },
  { href: "/settings", label: "AI settings", icon: KeyRound },
];

export function Sidebar() {
  const pathname = usePathname();
  const dispatch = useAppDispatch();
  const router = useRouter();
  const expanded = useAppSelector((state) => state.ui.sidebarExpanded);

  return <aside className={cn("workspace-sidebar", expanded ? "workspace-sidebar-expanded" : "workspace-sidebar-collapsed")}>
    <div className="sidebar-inner">
      <div className="sidebar-brand-row">
        <Link href="/dashboard" className="sidebar-brand" aria-label="TalentScreen AI dashboard">
          <Image src="/talentscreeningai.png" alt="TalentScreen AI" width={36} height={36} priority />
          {expanded && <span>TalentScreen <b>AI</b></span>}
        </Link>
        <button type="button" aria-label={expanded ? "Collapse sidebar" : "Expand sidebar"} onClick={() => dispatch(toggleSidebar())} className="sidebar-toggle"><span aria-hidden="true">{expanded ? "‹" : "›"}</span></button>
      </div>
      <nav className="workspace-nav" aria-label="Main navigation">
        {navItems.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || (href !== "/dashboard" && pathname.startsWith(`${href}/`));
          return <Link key={href} href={href} aria-label={label} aria-current={active ? "page" : undefined} className={cn("workspace-nav-link", active && "workspace-nav-active")}>
            <Icon className="workspace-nav-icon" size={18}/><span>{label}</span>
          </Link>;
        })}
      </nav>
      <div className="sidebar-footer"><button type="button" onClick={async () => { await fetch("/api/auth/logout", { method: "POST" }); router.push("/sign-in"); router.refresh(); }} className="sidebar-signout"><ArrowRight size={17}/><span>Sign out</span></button></div>
    </div>
  </aside>;
}
