import type { Application, ApplicationType } from "./applications";
import { STATUSES, statusColumn, type ApplicationStatus } from "./statuses.ts";

export interface FlowLink {
  from: ApplicationStatus;
  to: ApplicationStatus;
  value: number;
}

export interface FlowFilters {
  type?: ApplicationType | "All";
  from?: string;
  to?: string;
}

export function buildFlowLinks(apps: Application[], filters: FlowFilters = {}): FlowLink[] {
  const { type = "All", from = "", to = "" } = filters;
  const counts = new Map<string, FlowLink>();

  for (const app of apps) {
    if (app.deleted_at) continue;
    if (type !== "All" && app.type !== type) continue;
    if (from && app.dateApplied < from) continue;
    if (to && app.dateApplied > to) continue;

    const history = Array.isArray(app.history) ? app.history : [];
    for (let i = 1; i < history.length; i++) {
      const fromStatus = history[i - 1]?.status;
      const toStatus = history[i]?.status;
      if (!fromStatus || !toStatus || fromStatus === toStatus) continue;
      // shortcut: backwards status changes are dropped — a fixed left-to-right Sankey cannot render cycles
      if (statusColumn(fromStatus) >= statusColumn(toStatus)) continue;

      const key = `${fromStatus}\u0000${toStatus}`;
      const existing = counts.get(key);
      if (existing) existing.value += 1;
      else counts.set(key, { from: fromStatus, to: toStatus, value: 1 });
    }
  }

  return [...counts.values()].sort(
    (a, b) =>
      statusColumn(a.from) - statusColumn(b.from) ||
      STATUSES.indexOf(a.from) - STATUSES.indexOf(b.from) ||
      STATUSES.indexOf(a.to) - STATUSES.indexOf(b.to)
  );
}

export function flowNodeStates(links: FlowLink[]): ApplicationStatus[] {
  const used = new Set<ApplicationStatus>();
  for (const link of links) {
    used.add(link.from);
    used.add(link.to);
  }
  return STATUSES.filter((status) => used.has(status));
}
