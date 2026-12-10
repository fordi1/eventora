"use client";

import Link from "next/link";
import { QrCode } from "lucide-react";
import { useEffect, useState } from "react";
import { errorMessage, useApp, useData } from "@/components/providers";
import { Empty, Loading, Photo } from "@/components/ui";
import { getApi } from "@/lib/data";
import { BOOKING_STATUS, faNum, formatDate, formatLongDate, TICKET_STATUS, toman } from "@/lib/format";
import type { User } from "@/lib/types";

const TABS = ["بلیت‌های من", "تاریخچه رزرو", "پروفایل"] as const;

function Profile({ user }: { user: User }) {
  const { refreshUser, notify } = useApp();
  const [form, setForm] = useState({ fullName: user.fullName, phone: user.phone, city: user.city });

  useEffect(() => setForm({ fullName: user.fullName, phone: user.phone, city: user.city }), [user]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    try {
      await getApi().updateProfile(form);
      await refreshUser();
      notify("پروفایل ذخیره شد.");
    } catch (err) {
      notify(errorMessage(err), "error");
    }
  }

  return (
    <form onSubmit={save} className="card max-w-xl space-y-4 p-6">
      <label className="field">نام و نام خانوادگی<input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="input" /></label>
      <label className="field">ایمیل<input value={user.email} disabled dir="ltr" className="input bg-paper text-mute" /></label>
      <label className="field">شماره موبایل<input required dir="ltr" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="input" /></label>
      <label className="field">شهر<input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="input" /></label>
      <button className="btn btn-dark">ذخیره تغییرات</button>
    </form>
  );
}

export default function AccountPage() {
  const { user } = useApp();
  const [tab, setTab] = useState<(typeof TABS)[number]>(TABS[0]);
  const data = useData(async () => {
    const api = getApi();
    if (!(await api.currentUser())) return { tickets: [], bookings: [] };
    const [tickets, bookings] = await Promise.all([api.listTickets("mine"), api.listBookings("mine")]);
    return { tickets, bookings };
  }, [user?.id]);

  if (user === undefined || data.loading) return <Loading />;
  if (!user) return <div className="shell py-16"><Empty title="ابتدا وارد شوید" href="/login?next=/account" action="ورود" /></div>;

  const { tickets = [], bookings = [] } = data.data ?? {};
  const spent = bookings.filter((b) => b.status === "paid").reduce((s, b) => s + b.total, 0);

  return (
    <div className="shell py-8">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-ink p-6 text-white">
        <div className="flex min-w-0 items-center gap-4">
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-accent text-ink font-display text-2xl">{user.fullName[0]}</span>
          <div className="min-w-0">
            <h1 className="font-display text-2xl">{user.fullName}</h1>
            <p className="break-all text-sm text-white/60"><bdi dir="ltr">{user.email}</bdi></p>
          </div>
        </div>
        <dl className="flex gap-8">
          <div><dt className="text-xs text-white/60">بلیت فعال</dt><dd className="font-display text-2xl text-accent">{faNum(tickets.filter((t) => t.status === "valid").length)}</dd></div>
          <div><dt className="text-xs text-white/60">مجموع خرید</dt><dd className="font-display text-2xl text-accent">{toman(spent)}</dd></div>
        </dl>
      </div>

      <div role="tablist" className="no-scrollbar mt-6 flex gap-2 overflow-x-auto pb-1">
        {TABS.map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`btn btn-sm shrink-0 ${tab === t ? "btn-dark" : "btn-ghost"}`}>{t}</button>
        ))}
      </div>
      {data.error && <p className="mt-4 text-red-700">{data.error}</p>}

      <div className="mt-5">
        {tab === "بلیت‌های من" &&
          (tickets.length ? (
            <ul className="grid gap-4 md:grid-cols-2">
              {tickets.map((t) => (
                <li key={t.id} className="card flex overflow-hidden">
                  <Photo src={t.image} alt="" className="w-24 shrink-0 sm:w-36" />
                  <div className="min-w-0 flex-1 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <b className="font-display text-lg">{t.eventTitle}</b>
                      <span className={`badge ${TICKET_STATUS[t.status].className}`}>{TICKET_STATUS[t.status].label}</span>
                    </div>
                    <p className="mt-1 text-xs text-mute">{formatLongDate(t.startsAt)}</p>
                    <p className="text-xs text-mute">{t.venue} · {t.tierName} · ردیف {faNum(t.row)} صندلی {faNum(t.seat)}</p>
                    <Link href={`/tickets/${t.id}`} className="btn btn-sm btn-dark mt-3"><QrCode size={16} /> نمایش بلیت</Link>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <Empty title="هنوز بلیتی نداری" href="/events" action="دیدن رویدادها" />
          ))}

        {tab === "تاریخچه رزرو" &&
          (bookings.length ? (
            <ul className="space-y-3">
              {bookings.map((b) => (
                <li key={b.id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <b>{b.eventTitle}</b>
                    <p className="text-xs text-mute">
                      <bdi dir="ltr">{b.code}</bdi> · {formatDate(b.createdAt)} · {b.lines.map((l) => `${l.tierName} × ${faNum(l.quantity)}`).join("، ")}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <b className="text-sm">{toman(b.total)}</b>
                    <span className={`badge ${BOOKING_STATUS[b.status].className}`}>{BOOKING_STATUS[b.status].label}</span>
                    {b.status === "paid" && <Link href={`/result/${b.id}`} className="btn btn-sm btn-ghost">جزئیات</Link>}
                    {(b.status === "pending" || b.status === "failed") && <Link href={`/checkout/${b.id}`} className="btn btn-sm btn-primary">پرداخت</Link>}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <Empty title="رزروی ثبت نشده" href="/events" action="دیدن رویدادها" />
          ))}

        {tab === "پروفایل" && <Profile user={user} />}
      </div>
    </div>
  );
}
