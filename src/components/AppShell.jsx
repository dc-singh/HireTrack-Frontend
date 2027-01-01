import { useState } from "react";
import { Briefcase, LayoutDashboard, LogOut, Menu, X } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import DashboardPage from "../pages/DashboardPage.jsx";
import ApplicationsPage from "../pages/ApplicationsPage.jsx";

const NAV_ITEMS = [
  { key: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { key: "applications", label: "Applications", icon: Briefcase },
];

function initialsOf(name = "") {
  return (
    name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join("") || "U"
  );
}

export default function AppShell() {
  const { user, logout } = useAuth();
  const [page, setPage] = useState("dashboard");
  const [menuOpen, setMenuOpen] = useState(false);

  const go = (key) => {
    setPage(key);
    setMenuOpen(false);
  };

  const navButtons = (onClick) =>
    NAV_ITEMS.map(({ key, label, icon: Icon }) => {
      const active = page === key;
      return (
        <button
          key={key}
          type="button"
          onClick={() => onClick(key)}
          aria-current={active ? "page" : undefined}
          className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
            active ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          }`}
        >
          <Icon className="h-5 w-5" />
          {label}
        </button>
      );
    });

  const userBlock = (
    <div className="flex items-center gap-3">
      <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-indigo-600 text-sm font-semibold text-white">
        {initialsOf(user?.full_name)}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-slate-900">{user?.full_name}</p>
        <p className="truncate text-xs text-slate-500">{user?.email}</p>
      </div>
      <button
        type="button"
        onClick={logout}
        aria-label="Sign out"
        title="Sign out"
        className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
      >
        <LogOut className="h-4 w-4" />
      </button>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Desktop sidebar (large screens) */}
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 flex-col border-r border-slate-200 bg-white lg:flex">
        <div className="flex items-center gap-2.5 px-6 py-5">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-indigo-600 text-base font-bold text-white">H</span>
          <span className="text-lg font-bold tracking-tight">HireTrack</span>
        </div>
        <nav className="flex-1 space-y-1 px-3" aria-label="Main">
          {navButtons(go)}
        </nav>
        <div className="border-t border-slate-200 p-4">{userBlock}</div>
      </aside>

      {/* Mobile and tablet top bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
        <div className="flex items-center gap-2.5">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-indigo-600 text-sm font-bold text-white">H</span>
          <span className="font-bold tracking-tight">HireTrack</span>
        </div>
        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          aria-label="Open menu"
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
        >
          <Menu className="h-6 w-6" />
        </button>
      </header>

      {/* Mobile drawer */}
      {menuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/40" onClick={() => setMenuOpen(false)} aria-hidden="true" />
          <aside className="absolute inset-y-0 left-0 flex w-72 max-w-[85%] flex-col bg-white shadow-xl">
            <div className="flex items-center justify-between px-5 py-4">
              <span className="text-lg font-bold tracking-tight">HireTrack</span>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Close menu"
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 px-3" aria-label="Main mobile">
              {navButtons(go)}
            </nav>
            <div className="border-t border-slate-200 p-4">{userBlock}</div>
          </aside>
        </div>
      )}

      <main className="lg:pl-64">
        <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {page === "dashboard" ? <DashboardPage onViewAll={() => go("applications")} /> : <ApplicationsPage />}
        </div>
      </main>
    </div>
  );
}
