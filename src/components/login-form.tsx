"use client";

import { useState } from "react";
import { getApi, isDemoMode } from "@/lib/data";
import { DEMO_ADMIN, DEMO_USER } from "@/lib/data/seed";
import type { User } from "@/lib/types";
import { errorMessage, useApp } from "./providers";

export function LoginForm({ admin = false, onSuccess }: { admin?: boolean; onSuccess: (user: User) => void }) {
  const { refreshUser } = useApp();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const demo = admin ? DEMO_ADMIN : DEMO_USER;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const user = await getApi().login(email, password);
      if (admin && user.role !== "admin") {
        await getApi().logout();
        await refreshUser();
        throw new Error("این حساب دسترسی مدیریت ندارد.");
      }
      await refreshUser();
      onSuccess(user);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-6 space-y-4">
      <label className="field">
        ایمیل
        <input type="email" required autoComplete="email" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} className="input" />
      </label>
      <label className="field">
        رمز عبور
        <input type="password" required autoComplete="current-password" dir="ltr" value={password} onChange={(e) => setPassword(e.target.value)} className="input" />
      </label>
      {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-2 text-sm font-bold text-red-700">{error}</p>}
      <button disabled={busy} className="btn btn-primary min-h-12 w-full text-base">{busy ? "در حال ورود…" : "ورود"}</button>
      {isDemoMode && (
        <div className="rounded-2xl border border-dashed border-brand/50 bg-brand/5 p-4 text-sm">
          <b>{admin ? "حساب آزمایشی مدیر" : "حساب آزمایشی کاربر"}</b>
          <p className="mt-1 text-mute" dir="ltr">{demo.email} · {demo.password}</p>
          <button
            type="button"
            className="btn btn-sm btn-ghost mt-2"
            onClick={() => {
              setEmail(demo.email);
              setPassword(demo.password);
            }}
          >
            پر کردن خودکار
          </button>
        </div>
      )}
    </form>
  );
}
