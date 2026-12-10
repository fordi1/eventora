"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { AuthShell, safeNext } from "@/components/auth-shell";
import { errorMessage, useApp } from "@/components/providers";
import { Loading } from "@/components/ui";
import { getApi, isDemoMode } from "@/lib/data";
import { PHOTOS } from "@/lib/data/seed";
import { validateRegistration, type RegistrationErrors } from "@/lib/logic";
import type { RegisterInput } from "@/lib/types";

const FIELDS: { key: keyof RegisterInput; label: string; type: string; autoComplete: string; ltr?: boolean; placeholder?: string }[] = [
  { key: "fullName", label: "نام و نام خانوادگی", type: "text", autoComplete: "name", placeholder: "مثلاً سارا محمدی" },
  { key: "email", label: "ایمیل", type: "email", autoComplete: "email", ltr: true, placeholder: "you@example.com" },
  { key: "phone", label: "شماره موبایل", type: "tel", autoComplete: "tel", ltr: true, placeholder: "09123456789" },
  { key: "city", label: "شهر (اختیاری)", type: "text", autoComplete: "address-level2", placeholder: "تهران" },
  { key: "password", label: "رمز عبور (حداقل ۸ نویسه)", type: "password", autoComplete: "new-password", ltr: true },
];

function Register() {
  const router = useRouter();
  const next = useSearchParams().get("next");
  const { refreshUser, notify } = useApp();
  const [form, setForm] = useState<RegisterInput>({ fullName: "", email: "", phone: "", city: "", password: "" });
  const [errors, setErrors] = useState<RegistrationErrors>({});
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const found = validateRegistration(form);
    setErrors(found);
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      await getApi().register(form);
      await refreshUser();
      notify("حساب شما ساخته شد. خوش آمدید!");
      router.push(safeNext(next, "/account"));
    } catch (err) {
      notify(errorMessage(err), "error");
      setBusy(false);
    }
  }

  return (
    <AuthShell title="ساخت حساب" subtitle="کمتر از یک دقیقه طول می‌کشد." photo={PHOTOS.billie}>
      {isDemoMode && (
        <p className="mt-4 rounded-2xl bg-accent/20 px-4 py-2 text-xs">حالت دمو: اطلاعات فقط در همین مرورگر ذخیره می‌شود. از رمز واقعی خود استفاده نکنید.</p>
      )}
      <form onSubmit={submit} noValidate className="mt-5 space-y-4">
        {FIELDS.map((f) => (
          <label key={f.key} className="field">
            {f.label}
            <input
              type={f.type}
              autoComplete={f.autoComplete}
              dir={f.ltr ? "ltr" : undefined}
              placeholder={f.placeholder}
              value={form[f.key]}
              onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
              aria-invalid={Boolean(errors[f.key])}
              className={`input ${errors[f.key] ? "border-red-500" : ""}`}
            />
            {errors[f.key] && <span className="mt-1 block text-xs text-red-600">{errors[f.key]}</span>}
          </label>
        ))}
        <button disabled={busy} className="btn btn-primary min-h-12 w-full text-base">{busy ? "در حال ساخت…" : "ثبت‌نام"}</button>
      </form>
      <p className="mt-5 text-sm">
        حساب داری؟{" "}
        <Link href={next ? `/login?next=${encodeURIComponent(next)}` : "/login"} className="font-bold text-brand underline">وارد شو</Link>
      </p>
    </AuthShell>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Register />
    </Suspense>
  );
}
