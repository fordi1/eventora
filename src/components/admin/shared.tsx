"use client";

import { Search } from "lucide-react";
import { useEffect, useState } from "react";
import { errorMessage, useApp } from "../providers";

/** Runs an admin action, shows the result and reloads the list. */
export function useAction(reload: () => void) {
  const { notify } = useApp();
  return async (action: () => Promise<unknown>, success: string) => {
    try {
      await action();
      notify(success);
      reload();
      return true;
    } catch (e) {
      notify(errorMessage(e), "error");
      return false;
    }
  };
}

/** Destructive actions need a second click. */
export function ConfirmButton({ label, onConfirm, className = "btn-danger" }: { label: string; onConfirm: () => void; className?: string }) {
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    if (!armed) return;
    const timer = setTimeout(() => setArmed(false), 3000);
    return () => clearTimeout(timer);
  }, [armed]);

  return (
    <button
      onClick={() => {
        if (armed) onConfirm();
        setArmed(!armed);
      }}
      className={`btn btn-sm ${armed ? "bg-red-600 text-white" : className}`}
    >
      {armed ? "مطمئنید؟ دوباره بزنید" : label}
    </button>
  );
}

export function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <label className="flex min-h-11 min-w-0 flex-1 basis-40 items-center gap-2 rounded-full border border-line bg-white px-4">
      <Search size={18} className="shrink-0 text-mute" />
      <span className="sr-only">{placeholder}</span>
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="w-full min-w-0 bg-transparent outline-none" />
    </label>
  );
}

export const matches = (query: string, ...values: string[]) => {
  const q = query.trim().toLowerCase();
  return !q || values.some((v) => v.toLowerCase().includes(q));
};
