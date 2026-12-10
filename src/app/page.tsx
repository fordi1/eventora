"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, QrCode, Search, ShieldCheck, Ticket } from "lucide-react";
import { useState } from "react";
import { EventCard } from "@/components/event-card";
import { useData } from "@/components/providers";
import { Loading, Photo, Stars } from "@/components/ui";
import { getApi } from "@/lib/data";
import { PHOTOS } from "@/lib/data/seed";
import { CATEGORIES, faNum, formatDate, lowestPrice, toman } from "@/lib/format";
import type { EventItem } from "@/lib/types";

/** The hero ticket: photo, black body and white stub. */
function HeroTicket({ event }: { event: EventItem }) {
  return (
    <Link href={`/events/${event.id}`} className="float block w-full max-w-md overflow-hidden rounded-3xl bg-ink shadow-[0_40px_80px_-20px_rgb(0_0_0/0.8)] ring-1 ring-white/15">
      <Photo src={event.image} alt={event.title} eager className="aspect-[16/10]" />
      <div className="flex items-stretch">
        <div className="min-w-0 flex-1 p-5 text-white">
          <p dir="auto" className="truncate text-xs font-bold text-accent">{event.artist}</p>
          <p className="font-display text-2xl">{event.title}</p>
          <p className="mt-1 text-sm text-white/70">{formatDate(event.startsAt)} · {event.city}</p>
          <p className="mt-3 inline-block rounded-lg bg-white px-3 py-1 text-xs font-black text-ink">از {toman(lowestPrice(event))}</p>
        </div>
        <div className="flex shrink-0 items-center gap-2 border-r-2 border-dashed border-ink bg-white px-3">
          <span className="barcode h-28 w-9" aria-hidden />
          <span className="text-xs font-black tracking-widest [writing-mode:vertical-rl]">ورود یک نفر</span>
        </div>
      </div>
    </Link>
  );
}

