"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Armchair, CalendarDays, Clock, MapPin } from "lucide-react";
import { useState } from "react";
import { errorMessage, useApp, useData } from "@/components/providers";
import { Empty, Loading, Photo, StarInput, Stars } from "@/components/ui";
import { getApi } from "@/lib/data";
import { CATEGORIES, faNum, formatDate, formatLongDate, formatTime, seatsLeft, toman } from "@/lib/format";
import { average, remaining } from "@/lib/logic";
import type { EventItem } from "@/lib/types";

function TicketPrices({ event }: { event: EventItem }) {
  const soldOut = seatsLeft(event) === 0;
  return (
    <div className="card overflow-hidden shadow-[0_24px_60px_-30px_rgb(23_11_46/0.4)]" id="tickets">
      <h2 className="bg-ink px-5 py-4 font-display text-2xl text-white">بلیت‌ها</h2>
      <ul className="divide-y divide-line">
        {event.tiers.map((t) => {
          const left = remaining(t);
          return (
            <li key={t.id} className="flex items-center justify-between gap-3 px-5 py-4">
              <div className="min-w-0">
                <b>{t.name}</b>
                <p className="text-xs text-mute">{t.perks}</p>
                {left > 0 && left <= 20 && <p className="text-xs font-bold text-amber-700">فقط {faNum(left)} صندلی مانده</p>}
              </div>
              {left === 0 ? (
                <span className="badge bg-stone-200 text-stone-600">تمام شد</span>
              ) : (
                <b className="shrink-0 text-sm text-brand">{toman(t.price)}</b>
              )}
            </li>
          );
        })}
      </ul>
      <div className="perforation px-5 py-5">
        {soldOut ? (
          <p className="text-center font-bold text-mute">ظرفیت این رویداد تکمیل شده است.</p>
        ) : (
          <Link href={`/events/${event.id}/seats`} className="btn btn-primary min-h-12 w-full text-base">
            <Armchair size={20} /> انتخاب صندلی روی نقشه
          </Link>
        )}
      </div>
    </div>
  );
}

