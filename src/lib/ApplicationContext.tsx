import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { subscribeApplications, type Application } from "./applications";
import { useAuth } from "./auth";

interface ApplicationsContextType {
  applications: Application[];
  trashed: Application[];
  loading: boolean;
  error: string | null;
}

const ApplicationsContext = createContext<ApplicationsContextType | null>(null);

export function useApplications() {
  const ctx = useContext(ApplicationsContext);
  if (!ctx) throw new Error("useApplications must be used within ApplicationsProvider");
  return ctx;
}

export function ApplicationsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [all, setAll] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      setAll([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    return subscribeApplications(
      (apps) => {
        setAll(apps);
        setError(null);
        setLoading(false);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );
  }, [user]);

  const value = useMemo<ApplicationsContextType>(() => {
    const sorted = [...all].sort((a, b) => b.dateApplied.localeCompare(a.dateApplied));
    return {
      applications: sorted.filter((a) => !a.deleted_at),
      trashed: sorted.filter((a) => a.deleted_at),
      loading,
      error,
    };
  }, [all, loading, error]);

  return <ApplicationsContext.Provider value={value}>{children}</ApplicationsContext.Provider>;
}
