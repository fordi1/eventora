"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { AuthShell, safeNext } from "@/components/auth-shell";
import { LoginForm } from "@/components/login-form";
import { Loading } from "@/components/ui";

function Login() {
  const router = useRouter();
  const next = useSearchParams().get("next");

  return (
    <AuthShell title="خوش برگشتی" subtitle="برای خرید و دیدن بلیت‌هایت وارد شو.">
      <LoginForm onSuccess={(user) => router.push(safeNext(next, user.role === "admin" ? "/admin" : "/account"))} />
      <p className="mt-5 text-sm">
        حساب نداری؟{" "}
        <Link href={next ? `/register?next=${encodeURIComponent(next)}` : "/register"} className="font-bold text-brand underline">ثبت‌نام کن</Link>
      </p>
    </AuthShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Login />
    </Suspense>
  );
}
