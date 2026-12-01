import { useState } from "react";
import { Link } from "react-router-dom";
import { ApplicationForm } from "../components/ApplicationForm";
import { Header } from "../components/Header";
import { useApplications } from "../lib/ApplicationContext";
import { toCsv } from "../lib/csv";
import {
  changeStatus,
  permanentDeleteApplication,
  restoreApplication,
  softDeleteApplication,
  STATUSES,
  type Application,
  type ApplicationStatus,
  type ApplicationType,
} from "../lib/applications";

const statusColors: Record<ApplicationStatus, string> = {
  Applied: "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
  Screening: "bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-300",
  Assessment: "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300",
  Interview: "bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-300",
  Offer: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300",
  Accepted: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300",
  Rejected: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300",
  "No response": "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400",
  Withdrawn: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300",
};

const controlClass =
  "rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-2 py-1.5 text-sm text-zinc-900 dark:text-zinc-100";

function TypeBadge({ type }: { type: ApplicationType }) {
  return (
    <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
      {type === "job" ? "Job" : "Internship"}
    </span>
  );
}

function contactDetail(app: Application) {
  return app.contactEmail || app.contactPhone || app.location || app.source || "";
}

function StatusSelect({
  app,
  onChange,
}: {
  app: Application;
  onChange: (app: Application, status: ApplicationStatus) => void;
}) {
  return (
    <select
      aria-label={`Status for ${app.company}`}
      className={`${controlClass} max-w-full`}
      value={app.status}
      onChange={(e) => onChange(app, e.target.value as ApplicationStatus)}
    >
      {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
    </select>
  );
}

export function Applications() {
  const { applications, trashed, loading, error } = useApplications();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"All" | ApplicationStatus>("All");
  const [typeFilter, setTypeFilter] = useState<"All" | ApplicationType>("All");
  const [showTrash, setShowTrash] = useState(false);
  const [form, setForm] = useState<{ existing?: Application } | null>(null);
  const [actionError, setActionError] = useState("");

  async function run(action: () => Promise<void>) {
    setActionError("");
    try {
      await action();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Action failed");
    }
  }

  const q = search.trim().toLowerCase();
  const filtered = applications.filter((app) => {
    const matchesSearch = !q || [app.company, app.role, app.contactName].some((value) =>
      (value ?? "").toLowerCase().includes(q)
    );
    return (
      matchesSearch &&
      (statusFilter === "All" || app.status === statusFilter) &&
      (typeFilter === "All" || app.type === typeFilter)
    );
  });

  function exportCsv() {
    const header = ["type", "company", "role", "contactName", "contactEmail", "contactPhone", "location", "workMode", "salary", "source", "status", "dateApplied", "history", "notes", "link"];
    const rows = filtered.map((app) => [
      app.type, app.company, app.role, app.contactName, app.contactEmail, app.contactPhone,
      app.location, app.workMode, app.salary, app.source, app.status, app.dateApplied,
      app.history.map((entry) => `${entry.status} (${entry.date})`).join(" | "),
      app.notes, app.link,
    ]);
    const url = URL.createObjectURL(new Blob(["\uFEFF" + toCsv([header, ...rows])], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "applications.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      <Header />
      <main className="mx-auto max-w-6xl px-4 py-6">
        <div className="mb-5 flex flex-wrap items-center gap-3">
          <h1 className="mr-auto text-xl font-semibold text-zinc-900 dark:text-zinc-100">
            Applications
          </h1>
          <Link to="/flow" className="text-sm font-medium text-zinc-600 underline-offset-2 hover:underline dark:text-zinc-400">
            View flow →
          </Link>
          <button type="button" onClick={exportCsv} className="text-sm font-medium text-zinc-600 underline-offset-2 hover:underline dark:text-zinc-400">
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => setForm({})}
            className="rounded-lg bg-zinc-900 px-3 py-2 text-sm font-medium text-white hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
          >
            Add application
          </button>
        </div>

        <div className="mb-4 flex flex-wrap gap-2">
          <input
            type="search"
            aria-label="Search applications"
            placeholder="Search company, role, contact…"
            className={`${controlClass} min-w-56 flex-1`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select aria-label="Filter by status" className={controlClass} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as "All" | ApplicationStatus)}>
            <option value="All">All statuses</option>
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select aria-label="Filter by type" className={controlClass} value={typeFilter} onChange={(e) => setTypeFilter(e.target.value as "All" | ApplicationType)}>
            <option value="All">All types</option>
            <option value="internship">Internships</option>
            <option value="job">Jobs</option>
          </select>
          <label className="flex items-center gap-2 text-sm text-zinc-600 dark:text-zinc-400">
            <input type="checkbox" checked={showTrash} onChange={(e) => setShowTrash(e.target.checked)} />
            Show trash
          </label>
        </div>

        {(error || actionError) && (
          <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-900/20 dark:text-red-400">
            {error || actionError}
          </p>
        )}

        {loading ? (
          <p className="text-sm text-zinc-500 dark:text-zinc-400">Loading…</p>
        ) : filtered.length === 0 ? (
          <p className="rounded-xl border border-dashed border-zinc-300 p-8 text-center text-sm text-zinc-500 dark:border-zinc-700 dark:text-zinc-400">
            No applications match these filters.
          </p>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900 md:block">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-zinc-200 text-xs uppercase text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
                  <tr>
                    <th className="px-3 py-2 font-medium">Company / Role</th>
                    <th className="px-3 py-2 font-medium">Contact</th>
                    <th className="px-3 py-2 font-medium">Applied</th>
                    <th className="px-3 py-2 font-medium">Status</th>
                    <th className="px-3 py-2 font-medium">Type</th>
                    <th className="px-3 py-2" />
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((app) => (
                    <tr key={app.id} className="border-b border-zinc-100 last:border-0 dark:border-zinc-800">
                      <td className="px-3 py-2">
                        <div className="font-medium text-zinc-900 dark:text-zinc-100">{app.company}</div>
                        <div className="text-xs text-zinc-500 dark:text-zinc-400">{app.role}</div>
                      </td>
                      <td className="max-w-52 px-3 py-2">
                        <div className="truncate text-zinc-800 dark:text-zinc-200">{app.contactName || "—"}</div>
                        {contactDetail(app) && (
                          <div className="truncate text-xs text-zinc-500 dark:text-zinc-400">{contactDetail(app)}</div>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 text-zinc-600 dark:text-zinc-400">{app.dateApplied}</td>
                      <td className="px-3 py-2">
                        <StatusSelect app={app} onChange={(a, status) => void run(() => changeStatus(a, status))} />
                      </td>
                      <td className="px-3 py-2"><TypeBadge type={app.type} /></td>
                      <td className="whitespace-nowrap px-3 py-2 text-right">
                        <button type="button" onClick={() => setForm({ existing: app })} className="mr-2 text-sm text-zinc-600 hover:underline dark:text-zinc-400">Edit</button>
                        <button type="button" onClick={() => void run(() => softDeleteApplication(app.id))} className="text-sm text-red-600 hover:underline dark:text-red-400">Trash</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="space-y-2 md:hidden">
              {filtered.map((app) => (
                <div key={app.id} className="rounded-xl border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="truncate font-medium text-zinc-900 dark:text-zinc-100">{app.company}</div>
                      <div className="truncate text-xs text-zinc-500 dark:text-zinc-400">{app.role}</div>
                    </div>
                    <TypeBadge type={app.type} />
                  </div>
                  <div className="mt-2 truncate text-xs text-zinc-500 dark:text-zinc-400">
                    {app.contactName || "No contact"}
                    {contactDetail(app) ? ` · ${contactDetail(app)}` : ""} · {app.dateApplied}
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <StatusSelect app={app} onChange={(a, status) => void run(() => changeStatus(a, status))} />
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusColors[app.status]}`}>{app.status}</span>
                    <button type="button" onClick={() => setForm({ existing: app })} className="ml-auto text-sm text-zinc-600 hover:underline dark:text-zinc-400">Edit</button>
                    <button type="button" onClick={() => void run(() => softDeleteApplication(app.id))} className="text-sm text-red-600 hover:underline dark:text-red-400">Trash</button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {showTrash && (
          <section className="mt-8 overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
            <h2 className="border-b border-zinc-200 px-4 py-3 text-sm font-semibold text-zinc-700 dark:border-zinc-800 dark:text-zinc-300">Trash</h2>
            {trashed.length === 0 ? (
              <p className="p-4 text-sm text-zinc-500 dark:text-zinc-400">Nothing in trash.</p>
            ) : (
              trashed.map((app) => (
                <div key={app.id} className="flex flex-wrap items-center gap-2 border-b border-zinc-100 px-4 py-2 text-sm last:border-0 dark:border-zinc-800">
                  <span className="mr-auto min-w-0 truncate text-zinc-800 dark:text-zinc-200">{app.company} — {app.role}</span>
                  <button type="button" onClick={() => void run(() => restoreApplication(app.id))} className="text-zinc-600 hover:underline dark:text-zinc-400">Restore</button>
                  <button
                    type="button"
                    onClick={() => void run(async () => {
                      if (window.confirm(`Permanently delete ${app.company} — ${app.role}? This cannot be undone.`)) {
                        await permanentDeleteApplication(app.id);
                      }
                    })}
                    className="text-red-600 hover:underline dark:text-red-400"
                  >
                    Delete forever
                  </button>
                </div>
              ))
            )}
          </section>
        )}
      </main>

      {form && <ApplicationForm existing={form.existing} onClose={() => setForm(null)} />}
    </div>
  );
}
