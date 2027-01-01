import { useCallback, useEffect, useState } from "react";
import { BellRing, Briefcase, CalendarClock, Inbox, Percent, Plus } from "lucide-react";
import { api } from "../lib/api.js";
import { STATUSES, STATUS_META, timeAgo } from "../lib/format.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { Button, Card, EmptyState, StatusBadge } from "../components/ui.jsx";
import ApplicationForm from "../components/ApplicationForm.jsx";
import ApplicationDrawer from "../components/ApplicationDrawer.jsx";

function StatCard({ label, value, hint, icon: Icon, tone = "indigo", children }) {
  const tones = {
    indigo: "bg-indigo-50 text-indigo-600",
    emerald: "bg-emerald-50 text-emerald-600",
    amber: "bg-amber-50 text-amber-600",
    slate: "bg-slate-100 text-slate-600",
  };
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${tones[tone]}`}>
          <Icon className="h-4.5 w-4.5" />
        </span>
      </div>
      <p className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{value}</p>
      {children}
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </Card>
  );
}

function SkeletonBlock({ className = "" }) {
  return <div className={`animate-pulse rounded-2xl bg-slate-200/70 ${className}`} />;
}

export default function DashboardPage({ onViewAll }) {
  const { user } = useAuth();
  const { notify } = useToast();
  const [stats, setStats] = useState(null);
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [selected, setSelected] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [s, list] = await Promise.all([api.stats(), api.listApplications()]);
      setStats(s);
      setRecent(list);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSaved = () => load();

  const openNew = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (app) => {
    setSelected(null);
    setEditing(app);
    setFormOpen(true);
  };

  const removeApp = async (app) => {
    if (!window.confirm(`Delete the application at ${app.company_name}? This also deletes its status history.`)) return;
    try {
      await api.deleteApplication(app.id);
      notify("Application deleted");
      setSelected(null);
      load();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const firstName = (user?.full_name || "").split(" ")[0] || "there";

  if (loading && !stats) {
    return (
      <div className="space-y-6">
        <SkeletonBlock className="h-16" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <SkeletonBlock key={i} className="h-32" />
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-3">
          <SkeletonBlock className="h-72 lg:col-span-2" />
          <SkeletonBlock className="h-72" />
        </div>
      </div>
    );
  }

  if (error && !stats) {
    return (
      <Card className="mx-auto max-w-lg p-8 text-center">
        <h2 className="text-lg font-semibold text-slate-900">We couldn't load your dashboard</h2>
        <p className="mt-2 text-sm text-slate-600">{error}</p>
        <Button className="mt-5" onClick={load}>
          Try again
        </Button>
      </Card>
    );
  }

  const total = stats?.total ?? 0;
  const byStatus = stats?.by_status ?? {};
  const inPipeline = (byStatus.screening ?? 0) + (byStatus.interview ?? 0);
  const followUps = stats?.idle_over_threshold ?? 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-indigo-600">Dashboard</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Welcome back, {firstName}
          </h1>
          <p className="mt-1 text-sm text-slate-500">Here is where your applications stand today.</p>
        </div>
        <Button onClick={openNew} className="w-full sm:w-auto">
          <Plus className="h-4 w-4" /> New application
        </Button>
      </div>

      {/* Stat cards: 1 column on phones, 2 on tablets, 4 on large screens */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total applications" value={total} hint="Across all time" icon={Briefcase} />
        <StatCard
          label="Response rate"
          value={`${Number(stats?.response_rate ?? 0).toFixed(1)}%`}
          icon={Percent}
          tone="emerald"
        >
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all"
              style={{ width: `${Math.min(100, stats?.response_rate ?? 0)}%` }}
            />
          </div>
        </StatCard>
        <StatCard label="In pipeline" value={inPipeline} hint="Screening + interview" icon={Inbox} tone="slate" />
        <StatCard label="Needs follow-up" value={followUps} hint="Open for 14+ days" icon={BellRing} tone="amber" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Pipeline */}
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <h2 className="text-sm font-semibold text-slate-900">Pipeline</h2>
            <span className="text-xs font-medium uppercase tracking-wide text-slate-400">By status</span>
          </div>
          <div className="space-y-4 px-5 py-5">
            {STATUSES.map((s) => {
              const count = byStatus[s] ?? 0;
              const pct = total ? Math.round((count / total) * 100) : 0;
              return (
                <div key={s}>
                  <div className="mb-1.5 flex items-center justify-between text-sm">
                    <span className="font-medium text-slate-700">{STATUS_META[s].label}</span>
                    <span className="tabular-nums text-slate-500">
                      {count} <span className="text-slate-400">({pct}%)</span>
                    </span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                    <div className={`h-full rounded-full ${STATUS_META[s].bar} transition-all`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Recent */}
        <Card>
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <h2 className="text-sm font-semibold text-slate-900">Recent applications</h2>
            {recent.length > 0 && (
              <button type="button" onClick={onViewAll} className="text-sm font-medium text-indigo-600 hover:text-indigo-700">
                View all
              </button>
            )}
          </div>
          {recent.length === 0 ? (
            <EmptyState
              icon={CalendarClock}
              title="No applications yet"
              description="Add your first application to start tracking."
              action={
                <Button onClick={openNew}>
                  <Plus className="h-4 w-4" /> Add application
                </Button>
              }
            />
          ) : (
            <ul className="divide-y divide-slate-100">
              {recent.slice(0, 5).map((app) => (
                <li key={app.id}>
                  <button
                    type="button"
                    onClick={() => setSelected(app)}
                    className="flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left hover:bg-slate-50"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">{app.company_name}</p>
                      <p className="truncate text-xs text-slate-500">{app.role_title}</p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <StatusBadge status={app.status} />
                      <span className="text-xs text-slate-400">{timeAgo(app.applied_on)}</span>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <ApplicationForm
        open={formOpen}
        application={editing}
        onClose={() => setFormOpen(false)}
        onSaved={handleSaved}
      />
      <ApplicationDrawer
        application={selected}
        onClose={() => setSelected(null)}
        onEdit={openEdit}
        onDelete={removeApp}
        onStatusChange={(updated) => {
          setSelected(updated);
          handleSaved();
        }}
      />
    </div>
  );
}
