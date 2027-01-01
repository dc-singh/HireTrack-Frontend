import { useEffect, useState } from "react";
import { api } from "../lib/api.js";
import { SOURCES, STATUSES, STATUS_META, todayISO } from "../lib/format.js";
import { useToast } from "../context/ToastContext.jsx";
import { Button, Field, Input, Modal, Select, Textarea } from "./ui.jsx";

const EMPTY = {
  company_name: "",
  role_title: "",
  source: "LinkedIn",
  applied_on: "",
  status: "applied",
  notes: "",
};

/**
 * Create or edit an application.
 * Pass `application` to edit; leave it out to create.
 */
export default function ApplicationForm({ open, onClose, application, onSaved }) {
  const { notify } = useToast();
  const editing = Boolean(application);
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setServerError("");
    setValues(
      application
        ? {
            company_name: application.company_name || "",
            role_title: application.role_title || "",
            source: application.source || "Other",
            applied_on: application.applied_on || todayISO(),
            status: application.status || "applied",
            notes: application.notes || "",
          }
        : { ...EMPTY, applied_on: todayISO() },
    );
  }, [open, application]);

  const set = (field) => (e) => {
    setValues((v) => ({ ...v, [field]: e.target.value }));
    if (errors[field]) setErrors((er) => ({ ...er, [field]: undefined }));
  };

  const validate = () => {
    const next = {};
    if (!values.company_name.trim()) next.company_name = "Company is required.";
    if (values.company_name.length > 120) next.company_name = "Keep it under 120 characters.";
    if (!values.role_title.trim()) next.role_title = "Role is required.";
    if (values.role_title.length > 120) next.role_title = "Keep it under 120 characters.";
    if (!values.applied_on) next.applied_on = "Pick the date you applied.";
    if (values.notes.length > 500) next.notes = "Notes can be at most 500 characters.";
    return next;
  };

  const submit = async (e) => {
    e.preventDefault();
    setServerError("");
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length) return;

    const payload = {
      company_name: values.company_name.trim(),
      role_title: values.role_title.trim(),
      source: values.source,
      applied_on: values.applied_on,
      notes: values.notes.trim() || null,
    };

    setBusy(true);
    try {
      let saved;
      if (editing) {
        saved = await api.updateApplication(application.id, { ...payload, status: values.status });
        notify("Application updated");
      } else {
        saved = await api.createApplication(payload);
        notify("Application added");
      }
      onSaved(saved);
      onClose();
    } catch (err) {
      setServerError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? "Edit application" : "New application"}
      size="lg"
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={busy} className="w-full sm:w-auto">
            Cancel
          </Button>
          <Button type="submit" form="application-form" disabled={busy} className="w-full sm:w-auto">
            {busy ? "Saving…" : editing ? "Save changes" : "Add application"}
          </Button>
        </div>
      }
    >
      {serverError && (
        <div role="alert" className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
          {serverError}
        </div>
      )}

      <form id="application-form" onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <Field label="Company" htmlFor="company_name" error={errors.company_name}>
          <Input
            id="company_name"
            placeholder="e.g. Razorpay"
            value={values.company_name}
            onChange={set("company_name")}
            error={errors.company_name}
          />
        </Field>

        <Field label="Role" htmlFor="role_title" error={errors.role_title}>
          <Input
            id="role_title"
            placeholder="e.g. Backend Developer"
            value={values.role_title}
            onChange={set("role_title")}
            error={errors.role_title}
          />
        </Field>

        <Field label="Source" htmlFor="source">
          <Select id="source" value={values.source} onChange={set("source")}>
            {SOURCES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </Select>
        </Field>

        <Field label="Applied on" htmlFor="applied_on" error={errors.applied_on}>
          <Input
            id="applied_on"
            type="date"
            value={values.applied_on}
            onChange={set("applied_on")}
            error={errors.applied_on}
          />
        </Field>

        {editing && (
          <Field label="Status" htmlFor="status" hint="Changing the status adds an entry to the history.">
            <Select id="status" value={values.status} onChange={set("status")}>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {STATUS_META[s].label}
                </option>
              ))}
            </Select>
          </Field>
        )}

        <div className="sm:col-span-2">
          <Field label="Notes" htmlFor="notes" error={errors.notes} hint={`${values.notes.length}/500`}>
            <Textarea
              id="notes"
              rows={4}
              placeholder="Interview rounds, contacts, salary details, follow-up reminders…"
              value={values.notes}
              onChange={set("notes")}
              error={errors.notes}
            />
          </Field>
        </div>
      </form>
    </Modal>
  );
}
