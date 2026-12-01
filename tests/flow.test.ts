import assert from "node:assert/strict";
import { test } from "node:test";
import { buildFlowLinks } from "../src/lib/flow.ts";
import type { Application } from "../src/lib/applications.ts";

function app(overrides: Partial<Application> = {}): Application {
  return {
    id: "x",
    type: "internship",
    company: "Acme",
    role: "Developer",
    contactName: "",
    contactEmail: "",
    contactPhone: "",
    location: "",
    workMode: "",
    salary: "",
    source: "",
    status: "Applied",
    history: [],
    dateApplied: "2026-01-01",
    notes: "",
    link: "",
    deleted_at: null,
    ...overrides,
  };
}

const history = (...statuses: Application["status"][]) =>
  statuses.map((status) => ({ status, date: "2026-01-01" }));

test("sums each consecutive status pair across applications", () => {
  const apps = [app({ history: history("Applied", "Screening", "Rejected") }), app({ history: history("Applied", "Screening", "Rejected") })];
  assert.deepEqual(buildFlowLinks(apps), [
    { from: "Applied", to: "Screening", value: 2 },
    { from: "Screening", to: "Rejected", value: 2 },
  ]);
});

test("keeps skipped-status transitions and ignores single-entry history", () => {
  const apps = [app({ history: history("Applied") }), app({ history: history("Applied", "Offer") })];
  assert.deepEqual(buildFlowLinks(apps), [{ from: "Applied", to: "Offer", value: 1 }]);
});

test("drops backwards status changes so the graph stays acyclic", () => {
  const apps = [
    app({ history: history("Applied", "Screening", "Interview") }),
    app({ history: history("Interview", "Screening") }),
  ];
  assert.deepEqual(buildFlowLinks(apps), [
    { from: "Applied", to: "Screening", value: 1 },
    { from: "Screening", to: "Interview", value: 1 },
  ]);
});

test("excludes trashed applications and respects type and date filters", () => {
  const apps = [
    app({ history: history("Applied", "Interview"), deleted_at: "2026-02-01T00:00:00.000Z" }),
    app({ history: history("Applied", "Interview"), type: "job", dateApplied: "2026-03-01" }),
    app({ history: history("Applied", "Interview"), dateApplied: "2025-12-01" }),
    app({ history: history("Applied", "Interview"), dateApplied: "2026-02-01" }),
  ];
  assert.deepEqual(buildFlowLinks(apps), [{ from: "Applied", to: "Interview", value: 3 }]);
  assert.deepEqual(buildFlowLinks(apps, { type: "job" }), [{ from: "Applied", to: "Interview", value: 1 }]);
  assert.deepEqual(buildFlowLinks(apps, { from: "2026-01-01", to: "2026-02-28" }), [
    { from: "Applied", to: "Interview", value: 1 },
  ]);
});
