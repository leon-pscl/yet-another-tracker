import { format } from "date-fns";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
  updateDoc,
  type Timestamp,
} from "firebase/firestore";
import { db } from "./firebase";
import { localOnly } from "./mode";
import * as local from "./localStore";
import type { ApplicationStatus } from "./statuses";

export { ACTIVE_STATUSES, STATUSES, TERMINAL_STATUSES } from "./statuses";
export type { ApplicationStatus } from "./statuses";

export const TYPES = ["internship", "job"] as const;

export type ApplicationType = (typeof TYPES)[number];
export type WorkMode = "onsite" | "hybrid" | "remote";

export interface StatusEntry {
  status: ApplicationStatus;
  date: string;
}

export interface Application {
  id: string;
  type: ApplicationType;
  company: string;
  role: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  location: string;
  workMode: WorkMode | "";
  salary: string;
  source: string;
  status: ApplicationStatus;
  history: StatusEntry[];
  dateApplied: string;
  notes: string;
  link: string;
  created_at?: Timestamp | null;
  deleted_at: string | null;
}

export type ApplicationFormValues = Omit<
  Application,
  "id" | "created_at" | "deleted_at" | "history"
> & { statusDate: string };

export function today() {
  return format(new Date(), "yyyy-MM-dd");
}

export function subscribeApplications(
  onData: (apps: Application[]) => void,
  onError: (error: Error) => void
) {
  if (localOnly) return local.subscribeApplications(onData);
  return onSnapshot(
    collection(db, "applications"),
    (snapshot) => {
      onData(snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Application)));
    },
    onError
  );
}

export async function saveApplication(
  values: ApplicationFormValues,
  existing?: Application
) {
  if (localOnly) return local.saveApplication(values, existing);
  const { status, statusDate, ...fields } = values;
  if (existing) {
    await updateDoc(doc(db, "applications", existing.id), {
      ...fields,
      status,
      ...(status !== existing.status
        ? { history: [...existing.history, { status, date: statusDate }] }
        : {}),
    });
  } else {
    await addDoc(collection(db, "applications"), {
      ...fields,
      status,
      history: [{ status, date: statusDate }],
      created_at: serverTimestamp(),
      deleted_at: null,
    });
  }
}

export async function changeStatus(app: Application, status: ApplicationStatus) {
  if (localOnly) return local.changeStatus(app, status);
  if (status === app.status) return;
  await updateDoc(doc(db, "applications", app.id), {
    status,
    history: [...app.history, { status, date: today() }],
  });
}

export async function softDeleteApplication(id: string) {
  if (localOnly) return local.softDeleteApplication(id);
  await updateDoc(doc(db, "applications", id), { deleted_at: new Date().toISOString() });
}

export async function restoreApplication(id: string) {
  if (localOnly) return local.restoreApplication(id);
  await updateDoc(doc(db, "applications", id), { deleted_at: null });
}

export async function permanentDeleteApplication(id: string) {
  if (localOnly) return local.permanentDeleteApplication(id);
  await deleteDoc(doc(db, "applications", id));
}
