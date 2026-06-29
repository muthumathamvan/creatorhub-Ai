import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X } from "lucide-react";
import { useAuth } from "@/lib/auth";

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const { user } = useAuth();
  const { pathname } = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => { setOpen(false); }, [pathname]);

  const links = [
    { to: "/#showcase", label: "Showcase" },
    { to: "/#how", label: "How it works" },
    { to: "/#pricing", label: "Pricing" },
  ];

  return (
    <motion.header
      initial={{ y: -30, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6 }}
      className={`fixed top-0 inset-x-0 z-50 transition-colors ${
        scrolled ? "border-b hairline glass-strong" : ""
      }`}
      data-testid="navbar"
    >
      <div className="max-w-7xl mx-auto px-6 md:px-10 flex items-center justify-between h-16">
        <Link to="/" className="flex items-center gap-2" data-testid="navbar-logo">
          <div className="h-8 w-8 rounded-md bg-[#F5A623] grid place-items-center">
            <span className="font-display font-bold text-black text-lg leading-none">C</span>
          </div>
          <span className="font-display font-medium text-white tracking-tight text-lg">
            CreatorHub<span className="text-[#F5A623]">.AI</span>
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-8">
          {links.map((l) => (
            <a
              key={l.to}
              href={l.to}
              className="text-sm text-white/70 hover:text-white transition-colors"
              data-testid={`nav-link-${l.label.toLowerCase().replace(/\s+/g, "-")}`}
            >
              {l.label}
            </a>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-3">
          {user ? (
            <Link to="/dashboard" className="btn-amber text-sm" data-testid="nav-dashboard-btn">
              Open Studio
            </Link>
          ) : (
            <>
              <Link to="/login" className="text-sm text-white/80 hover:text-white" data-testid="nav-login-btn">
                Log in
              </Link>
              <Link to="/signup" className="btn-amber text-sm" data-testid="nav-signup-btn">
                Start free
              </Link>
            </>
          )}
        </div>

        <button
          className="md:hidden text-white p-2"
          onClick={() => setOpen((v) => !v)}
          data-testid="nav-mobile-toggle"
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="md:hidden overflow-hidden glass-strong border-t hairline"
          >
            <div className="px-6 py-6 flex flex-col gap-4">
              {links.map((l) => (
                <a key={l.to} href={l.to} className="text-white/80">{l.label}</a>
              ))}
              {user ? (
                <Link to="/dashboard" className="btn-amber text-sm text-center">Open Studio</Link>
              ) : (
                <div className="flex gap-2">
                  <Link to="/login" className="btn-ghost text-sm flex-1 text-center">Log in</Link>
                  <Link to="/signup" className="btn-amber text-sm flex-1 text-center">Start free</Link>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
