import { format } from "date-fns";
import type { Application, ApplicationFormValues } from "./applications.ts";
import type { ApplicationStatus } from "./statuses.ts";

const KEY = "application-tracker:applications";
const CHANGE_EVENT = "application-tracker:changed";

function read(): Application[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]") as Application[];
  } catch {
    return [];
  }
}

function write(apps: Application[]) {
  localStorage.setItem(KEY, JSON.stringify(apps));
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function replace(id: string, patch: Partial<Application>) {
  write(read().map((app) => (app.id === id ? { ...app, ...patch } : app)));
}

export function subscribeApplications(onData: (apps: Application[]) => void) {
  const emit = () => onData(read());
  const onChange = () => emit();
  emit();
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function saveApplication(values: ApplicationFormValues, existing?: Application) {
  const { status, statusDate, ...fields } = values;
  if (existing) {
    replace(existing.id, {
      ...fields,
      status,
      ...(status !== existing.status
        ? { history: [...existing.history, { status, date: statusDate }] }
        : {}),
    });
  } else {
    write([
      ...read(),
      {
        ...fields,
        id: crypto.randomUUID(),
        status,
        history: [{ status, date: statusDate }],
        deleted_at: null,
      },
    ]);
  }
}

export function changeStatus(app: Application, status: ApplicationStatus) {
  if (status === app.status) return;
  replace(app.id, {
    status,
    history: [...app.history, { status, date: format(new Date(), "yyyy-MM-dd") }],
  });
}

export function softDeleteApplication(id: string) {
  replace(id, { deleted_at: new Date().toISOString() });
}

export function restoreApplication(id: string) {
  replace(id, { deleted_at: null });
}

export function permanentDeleteApplication(id: string) {
  write(read().filter((app) => app.id !== id));
}
