"use client";

import { useData } from "../providers";
import { Loading, Stars } from "../ui";
import { getApi } from "@/lib/data";
import { BOOKING_STATUS, faNum, formatDate, toman } from "@/lib/format";
import { average, npsScore } from "@/lib/logic";

export function Overview() {
  const data = useData(async () => {
    const api = getApi();
    const [events, bookings, tickets, users, reviews, surveys] = await Promise.all([
      api.listEvents(),
      api.listBookings("all"),
      api.listTickets("all"),
      api.listUsers(),
      api.listReviews(),
      api.listSurveys(),
    ]);
    return { events, bookings, tickets, users, reviews, surveys };
  }, []);

  if (data.error) return <p className="text-red-700">{data.error}</p>;
  if (!data.data) return <Loading />;
  const { events, bookings, tickets, users, reviews, surveys } = data.data;
  const paid = bookings.filter((b) => b.status === "paid");

  const stats = [
    { label: "درآمد کل", value: toman(paid.reduce((s, b) => s + b.total, 0)) },
    { label: "بلیت‌های صادرشده", value: faNum(tickets.filter((t) => t.status !== "void").length) },
    { label: "کاربران", value: faNum(users.length) },
    { label: "رویدادها", value: faNum(events.length) },
  ];

  const byEvent = events
    .map((e) => ({ title: e.title, revenue: paid.filter((b) => b.eventId === e.id).reduce((s, b) => s + b.total, 0) }))
    .filter((e) => e.revenue > 0)
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 6);
  const top = byEvent[0]?.revenue ?? 1;

  return (
    <div className="space-y-6">
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s, i) => (
          <div key={s.label} className={`rounded-3xl p-5 ${i === 0 ? "bg-brand text-white" : "card"}`}>
            <dt className="text-xs opacity-70">{s.label}</dt>
            <dd className="mt-1 break-words font-display text-xl sm:text-2xl">{s.value}</dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <section className="card p-6">
          <h2 className="font-display text-xl">فروش بر اساس رویداد</h2>
          <ul className="mt-4 space-y-3">
            {byEvent.map((e) => (
              <li key={e.title}>
                <div className="flex justify-between gap-3 text-sm">
                  <span className="truncate font-bold">{e.title}</span>
                  <span className="shrink-0 text-mute">{toman(e.revenue)}</span>
                </div>
                <div className="mt-1 h-3 overflow-hidden rounded-full bg-paper">
                  <div className="h-full rounded-full bg-brand" style={{ width: `${(e.revenue / top) * 100}%` }} />
                </div>
              </li>
            ))}
            {!byEvent.length && <li className="text-sm text-mute">هنوز فروشی ثبت نشده است.</li>}
          </ul>
        </section>

        <section className="card p-6">
          <h2 className="font-display text-xl">رضایت مشتریان</h2>
          <dl className="mt-4 space-y-4 text-sm">
            <div className="flex items-center justify-between">
              <dt>میانگین امتیاز رویدادها</dt>
              <dd className="flex items-center gap-2">
                <Stars value={average(reviews.map((r) => r.rating))} />
                <b>{faNum(Math.round(average(reviews.map((r) => r.rating)) * 10) / 10)}</b>
              </dd>
            </div>
            <div className="flex justify-between"><dt>رضایت از خرید (از ۵)</dt><dd className="font-bold">{faNum(Math.round(average(surveys.map((s) => s.satisfaction)) * 10) / 10)}</dd></div>
            <div className="flex justify-between"><dt>سهولت خرید (از ۵)</dt><dd className="font-bold">{faNum(Math.round(average(surveys.map((s) => s.ease)) * 10) / 10)}</dd></div>
            <div className="flex justify-between"><dt>شاخص توصیه (NPS)</dt><dd className="font-bold"><bdi dir="ltr">{faNum(npsScore(surveys.map((s) => s.recommend)))}</bdi></dd></div>
            <div className="flex justify-between"><dt>تعداد پاسخ نظرسنجی</dt><dd className="font-bold">{faNum(surveys.length)}</dd></div>
          </dl>
        </section>
      </div>

      <section className="card p-6">
        <h2 className="font-display text-xl">آخرین رزروها</h2>
        <ul className="mt-3 divide-y divide-line">
          {bookings.slice(0, 6).map((b) => (
            <li key={b.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
              <span><b>{b.buyerName}</b> — {b.eventTitle}</span>
              <span className="flex items-center gap-3">
                <span className="text-mute">{formatDate(b.createdAt)}</span>
                <span className={`badge ${BOOKING_STATUS[b.status].className}`}>{BOOKING_STATUS[b.status].label}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
