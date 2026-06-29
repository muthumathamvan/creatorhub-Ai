import { Link, NavLink, useNavigate, Outlet } from "react-router-dom";
import {
  LayoutGrid, Film, Sparkles, Palette, Mic2, FileVideo, Settings, LogOut,
} from "lucide-react";
import { useAuth } from "@/lib/auth";

const NAV = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutGrid, end: true },
  { to: "/dashboard/projects", label: "Projects", icon: Film },
  { to: "/dashboard/templates", label: "Templates", icon: Sparkles },
  { to: "/dashboard/brand", label: "Brand Assets", icon: Palette },
  { to: "/dashboard/voices", label: "Voice Library", icon: Mic2 },
  { to: "/dashboard/exports", label: "Video Exports", icon: FileVideo },
  { to: "/dashboard/settings", label: "Settings", icon: Settings },
];

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#050505] flex">
      {/* Sidebar */}
      <aside className="hidden lg:flex flex-col w-64 shrink-0 border-r hairline bg-[#070707] p-5" data-testid="dashboard-sidebar">
        <Link to="/" className="flex items-center gap-2 mb-10">
          <div className="h-8 w-8 rounded-md bg-[#F5A623] grid place-items-center">
            <span className="font-display font-bold text-black text-lg">C</span>
          </div>
          <span className="font-display font-medium text-white text-base">CreatorHub<span className="text-[#F5A623]">.AI</span></span>
        </Link>

        <div className="text-[10px] tracking-[0.25em] uppercase text-white/30 mb-3 px-2">Studio</div>
        <nav className="flex flex-col gap-1">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all ${
                  isActive ? "bg-white/[0.06] text-white" : "text-white/60 hover:bg-white/[0.03] hover:text-white"
                }`
              }
              data-testid={`nav-${n.label.toLowerCase().replace(/\s+/g, "-")}`}
            >
              <n.icon size={16} />
              {n.label}
            </NavLink>
          ))}
        </nav>

        <div className="mt-auto pt-6 border-t hairline">
          {user?.role === "admin" && (
            <Link to="/admin" className="block mb-3 text-xs text-[#F5A623] hover:underline flex items-center gap-2" data-testid="open-admin-link">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#F5A623]" /> Open Admin Console →
            </Link>
          )}
          <div className="rounded-xl glass p-4 mb-4">
            <div className="text-[10px] uppercase tracking-[0.2em] text-white/40 mb-1">Credits</div>
            <div className="font-display text-2xl">{user?.credits ?? 0}</div>
            <Link to="/dashboard/settings" className="mt-3 inline-block text-xs text-[#F5A623] hover:underline">Upgrade →</Link>
          </div>
          <div className="flex items-center gap-3 px-2">
            <div className="h-8 w-8 rounded-full bg-white/10 grid place-items-center font-display text-sm">
              {user?.name?.[0]?.toUpperCase() || "U"}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm truncate">{user?.name}</div>
              <div className="text-xs text-white/40 truncate">{user?.email}</div>
            </div>
            <button
              onClick={() => { logout(); navigate("/"); }}
              className="p-2 text-white/50 hover:text-white"
              data-testid="logout-btn"
              title="Log out"
            >
              <LogOut size={14} />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile top bar */}
      <div className="lg:hidden fixed top-0 inset-x-0 z-30 glass-strong border-b hairline">
        <div className="flex items-center justify-between px-4 h-14">
          <Link to="/dashboard" className="flex items-center gap-2">
            <div className="h-7 w-7 rounded-md bg-[#F5A623] grid place-items-center">
              <span className="font-display font-bold text-black text-sm">C</span>
            </div>
            <span className="font-display text-sm">CreatorHub.AI</span>
          </Link>
          <button onClick={() => { logout(); navigate("/"); }} className="text-white/60"><LogOut size={16} /></button>
        </div>
      </div>

      {/* Content */}
      <main className="flex-1 min-w-0 pt-14 lg:pt-0">
        <Outlet />
      </main>
    </div>
  );
}
