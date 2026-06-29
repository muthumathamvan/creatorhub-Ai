import { Link, NavLink, useNavigate, Outlet, Navigate } from "react-router-dom";
import { LayoutGrid, Users, Settings, KeyRound, Film, LogOut, ShieldCheck } from "lucide-react";
import { useAuth } from "@/lib/auth";

const NAV = [
  { to: "/admin", label: "Overview", icon: LayoutGrid, end: true },
  { to: "/admin/users", label: "Users", icon: Users },
  { to: "/admin/projects", label: "Projects", icon: Film },
  { to: "/admin/settings", label: "API Keys", icon: KeyRound },
];

export default function AdminLayout() {
  const { user, logout, loading } = useAuth();
  const navigate = useNavigate();

  if (loading) return <div className="min-h-screen grid place-items-center text-white/60">Loading…</div>;
  if (!user) return <Navigate to="/login?next=/admin" replace />;
  if (user.role !== "admin") {
    return (
      <div className="min-h-screen grid place-items-center bg-[#050505] text-white px-6" data-testid="admin-forbidden">
        <div className="glass rounded-2xl p-10 max-w-md text-center">
          <ShieldCheck size={28} className="text-[#F5A623] mx-auto mb-4" />
          <div className="font-display text-2xl mb-2">Admin access required</div>
          <p className="text-sm text-white/60 mb-6">
            This area is restricted to platform administrators.
          </p>
          <Link to="/dashboard" className="btn-amber inline-block text-sm">Back to Studio</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050505] flex">
      <aside className="hidden lg:flex flex-col w-64 shrink-0 border-r hairline bg-[#070707] p-5" data-testid="admin-sidebar">
        <Link to="/" className="flex items-center gap-2 mb-2">
          <div className="h-8 w-8 rounded-md bg-[#F5A623] grid place-items-center">
            <span className="font-display font-bold text-black text-lg">C</span>
          </div>
          <span className="font-display font-medium text-white text-base">CreatorHub<span className="text-[#F5A623]">.AI</span></span>
        </Link>
        <div className="text-[10px] tracking-[0.25em] uppercase text-[#F5A623] mb-3 mt-8 flex items-center gap-2">
          <ShieldCheck size={12} /> Admin Console
        </div>
        <nav className="flex flex-col gap-1">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all ${
                  isActive ? "bg-white/[0.06] text-white" : "text-white/60 hover:bg-white/[0.03] hover:text-white"
                }`}
              data-testid={`admin-nav-${n.label.toLowerCase().replace(/\s+/g, "-")}`}>
              <n.icon size={16} />{n.label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto pt-6 border-t hairline">
          <Link to="/dashboard" className="text-xs text-white/60 hover:text-white block mb-3">← Back to Studio</Link>
          <div className="flex items-center gap-3 px-2">
            <div className="h-8 w-8 rounded-full bg-[#F5A623] grid place-items-center font-display text-sm text-black">
              A
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm truncate">{user.name}</div>
              <div className="text-xs text-white/40 truncate">{user.email}</div>
            </div>
            <button onClick={() => { logout(); navigate("/"); }} className="p-2 text-white/50 hover:text-white" data-testid="admin-logout-btn">
              <LogOut size={14} />
            </button>
          </div>
        </div>
      </aside>

      <main className="flex-1 min-w-0">
        <Outlet />
      </main>
    </div>
  );
}
