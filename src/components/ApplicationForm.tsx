import { useState, type FormEvent, type ReactNode } from "react";
import {
  saveApplication,
  STATUSES,
  today,
  TYPES,
  type Application,
  type ApplicationFormValues,
  type ApplicationType,
  type WorkMode,
} from "../lib/applications";

const inputClass =
  "w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-zinc-400";

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
        {label}
      </span>
      {children}
    </label>
  );
}

function blankForm(type: ApplicationType): ApplicationFormValues {
  return {
    type,
    company: "",
    role: "",
    contactName: "",
    contactEmail: "",
    contactPhone: "",
    location: "",
    workMode: "",
    salary: "",
    source: "",
    status: "Applied",
    dateApplied: today(),
    notes: "",
    link: "",
    statusDate: today(),
  };
}

function fromApplication(app: Application): ApplicationFormValues {
  return {
    type: app.type,
    company: app.company ?? "",
    role: app.role ?? "",
    contactName: app.contactName ?? "",
    contactEmail: app.contactEmail ?? "",
    contactPhone: app.contactPhone ?? "",
    location: app.location ?? "",
    workMode: app.workMode ?? "",
    salary: app.salary ?? "",
    source: app.source ?? "",
    status: app.status,
    dateApplied: app.dateApplied ?? "",
    notes: app.notes ?? "",
    link: app.link ?? "",
    statusDate: today(),
  };
}

export function ApplicationForm({
  existing,
  onClose,
}: {
  existing?: Application;
  onClose: () => void;
}) {
  const [values, setValues] = useState<ApplicationFormValues>(() => {
    if (existing) return fromApplication(existing);
    const saved = localStorage.getItem("lastType");
    return blankForm(TYPES.includes(saved as ApplicationType) ? (saved as ApplicationType) : "internship");
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function set<K extends keyof ApplicationFormValues>(key: K, value: ApplicationFormValues[K]) {
    setValues((v) => ({ ...v, [key]: value } as ApplicationFormValues));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      await saveApplication(values, existing);
      localStorage.setItem("lastType", values.type);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save application");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={existing ? "Edit application" : "Add application"}
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="mb-4 text-lg font-semibold text-zinc-900 dark:text-zinc-100">
          {existing ? "Edit application" : "Add application"}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Field label="Type">
              <select className={inputClass} value={values.type} onChange={(e) => set("type", e.target.value as ApplicationType)}>
                <option value="internship">Internship</option>
                <option value="job">Job</option>
              </select>
            </Field>
            <Field label="Status">
              <select className={inputClass} value={values.status} onChange={(e) => set("status", e.target.value as Application["status"])}>
                {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </Field>
            <Field label="Date applied">
              <input type="date" required className={inputClass} value={values.dateApplied} onChange={(e) => set("dateApplied", e.target.value)} />
            </Field>
            <Field label="Date of status change">
              <input type="date" required className={inputClass} value={values.statusDate} onChange={(e) => set("statusDate", e.target.value)} />
            </Field>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Company *">
              <input required className={inputClass} value={values.company} onChange={(e) => set("company", e.target.value)} />
            </Field>
            <Field label="Role *">
              <input required className={inputClass} value={values.role} onChange={(e) => set("role", e.target.value)} />
            </Field>
          </div>

          <div className="grid gap-3 sm:grid-cols-4">
            <Field label="Location">
              <input className={inputClass} value={values.location} onChange={(e) => set("location", e.target.value)} />
            </Field>
            <Field label="Work mode">
              <select className={inputClass} value={values.workMode} onChange={(e) => set("workMode", e.target.value as WorkMode | "")}>
                <option value="">Not specified</option>
                <option value="onsite">Onsite</option>
                <option value="hybrid">Hybrid</option>
                <option value="remote">Remote</option>
              </select>
            </Field>
            <Field label="Salary">
              <input className={inputClass} value={values.salary} onChange={(e) => set("salary", e.target.value)} />
            </Field>
            <Field label="Source">
              <input className={inputClass} placeholder="LinkedIn, referral…" value={values.source} onChange={(e) => set("source", e.target.value)} />
            </Field>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Contact name">
              <input className={inputClass} value={values.contactName} onChange={(e) => set("contactName", e.target.value)} />
            </Field>
            <Field label="Contact email">
              <input type="email" className={inputClass} value={values.contactEmail} onChange={(e) => set("contactEmail", e.target.value)} />
            </Field>
            <Field label="Contact phone">
              <input className={inputClass} value={values.contactPhone} onChange={(e) => set("contactPhone", e.target.value)} />
            </Field>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Link">
              <input type="url" className={inputClass} placeholder="https://…" value={values.link} onChange={(e) => set("link", e.target.value)} />
            </Field>
            <Field label="Notes">
              <textarea rows={2} className={inputClass} value={values.notes} onChange={(e) => set("notes", e.target.value)} />
            </Field>
          </div>

          {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-900/20 dark:text-red-400">{error}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300">
              {saving ? "Saving…" : "Save"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
