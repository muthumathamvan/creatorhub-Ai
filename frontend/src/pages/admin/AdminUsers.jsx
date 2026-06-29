import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import api from "@/lib/api";

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  useEffect(() => { api.get("/admin/users").then(({ data }) => setUsers(data.users)); }, []);
  return (
    <div className="px-6 md:px-12 py-10 md:py-14 max-w-6xl mx-auto" data-testid="admin-users">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <div className="eyebrow mb-3">Users</div>
        <h1 className="font-display font-light text-4xl tracking-tight">{users.length} {users.length === 1 ? "creator" : "creators"} on the platform.</h1>
      </motion.div>
      <div className="mt-10 glass rounded-2xl overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-[10px] uppercase tracking-[0.2em] text-white/40 border-b hairline">
              <th className="px-5 py-4">Name</th>
              <th className="px-5 py-4">Email</th>
              <th className="px-5 py-4">Role</th>
              <th className="px-5 py-4">Credits</th>
              <th className="px-5 py-4">Joined</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u, i) => (
              <tr key={u.id || i} className="border-b hairline last:border-0" data-testid={`user-row-${u.email}`}>
                <td className="px-5 py-4">{u.name}</td>
                <td className="px-5 py-4 text-white/70">{u.email}</td>
                <td className="px-5 py-4">
                  <span className={`text-[10px] uppercase tracking-[0.2em] px-2 py-1 rounded-full ${
                    u.role === "admin" ? "bg-[#F5A623]/15 text-[#F5A623]" : "bg-white/[0.05] text-white/60"
                  }`}>{u.role || "user"}</span>
                </td>
                <td className="px-5 py-4">{u.credits ?? 0}</td>
                <td className="px-5 py-4 text-white/50 text-xs">{(u.created_at || "").slice(0, 10)}</td>
              </tr>
            ))}
            {users.length === 0 && (
              <tr><td colSpan="5" className="px-5 py-10 text-center text-white/40">No users yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
