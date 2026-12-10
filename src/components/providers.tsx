"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { getApi } from "@/lib/data";
import type { User } from "@/lib/types";

interface AppState {
  /** undefined while the session is still loading */
  user: User | null | undefined;
  refreshUser: () => Promise<void>;
  notify: (message: string, tone?: "ok" | "error") => void;
}

const AppContext = createContext<AppState | null>(null);

export function Providers({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [toast, setToast] = useState<{ message: string; tone: "ok" | "error" } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const refreshUser = useCallback(async () => {
    try {
      setUser(await getApi().currentUser());
    } catch {
      setUser(null);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const notify = useCallback((message: string, tone: "ok" | "error" = "ok") => {
    clearTimeout(timer.current);
    setToast({ message, tone });
    timer.current = setTimeout(() => setToast(null), 4000);
  }, []);

  return (
    <AppContext.Provider value={{ user, refreshUser, notify }}>
      {children}
      <div aria-live="polite" className="no-print pointer-events-none fixed inset-x-0 bottom-4 z-[60] flex justify-center px-4">
        {toast && (
          <p
            className={`rise rounded-2xl px-5 py-3 text-sm font-bold text-white shadow-2xl ${
              toast.tone === "ok" ? "bg-ink" : "bg-red-600"
            }`}
          >
            {toast.message}
          </p>
        )}
      </div>
    </AppContext.Provider>
  );
}

export function useApp() {
  const state = useContext(AppContext);
  if (!state) throw new Error("useApp must be used inside <Providers>");
  return state;
}

export const errorMessage = (e: unknown) => (e instanceof Error ? e.message : "خطایی رخ داد.");

/** Loads data on the client. `reload()` fetches again after a change. */
export function useData<T>(load: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;
    load()
      .then((value) => {
        if (cancelled) return;
        setData(() => value);
        setError("");
      })
      .catch((e) => !cancelled && setError(errorMessage(e)));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, version]);

  return { data, error, loading: data === undefined && !error, reload: () => setVersion((v) => v + 1) };
}
