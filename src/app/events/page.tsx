"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { Suspense } from "react";
import { EventCard } from "@/components/event-card";
import { useData } from "@/components/providers";
import { Empty, Loading } from "@/components/ui";
import { getApi } from "@/lib/data";
import { CATEGORIES, faNum, lowestPrice } from "@/lib/format";
import type { EventItem } from "@/lib/types";

const SORTS: Record<string, { label: string; compare: (a: EventItem, b: EventItem) => number }> = {
  date: { label: "نزدیک‌ترین تاریخ", compare: (a, b) => a.startsAt.localeCompare(b.startsAt) },
  cheap: { label: "ارزان‌ترین", compare: (a, b) => lowestPrice(a) - lowestPrice(b) },
  expensive: { label: "گران‌ترین", compare: (a, b) => lowestPrice(b) - lowestPrice(a) },
};

function EventsList() {
  const router = useRouter();
  const params = useSearchParams();
  const q = params.get("q") ?? "";
  const category = params.get("category") ?? "";
  const city = params.get("city") ?? "";
  const sort = params.get("sort") ?? "date";
  const events = useData(() => getApi().listEvents(), []);

  function set(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    router.replace(`/events?${next}`, { scroll: false });
  }

  const published = (events.data ?? []).filter((e) => e.status === "published");
  const needle = q.trim().toLowerCase();
  const results = published
    .filter(
      (e) =>
        (!category || e.category === category) &&
        (!city || e.city === city) &&
        (!needle || [e.title, e.artist, e.venue, e.city].some((v) => v.toLowerCase().includes(needle))),
    )
    .sort((SORTS[sort] ?? SORTS.date).compare);

  const chip = (value: string, label: string) => (
    <button
      key={value}
      onClick={() => set("category", value)}
      aria-pressed={category === value}
      className={`btn btn-sm shrink-0 ${category === value ? "btn-dark" : "btn-ghost"}`}
    >
      {label}
    </button>
  );

  return (
    <div className="shell py-10">
      <h1 className="heading">{category ? CATEGORIES[category as keyof typeof CATEGORIES]?.label : "همه رویدادها"}</h1>

      <div className="mt-6 flex flex-wrap items-stretch gap-2">
        <label className="flex min-h-11 min-w-0 flex-[1_1_100%] items-center gap-2 rounded-full border border-line bg-white px-4 sm:flex-1">
          <Search size={18} className="shrink-0 text-mute" />
          <span className="sr-only">جستجو</span>
          <input value={q} onChange={(e) => set("q", e.target.value)} placeholder="جستجوی هنرمند، رویداد یا سالن" className="w-full min-w-0 bg-transparent outline-none" />
        </label>
        <select value={city} onChange={(e) => set("city", e.target.value)} aria-label="شهر" className="min-h-11 min-w-0 flex-1 rounded-full border border-line bg-white px-4 text-sm font-semibold sm:flex-none">
          <option value="">همه شهرها</option>
          {[...new Set(published.map((e) => e.city))].map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <select value={sort} onChange={(e) => set("sort", e.target.value)} aria-label="مرتب‌سازی" className="min-h-11 min-w-0 flex-1 rounded-full border border-line bg-white px-4 text-sm font-semibold sm:flex-none">
          {Object.entries(SORTS).map(([key, s]) => (
            <option key={key} value={key}>{s.label}</option>
          ))}
        </select>
      </div>

      <div className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-2">
        {chip("", "همه")}
        {Object.entries(CATEGORIES).map(([key, c]) => chip(key, c.label))}
      </div>

      {events.error && <p className="mt-6 text-red-700">{events.error}</p>}
      {events.loading ? (
        <Loading />
      ) : results.length ? (
        <>
          <p className="mt-4 text-sm text-mute">{faNum(results.length)} رویداد پیدا شد</p>
          <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {results.map((e) => (
              <EventCard key={e.id} event={e} />
            ))}
          </div>
        </>
      ) : (
        <div className="mt-10">
          <Empty title="چیزی پیدا نشد" href="/events" action="حذف فیلترها">
            عبارت دیگری را جستجو کنید یا فیلترها را بردارید.
          </Empty>
        </div>
      )}
    </div>
  );
}

export default function EventsPage() {
  return (
    <Suspense fallback={<Loading />}>
      <EventsList />
    </Suspense>
  );
}
