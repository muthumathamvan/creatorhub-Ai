import { useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import "@/App.css";

import { AuthProvider, useAuth } from "@/lib/auth";
import Landing from "@/pages/Landing";
import Auth from "@/pages/Auth";
import DashboardLayout from "@/components/DashboardLayout";
import DashboardHome from "@/pages/DashboardHome";
import NewProject from "@/pages/NewProject";
import ProjectView from "@/pages/ProjectView";
import ProjectsList from "@/pages/ProjectsList";
import Templates from "@/pages/Templates";
import Voices from "@/pages/Voices";
import BrandAssets from "@/pages/BrandAssets";
import Exports from "@/pages/Exports";
import Stub from "@/pages/Stub";
import AdminLayout from "@/components/AdminLayout";
import AdminOverview from "@/pages/admin/AdminOverview";
import AdminUsers from "@/pages/admin/AdminUsers";
import AdminProjects from "@/pages/admin/AdminProjects";
import AdminSettings from "@/pages/admin/AdminSettings";

function Protected({ children }) {
  const { user, loading } = useAuth();
  const loc = useLocation();
  if (loading) return <div className="min-h-screen grid place-items-center text-white/60">Loading…</div>;
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(loc.pathname)}`} replace />;
  return children;
}

function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo({ top: 0, behavior: "instant" }); }, [pathname]);
  return null;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <ScrollTop />
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Auth mode="login" />} />
          <Route path="/signup" element={<Auth mode="signup" />} />

          <Route path="/dashboard" element={<Protected><DashboardLayout /></Protected>}>
            <Route index element={<DashboardHome />} />
            <Route path="new" element={<NewProject />} />
            <Route path="projects" element={<ProjectsList />} />
            <Route path="projects/:id" element={<ProjectView />} />
            <Route path="templates" element={<Templates />} />
            <Route path="voices" element={<Voices />} />
            <Route path="brand" element={<BrandAssets />} />
            <Route path="exports" element={<Exports />} />
            <Route path="settings" element={<Stub eyebrow="Settings" title="Workspace settings." body="Manage your account, billing, team seats and API keys." />} />
          </Route>

          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminOverview />} />
            <Route path="users" element={<AdminUsers />} />
            <Route path="projects" element={<AdminProjects />} />
            <Route path="settings" element={<AdminSettings />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <Toaster theme="dark" position="top-right" />
      </BrowserRouter>
    </AuthProvider>
  );
}
