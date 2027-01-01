import { useEffect, useState } from "react";
import { Pencil, Trash2, X } from "lucide-react";
import { api } from "../lib/api.js";
import { STATUSES, STATUS_META, formatDate, formatDateTime } from "../lib/format.js";
import { useToast } from "../context/ToastContext.jsx";
import { Button, Select, Spinner, StatusBadge } from "./ui.jsx";

/** Slide-over panel with details, status history, and quick actions. */
export default function ApplicationDrawer({ application, onClose, onEdit, onDelete, onStatusChange }) {
  const { notify } = useToast();
  const [timeline, setTimeline] = useState([]);
  const [loadingTimeline, setLoadingTimeline] = useState(false);
  const [timelineError, setTimelineError] = useState("");
  const [savingStatus, setSavingStatus] = useState(false);

  const open = Boolean(application);

  useEffect(() => {
    if (!application) return undefined;
    let cancelled = false;
    setLoadingTimeline(true);
    setTimelineError("");
    api
      .timeline(application.id)
      .then((rows) => {
        if (!cancelled) setTimeline(rows);
      })
      .catch((err) => {
        if (!cancelled) setTimelineError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoadingTimeline(false);
      });
    return () => {
      cancelled = true;
    };
  }, [application]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;

  const changeStatus = async (status) => {
    if (status === application.status) return;
    setSavingStatus(true);
    try {
      const updated = await api.updateApplication(application.id, { status });
      onStatusChange(updated);
      notify(`Moved to ${STATUS_META[status].label}`);
      const rows = await api.timeline(application.id);
      setTimeline(rows);
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setSavingStatus(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Application details"
        className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-white shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4">
          <div className="min-w-0">
            <p className="truncate text-xs font-medium uppercase tracking-wide text-slate-500">{application.company_name}</p>
            <h2 className="truncate text-lg font-semibold text-slate-900">{application.role_title}</h2>
            <div className="mt-2">
              <StatusBadge status={application.status} />
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close details"
            className="shrink-0 rounded-lg p-2 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-4 text-sm">
            <div>
              <dt className="text-slate-500">Applied on</dt>
              <dd className="mt-0.5 font-medium text-slate-900">{formatDate(application.applied_on)}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Source</dt>
              <dd className="mt-0.5 font-medium text-slate-900">{application.source}</dd>
            </div>
            <div className="col-span-2">
              <dt className="text-slate-500">Change status</dt>
              <dd className="mt-1.5">
                <Select
                  aria-label="Change status"
                  value={application.status}
                  disabled={savingStatus}
                  onChange={(e) => changeStatus(e.target.value)}
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {STATUS_META[s].label}
                    </option>
                  ))}
                </Select>
              </dd>
            </div>
            {application.notes && (
              <div className="col-span-2">
                <dt className="text-slate-500">Notes</dt>
                <dd className="mt-1 whitespace-pre-wrap rounded-lg bg-slate-50 p-3 text-slate-700">{application.notes}</dd>
              </div>
            )}
          </dl>

          <section>
            <h3 className="mb-3 text-sm font-semibold text-slate-900">Status history</h3>
            {loadingTimeline ? (
              <div className="flex justify-center py-6">
                <Spinner />
              </div>
            ) : timelineError ? (
              <p className="text-sm text-rose-600">{timelineError}</p>
            ) : timeline.length === 0 ? (
              <p className="text-sm text-slate-500">No history yet.</p>
            ) : (
              <ol className="relative space-y-4 border-l border-slate-200 pl-5">
                {timeline.map((item, i) => (
                  <li key={`${item.changed_at}-${i}`} className="relative">
                    <span className="absolute -left-[26px] top-1 h-2.5 w-2.5 rounded-full bg-indigo-500 ring-4 ring-white" />
                    <p className="text-sm font-medium text-slate-900">
                      {item.from_status ? (
                        <>
                          {STATUS_META[item.from_status]?.label || item.from_status} →{" "}
                          {STATUS_META[item.to_status]?.label || item.to_status}
                        </>
                      ) : (
                        <>Applied</>
                      )}
                    </p>
                    <p className="text-xs text-slate-500">{formatDateTime(item.changed_at)}</p>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>

        <div className="flex gap-2 border-t border-slate-200 px-5 py-4">
          <Button variant="secondary" className="flex-1" onClick={() => onEdit(application)}>
            <Pencil className="h-4 w-4" /> Edit
          </Button>
          <Button variant="danger" className="flex-1" onClick={() => onDelete(application)}>
            <Trash2 className="h-4 w-4" /> Delete
          </Button>
        </div>
      </aside>
    </div>
  );
}
