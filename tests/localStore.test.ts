import assert from "node:assert/strict";
import { test } from "node:test";
import {
  changeStatus,
  permanentDeleteApplication,
  restoreApplication,
  saveApplication,
  softDeleteApplication,
  subscribeApplications,
} from "../src/lib/localStore.ts";
import type { Application, ApplicationFormValues } from "../src/lib/applications.ts";

const storage = new Map<string, string>();
const listeners = new Set<() => void>();
(globalThis as any).localStorage = {
  getItem: (key: string) => storage.get(key) ?? null,
  setItem: (key: string, value: string) => storage.set(key, value),
  removeItem: (key: string) => storage.delete(key),
};
(globalThis as any).window = {
  addEventListener: (_: string, fn: () => void) => listeners.add(fn),
  removeEventListener: (_: string, fn: () => void) => listeners.delete(fn),
  dispatchEvent: () => listeners.forEach((fn) => fn()),
};

function values(company: string): ApplicationFormValues {
  return {
    type: "internship",
    company,
    role: "Developer",
    contactName: "",
    contactEmail: "",
    contactPhone: "",
    location: "",
    workMode: "",
    salary: "",
    source: "",
    status: "Applied",
    dateApplied: "2026-01-01",
    notes: "",
    link: "",
    statusDate: "2026-01-01",
  };
}

test("adds, updates history, and deletes locally with live notifications", () => {
  storage.clear();
  let apps: Application[] = [];
  const unsubscribe = subscribeApplications((next) => { apps = next; });

  saveApplication(values("Acme"));
  assert.equal(apps.length, 1);
  assert.deepEqual(apps[0].history, [{ status: "Applied", date: "2026-01-01" }]);

  changeStatus(apps[0], "Screening");
  assert.deepEqual(apps[0].history.map((entry) => entry.status), ["Applied", "Screening"]);

  softDeleteApplication(apps[0].id);
  assert.ok(apps[0].deleted_at);
  restoreApplication(apps[0].id);
  assert.equal(apps[0].deleted_at, null);
  permanentDeleteApplication(apps[0].id);
  assert.equal(apps.length, 0);

  unsubscribe();
});
