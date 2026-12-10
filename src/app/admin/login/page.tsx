"use client";

import { useRouter } from "next/navigation";
import { AuthShell } from "@/components/auth-shell";
import { LoginForm } from "@/components/login-form";
import { PHOTOS } from "@/lib/data/seed";

export default function AdminLoginPage() {
  const router = useRouter();
  return (
    <AuthShell title="ورود مدیر" subtitle="دسترسی به پنل مدیریت فقط برای حساب‌های مدیر است." photo={PHOTOS.tomorrowland}>
      <LoginForm admin onSuccess={() => router.push("/admin")} />
    </AuthShell>
  );
}
