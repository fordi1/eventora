"use client";

import { CalendarDays, ChartColumn, MessageSquare, Receipt, QrCode, Users } from "lucide-react";
import { useState } from "react";
import { AdminBookings } from "@/components/admin/bookings";
import { AdminEvents } from "@/components/admin/events";
import { Overview } from "@/components/admin/overview";
import { AdminReviews } from "@/components/admin/reviews";
import { AdminTickets } from "@/components/admin/tickets";
import { AdminUsers } from "@/components/admin/users";
import { useApp } from "@/components/providers";
import { Empty, Loading } from "@/components/ui";

const TABS = [
  { id: "overview", label: "نمای کلی", icon: ChartColumn, view: Overview },
  { id: "events", label: "رویدادها", icon: CalendarDays, view: AdminEvents },
  { id: "bookings", label: "رزروها", icon: Receipt, view: AdminBookings },
  { id: "tickets", label: "بلیت‌ها", icon: QrCode, view: AdminTickets },
  { id: "users", label: "کاربران", icon: Users, view: AdminUsers },
  { id: "reviews", label: "نظرها", icon: MessageSquare, view: AdminReviews },
];

export default function AdminPage() {
  const { user } = useApp();
  const [tab, setTab] = useState("overview");

  if (user === undefined) return <Loading />;
  // This guard is for the interface. The data layer (and Supabase RLS) enforces the role again.
  if (user?.role !== "admin")
    return (
      <div className="shell py-16">
        <Empty title="دسترسی فقط برای مدیر" href="/admin/login" action="ورود مدیر">
          برای دیدن این صفحه با حساب مدیر وارد شوید.
        </Empty>
      </div>
    );

  const current = TABS.find((t) => t.id === tab)!;
  const View = current.view;

  return (
    <div className="shell grid gap-6 py-6 lg:grid-cols-[13rem_1fr]">
      <nav aria-label="بخش‌های مدیریت" className="no-scrollbar -mx-4 flex min-w-0 gap-2 overflow-x-auto px-4 pb-1 lg:sticky lg:top-24 lg:mx-0 lg:flex-col lg:self-start lg:rounded-3xl lg:bg-ink lg:p-3">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            aria-current={tab === t.id ? "page" : undefined}
            className={`btn btn-sm shrink-0 lg:justify-start ${
              tab === t.id ? "bg-accent text-ink" : "border border-line bg-white lg:border-0 lg:bg-transparent lg:text-white/75 lg:hover:bg-white/10"
            }`}
          >
            <t.icon size={17} /> {t.label}
          </button>
        ))}
      </nav>
      <div className="min-w-0">
        <h1 className="heading mb-5">{current.label}</h1>
        <View />
      </div>
    </div>
  );
}
