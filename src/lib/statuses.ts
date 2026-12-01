export const ACTIVE_STATUSES = [
  "Applied",
  "Screening",
  "Assessment",
  "Interview",
  "Offer",
  "Accepted",
] as const;
export const TERMINAL_STATUSES = ["Rejected", "No response", "Withdrawn"] as const;
export const STATUSES = [...ACTIVE_STATUSES, ...TERMINAL_STATUSES] as const;

export type ApplicationStatus = (typeof STATUSES)[number];

const columns: Record<ApplicationStatus, number> = {
  Applied: 0,
  Screening: 1,
  Assessment: 2,
  Interview: 3,
  Offer: 4,
  Accepted: 5,
  Rejected: 6,
  "No response": 6,
  Withdrawn: 6,
};

export function statusColumn(status: ApplicationStatus) {
  return columns[status];
}