function Reviews({ eventId }: { eventId: string }) {
  const { user, notify } = useApp();
  const reviews = useData(() => getApi().listReviews(eventId), [eventId, user?.id]);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const visible = (reviews.data ?? []).filter((r) => r.status === "visible");
  const avg = average(visible.map((r) => r.rating));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    try {
      await getApi().addReview(eventId, rating, comment);
      notify("نظر شما ثبت شد. ممنون!");
      setComment("");
      setRating(0);
      reviews.reload();
    } catch (err) {
      notify(errorMessage(err), "error");
    }
  }

  return (
    <section className="mt-12">
      <h2 className="heading">نظر تماشاگران</h2>
      {visible.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-6">
          <div className="text-center">
            <b className="font-display text-5xl">{faNum(Math.round(avg * 10) / 10)}</b>
            <div><Stars value={avg} /></div>
            <span className="text-xs text-mute">از {faNum(visible.length)} نظر</span>
          </div>
          <div className="min-w-48 flex-1 space-y-1">
            {[5, 4, 3, 2, 1].map((star) => (
              <div key={star} className="flex items-center gap-2 text-xs">
                <span className="w-3">{faNum(star)}</span>
                <span className="h-2 flex-1 overflow-hidden rounded-full bg-line">
                  <span className="block h-full rounded-full bg-accent" style={{ width: `${(visible.filter((r) => r.rating === star).length / visible.length) * 100}%` }} />
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {user ? (
        <form onSubmit={submit} className="card mt-6 p-5">
          <b>تجربه‌ات را بنویس</b>
          <div className="mt-2"><StarInput value={rating} onChange={setRating} label="امتیاز شما" /></div>
          <label className="sr-only" htmlFor="comment">متن نظر</label>
          <textarea id="comment" value={comment} onChange={(e) => setComment(e.target.value)} maxLength={600} rows={3} placeholder="چه چیزی را دوست داشتی؟" className="input py-2.5" />
          <button disabled={!rating} className="btn btn-dark mt-3">ثبت نظر</button>
        </form>
      ) : (
        <p className="card mt-6 p-5 text-sm">
          برای ثبت نظر <Link href={`/login?next=/events/${eventId}`} className="font-bold text-brand underline">وارد شوید</Link>.
        </p>
      )}

      <ul className="mt-6 space-y-3">
        {visible.map((r) => (
          <li key={r.id} className="card p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <b className="text-sm">{r.userName}</b>
              <Stars value={r.rating} size={14} />
            </div>
            {r.comment && <p className="mt-2 text-sm">{r.comment}</p>}
            <p className="mt-2 text-xs text-mute">{formatDate(r.createdAt)}</p>
          </li>
        ))}
        {!reviews.loading && !visible.length && <li className="text-sm text-mute">هنوز نظری ثبت نشده است. اولین نفر باشید.</li>}
      </ul>
    </section>
  );
}

export default function EventPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useApp();
  const event = useData(() => getApi().getEvent(id), [id, user?.id]);

  if (event.error) return <div className="shell py-16"><Empty title="خطا">{event.error}</Empty></div>;
  if (event.loading) return <Loading />;
  const e = event.data;
  if (!e) return <div className="shell py-16"><Empty title="رویداد پیدا نشد" href="/events" action="دیدن رویدادها" /></div>;

  const facts = [
    { icon: CalendarDays, label: "تاریخ", value: formatLongDate(e.startsAt) },
    { icon: Clock, label: "ساعت (تهران)", value: formatTime(e.startsAt) },
    { icon: MapPin, label: e.city, value: e.venue },
  ];

  return (
    <>
      <section className="relative isolate bg-ink text-white">
        <Photo src={e.image} alt={e.title} eager className="absolute inset-0 -z-20" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink via-ink/60 to-ink/20" />
        <div className="shell flex min-h-[22rem] flex-col justify-end pb-8 pt-24 sm:min-h-[28rem]">
          <span className="badge w-fit bg-accent text-ink">{CATEGORIES[e.category].label}</span>
          <h1 className="rise mt-3 font-display text-4xl sm:text-6xl">{e.title}</h1>
          <p dir="auto" className="mt-1 w-fit text-lg text-white/80">{e.artist}</p>
        </div>
      </section>

      <div className="shell grid items-start gap-8 py-8 lg:grid-cols-[1.4fr_1fr]">
        <div className="min-w-0">
          <ul className="grid gap-3 sm:grid-cols-3">
            {facts.map((f) => (
              <li key={f.label} className="card flex items-center gap-3 p-4">
                <f.icon className="shrink-0 text-brand" />
                <div className="min-w-0">
                  <span className="block text-xs text-mute">{f.label}</span>
                  <b className="block text-sm">{f.value}</b>
                </div>
              </li>
            ))}
          </ul>
          <Link href={`/events/${e.id}/seats`} className="btn btn-primary mt-4 w-full lg:hidden">
            <Armchair size={18} /> انتخاب صندلی و خرید
          </Link>

          <h2 className="heading mt-10">درباره رویداد</h2>
          <p className="mt-3 text-base leading-8">{e.description}</p>

          <h2 className="heading mt-10">محل برگزاری</h2>
          <p className="mt-3">{e.venue}</p>
          <p className="text-sm text-mute" dir="auto">{e.address}</p>
          <a
            href={`https://www.openstreetmap.org/search?query=${encodeURIComponent(e.address)}`}
            target="_blank"
            rel="noreferrer"
            className="btn btn-ghost mt-3"
          >
            <MapPin size={16} /> دیدن روی نقشه
          </a>

        </div>

        <aside className="min-w-0 lg:sticky lg:top-24 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <TicketPrices event={e} />
        </aside>

        <div className="min-w-0 lg:col-start-1"><Reviews eventId={e.id} /></div>
      </div>
    </>
  );
}