export default function HomePage() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [city, setCity] = useState("");
  const events = useData(() => getApi().listEvents(), []);
  const reviews = useData(() => getApi().listReviews(), []);

  const list = (events.data ?? []).filter((e) => e.status === "published");
  const featured = list.filter((e) => e.featured);
  const cities = [...new Set(list.map((e) => e.city))];
  const hero = featured.find((e) => e.id === "shajarian-night") ?? featured[0];

  function search(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (city) params.set("city", city);
    router.push(`/events?${params}`);
  }

  return (
    <>
      <section className="relative isolate overflow-hidden bg-ink text-white">
        <Photo src={PHOTOS.coldplay} alt="" eager className="absolute inset-0 -z-20" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-l from-ink via-ink/85 to-ink/40" />
        <div className="shell grid items-center gap-12 py-14 lg:grid-cols-[1.15fr_.85fr] lg:py-24">
          <div className="min-w-0">
            <h1 className="rise font-display text-5xl leading-[1.25] sm:text-6xl lg:text-7xl">
              شبی که تا سال‌ها
              <span className="block text-accent">تعریفش می‌کنی</span>
            </h1>
            <p className="rise mt-5 max-w-xl text-base text-white/80 sm:text-lg" style={{ animationDelay: ".1s" }}>
              بلیت کنسرت، فستیوال و مسابقه را آنلاین بخر؛ بلیت دیجیتال با کد QR همان لحظه آماده است.
            </p>
            <form onSubmit={search} role="search" className="rise mt-8 flex flex-wrap items-stretch gap-2 rounded-3xl bg-white p-2 text-ink sm:rounded-full" style={{ animationDelay: ".2s" }}>
              <label className="flex min-h-12 min-w-0 flex-[1_1_100%] items-center gap-2 px-3 sm:flex-1">
                <Search size={20} className="shrink-0 text-mute" />
                <span className="sr-only">جستجوی رویداد</span>
                <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="هنرمند، رویداد یا سالن…" className="w-full min-w-0 bg-transparent outline-none" />
              </label>
              <select value={city} onChange={(e) => setCity(e.target.value)} aria-label="شهر" className="min-h-12 min-w-0 flex-1 rounded-full bg-paper px-4 text-sm font-semibold sm:flex-none">
                <option value="">همه شهرها</option>
                {cities.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
              <button className="btn btn-primary min-h-12 px-7">جستجو</button>
            </form>
            <dl className="rise mt-8 flex flex-wrap gap-x-10 gap-y-3" style={{ animationDelay: ".3s" }}>
              {[
                [faNum(list.length), "رویداد فعال"],
                [faNum(cities.length), "شهر"],
                ["۲ دقیقه", "تا دریافت بلیت"],
              ].map(([value, label]) => (
                <div key={label}>
                  <dd className="font-display text-3xl text-accent">{value}</dd>
                  <dt className="text-xs text-white/60">{label}</dt>
                </div>
              ))}
            </dl>
          </div>
          <div className="hidden justify-center lg:flex">{hero && <HeroTicket event={hero} />}</div>
        </div>
      </section>

      <div className="overflow-hidden bg-accent py-2.5 text-ink" aria-hidden>
        <div className="marquee flex gap-10 whitespace-nowrap font-display text-xl">
          {[...list, ...list].map((e, i) => (
            <span key={i} className="flex items-center gap-10">
              <bdi>{e.artist}</bdi>
              <Ticket size={18} />
            </span>
          ))}
        </div>
      </div>

      <section className="shell mt-16">
        <h2 className="heading">امشب دلت چه می‌خواهد؟</h2>
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {Object.entries(CATEGORIES).map(([key, c]) => (
            <Link key={key} href={`/events?category=${key}`} className="group relative block overflow-hidden rounded-3xl">
              <Photo src={c.image} alt="" className="aspect-[4/5] [&>img]:transition [&>img]:duration-500 group-hover:[&>img]:scale-110" />
              <span className="absolute inset-0 bg-gradient-to-t from-ink via-ink/30 to-transparent" />
              <span className="absolute inset-x-3 bottom-3 text-white">
                <b className="block font-display text-xl">{c.label}</b>
                <span className="text-xs text-white/70">{faNum(list.filter((e) => e.category === key).length)} رویداد</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="shell mt-20">
        <div className="flex items-end justify-between gap-4">
          <h2 className="heading">رویدادهای برگزیده</h2>
          <Link href="/events" className="flex min-h-11 shrink-0 items-center gap-1 text-sm font-bold text-brand">
            همه <ArrowLeft size={16} />
          </Link>
        </div>
        {events.error && <p className="mt-6 text-red-700">{events.error}</p>}
        {events.loading ? (
          <Loading />
        ) : (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featured.slice(0, 6).map((e) => (
              <EventCard key={e.id} event={e} />
            ))}
          </div>
        )}
      </section>

      <section className="shell mt-20">
        <div className="overflow-hidden rounded-[2rem] bg-ink text-white">
          <div className="grid lg:grid-cols-2">
            <Photo src={PHOTOS.crowd} alt="جمعیت در کنسرت" className="min-h-64" />
            <div className="p-7 sm:p-12">
              <h2 className="heading">از انتخاب تا ورود، سه قدم</h2>
              <ol className="mt-8 space-y-6">
                {[
                  { icon: Search, title: "رویدادت را پیدا کن", text: "جستجو بر اساس هنرمند، شهر یا دسته‌بندی." },
                  { icon: ShieldCheck, title: "امن پرداخت کن", text: "صندلی‌ات را روی نقشه انتخاب کن و پرداخت کن." },
                  { icon: QrCode, title: "با QR وارد شو", text: "بلیت PDF را دانلود یا چاپ کن و دم در نشان بده." },
                ].map((step, i) => (
                  <li key={step.title} className="flex gap-4">
                    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-accent text-ink">
                      <step.icon size={22} />
                    </span>
                    <div>
                      <b className="font-display text-xl">
                        {faNum(i + 1)}. {step.title}
                      </b>
                      <p className="text-sm text-white/70">{step.text}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </section>

      <section className="shell mt-20">
        <h2 className="heading">به‌زودی روی صحنه</h2>
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {list.filter((e) => !e.featured).slice(0, 4).map((e) => (
            <EventCard key={e.id} event={e} />
          ))}
        </div>
      </section>

      <section className="shell mt-20">
        <h2 className="heading">از زبان تماشاگران</h2>
        <div className="mt-6 grid gap-5 md:grid-cols-3">
          {(reviews.data ?? [])
            .filter((r) => r.rating >= 4 && r.comment)
            .slice(0, 3)
            .map((r) => (
              <figure key={r.id} className="card p-6">
                <Stars value={r.rating} />
                <blockquote className="mt-3 text-sm">{r.comment}</blockquote>
                <figcaption className="mt-4 text-sm font-bold">
                  {r.userName}
                  <span className="block text-xs font-normal text-mute">{list.find((e) => e.id === r.eventId)?.title}</span>
                </figcaption>
              </figure>
            ))}
        </div>
      </section>
    </>
  );
}
