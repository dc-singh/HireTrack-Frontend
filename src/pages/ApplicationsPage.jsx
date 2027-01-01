import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Eye, Pencil, Plus, Search, Trash2, Briefcase } from "lucide-react";
import { api } from "../lib/api.js";
import { STATUSES, STATUS_META, formatDate, timeAgo } from "../lib/format.js";
import { useToast } from "../context/ToastContext.jsx";
import { Button, Card, EmptyState, Input, Select, Spinner, StatusBadge } from "../components/ui.jsx";
import ApplicationForm from "../components/ApplicationForm.jsx";
import ApplicationDrawer from "../components/ApplicationDrawer.jsx";

const PAGE_SIZE = 10;

const SORTS = {
  applied_desc: { label: "Newest applied", fn: (a, b) => b.applied_on.localeCompare(a.applied_on) },
  applied_asc: { label: "Oldest applied", fn: (a, b) => a.applied_on.localeCompare(b.applied_on) },
  company_asc: { label: "Company A–Z", fn: (a, b) => a.company_name.localeCompare(b.company_name) },
};

export default function ApplicationsPage() {
  const { notify } = useToast();
  const [apps, setApps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sort, setSort] = useState("applied_desc");
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [selected, setSelected] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setApps(await api.listApplications());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Reset to page 1 whenever the filters change.
  useEffect(() => {
    setPage(1);
  }, [query, statusFilter, sort]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return apps
      .filter((a) => statusFilter === "all" || a.status === statusFilter)
      .filter((a) => !q || a.company_name.toLowerCase().includes(q) || a.role_title.toLowerCase().includes(q))
      .sort(SORTS[sort].fn);
  }, [apps, query, statusFilter, sort]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const visible = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const openNew = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (app) => {
    setSelected(null);
    setEditing(app);
    setFormOpen(true);
  };

  const handleSaved = (saved) => {
    setApps((list) => {
      const exists = list.some((a) => a.id === saved.id);
      return exists ? list.map((a) => (a.id === saved.id ? { ...a, ...saved } : a)) : [saved, ...list];
    });
    if (selected && selected.id === saved.id) setSelected({ ...selected, ...saved });
  };

  const changeStatus = async (app, status) => {
    if (status === app.status) return;
    try {
      const updated = await api.updateApplication(app.id, { status });
      handleSaved(updated);
      notify(`${app.company_name}: moved to ${STATUS_META[status].label}`);
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const removeApp = async (app) => {
    if (!window.confirm(`Delete the application at ${app.company_name}? This also deletes its status history.`)) return;
    try {
      await api.deleteApplication(app.id);
      setApps((list) => list.filter((a) => a.id !== app.id));
      setSelected(null);
      notify("Application deleted");
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const filtersActive = query || statusFilter !== "all";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-indigo-600">Applications</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">All applications</h1>
          <p className="mt-1 text-sm text-slate-500">
            {apps.length} total · {filtered.length} shown
          </p>
        </div>
        <Button onClick={openNew} className="w-full sm:w-auto">
          <Plus className="h-4 w-4" /> New application
        </Button>
      </div>

      {/* Toolbar: stacks on phones, one row on large screens */}
      <Card className="p-3 sm:p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_200px_200px]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              type="search"
              aria-label="Search applications"
              placeholder="Search company or role"
              className="pl-9"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <Select aria-label="Filter by status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="all">All statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_META[s].label}
              </option>
            ))}
          </Select>
          <Select aria-label="Sort applications" value={sort} onChange={(e) => setSort(e.target.value)}>
            {Object.entries(SORTS).map(([key, v]) => (
              <option key={key} value={key}>
                {v.label}
              </option>
            ))}
          </Select>
        </div>
      </Card>

      {error ? (
        <Card className="p-8 text-center">
          <p className="text-sm text-rose-600">{error}</p>
          <Button variant="secondary" className="mt-4" onClick={load}>
            Try again
          </Button>
        </Card>
      ) : loading ? (
        <Card className="flex justify-center py-16">
          <Spinner />
        </Card>
      ) : filtered.length === 0 ? (
        <Card>
          <EmptyState
            icon={Briefcase}
            title={filtersActive ? "No matching applications" : "No applications yet"}
            description={
              filtersActive
                ? "Try a different search or status filter."
                : "Add your first application and it will show up here."
            }
            action={
              filtersActive ? (
                <Button variant="secondary" onClick={() => { setQuery(""); setStatusFilter("all"); }}>
                  Clear filters
                </Button>
              ) : (
                <Button onClick={openNew}>
                  <Plus className="h-4 w-4" /> Add application
                </Button>
              )
            }
          />
        </Card>
      ) : (
        <>
          {/* Phones: card list */}
          <ul className="space-y-3 md:hidden">
            {visible.map((app) => (
              <li key={app.id}>
                <Card className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-slate-900">{app.company_name}</p>
                      <p className="truncate text-sm text-slate-500">{app.role_title}</p>
                    </div>
                    <StatusBadge status={app.status} />
                  </div>
                  <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
                    <span>
                      {app.source} · {formatDate(app.applied_on)}
                    </span>
                    <span>{timeAgo(app.applied_on)}</span>
                  </div>
                  <div className="mt-4 grid grid-cols-3 gap-2">
                    <Button variant="secondary" className="px-2" onClick={() => setSelected(app)}>
                      <Eye className="h-4 w-4" /> View
                    </Button>
                    <Button variant="secondary" className="px-2" onClick={() => openEdit(app)}>
                      <Pencil className="h-4 w-4" /> Edit
                    </Button>
                    <Button variant="danger" className="px-2" onClick={() => removeApp(app)}>
                      <Trash2 className="h-4 w-4" /> Delete
                    </Button>
                  </div>
                </Card>
              </li>
            ))}
          </ul>

          {/* Tablet and up: table */}
          <Card className="hidden overflow-hidden md:block">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Company &amp; role</th>
                    <th className="hidden px-5 py-3 lg:table-cell">Source</th>
                    <th className="px-5 py-3">Applied</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {visible.map((app) => (
                    <tr key={app.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-slate-900">{app.company_name}</p>
                        <p className="text-slate-500">{app.role_title}</p>
                      </td>
                      <td className="hidden px-5 py-3.5 text-slate-600 lg:table-cell">{app.source}</td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-slate-600">{formatDate(app.applied_on)}</td>
                      <td className="px-5 py-3.5">
                        <select
                          aria-label={`Change status for ${app.company_name}`}
                          value={app.status}
                          onChange={(e) => changeStatus(app, e.target.value)}
                          className={`rounded-full px-3 py-1 text-xs font-medium ring-1 ring-inset focus:outline-none focus:ring-2 focus:ring-indigo-500/40 ${STATUS_META[app.status].badge}`}
                        >
                          {STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {STATUS_META[s].label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => setSelected(app)}
                            aria-label={`View ${app.company_name}`}
                            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEdit(app)}
                            aria-label={`Edit ${app.company_name}`}
                            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeApp(app)}
                            aria-label={`Delete ${app.company_name}`}
                            className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Pagination */}
          {pageCount > 1 && (
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm text-slate-500">
                Page {safePage} of {pageCount}
              </p>
              <div className="flex gap-2">
                <Button variant="secondary" disabled={safePage <= 1} onClick={() => setPage(safePage - 1)}>
                  <ChevronLeft className="h-4 w-4" /> Prev
                </Button>
                <Button variant="secondary" disabled={safePage >= pageCount} onClick={() => setPage(safePage + 1)}>
                  Next <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}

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
        onStatusChange={(updated) => handleSaved(updated)}
      />
    </div>
  );
}
