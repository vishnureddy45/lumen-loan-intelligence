import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Application, ClassifiedDocument } from "../types";

export interface PendingBatch {
  documents: ClassifiedDocument[];
  label: string;
  accent: string;
}

interface StoreValue {
  applications: Application[];
  addApplication: (app: Application) => void;
  getApplication: (id: string) => Application | undefined;
  updateStatus: (id: string, status: Application["status"], note?: string) => void;
  reviewNotes: Record<string, string[]>;
  clearAll: () => void;
  pendingBatch: PendingBatch | null;
  setPendingBatch: (batch: PendingBatch | null) => void;
}

const AppStoreContext = createContext<StoreValue | null>(null);
const STORAGE_KEY = "lumen.applications.v1";

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [applications, setApplications] = useState<Application[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as Application[]) : [];
    } catch {
      return [];
    }
  });
  const [reviewNotes, setReviewNotes] = useState<Record<string, string[]>>({});
  const [pendingBatch, setPendingBatch] = useState<PendingBatch | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(applications));
    } catch {
      /* ignore quota errors in demo */
    }
  }, [applications]);

  const addApplication = useCallback((app: Application) => {
    setApplications((prev) => [app, ...prev.filter((a) => a.id !== app.id)]);
  }, []);

  const getApplication = useCallback(
    (id: string) => applications.find((a) => a.id === id),
    [applications]
  );

  const updateStatus = useCallback(
    (id: string, status: Application["status"], note?: string) => {
      setApplications((prev) =>
        prev.map((a) => (a.id === id ? { ...a, status } : a))
      );
      if (note) {
        setReviewNotes((prev) => ({
          ...prev,
          [id]: [...(prev[id] ?? []), note],
        }));
      }
    },
    []
  );

  const clearAll = useCallback(() => setApplications([]), []);

  const value = useMemo(
    () => ({
      applications,
      addApplication,
      getApplication,
      updateStatus,
      reviewNotes,
      clearAll,
      pendingBatch,
      setPendingBatch,
    }),
    [applications, addApplication, getApplication, updateStatus, reviewNotes, clearAll, pendingBatch]
  );

  return <AppStoreContext.Provider value={value}>{children}</AppStoreContext.Provider>;
}

export function useStore(): StoreValue {
  const ctx = useContext(AppStoreContext);
  if (!ctx) throw new Error("useStore must be used within AppStoreProvider");
  return ctx;
}
