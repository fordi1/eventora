"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowRight, X } from "lucide-react";
import { useEffect, useState } from "react";
import { errorMessage, useApp, useData } from "@/components/providers";
import { HallOverview, SeatGrid, SECTION_COLORS } from "@/components/seat-map";
import { Steps } from "@/components/steps";
import { Empty, Loading } from "@/components/ui";
import { getApi } from "@/lib/data";
import { faNum, formatLongDate, formatTime, toman } from "@/lib/format";
import { buildOrder, MAX_TICKETS_PER_ORDER, seatPosition, seatsAreFree } from "@/lib/logic";
import type { EventItem, Selection } from "@/lib/types";

function SeatPicker({ event }: { event: EventItem }) {
  const router = useRouter();
  const { user, notify } = useApp();
  // The closest (most expensive) section sits next to the stage.
  const tiers = [...event.tiers].sort((a, b) => b.price - a.price);
  const [activeId, setActiveId] = useState(() => (tiers.find((t) => t.sold < t.capacity) ?? tiers[0]).id);
  const [selection, setSelection] = useState<Selection>({});
  const [busy, setBusy] = useState(false);
  const storageKey = `eventora.seats.${event.id}`;

  // Keep the chosen seats if the visitor has to log in first. Drop any that were sold meanwhile.
  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(storageKey) ?? "{}") as Selection;
      const stillFree = Object.entries(saved).filter(([id, seats]) => {
        const tier = event.tiers.find((t) => t.id === id);
        return tier && seatsAreFree(tier, seats);
      });
      setSelection(Object.fromEntries(stillFree));
    } catch {
      /* ignore broken storage */
    }
  }, [storageKey, event]);

  const count = Object.values(selection).reduce((sum, s) => sum + s.length, 0);
  let order: ReturnType<typeof buildOrder> | null = null;
  try {
    if (count) order = buildOrder(event.tiers, selection);
  } catch {
    // A chosen seat was just sold; the effect above removes it.
  }
  const activeIndex = Math.max(0, tiers.findIndex((t) => t.id === activeId));
  const active = tiers[activeIndex];

  function update(next: Selection) {
    setSelection(next);
    sessionStorage.setItem(storageKey, JSON.stringify(next));
  }

  function toggle(tierId: string, seat: number) {
    const seats = selection[tierId] ?? [];
    if (seats.includes(seat)) {
      const rest = seats.filter((s) => s !== seat);
      const next = { ...selection, [tierId]: rest };
      if (!rest.length) delete next[tierId];
      update(next);
    } else if (count >= MAX_TICKETS_PER_ORDER) {
      notify("در هر سفارش حداکثر ۸ بلیت قابل خرید است.", "error");
    } else {
      update({ ...selection, [tierId]: [...seats, seat] });
    }
  }

  async function buy() {
    if (!user) {
      notify("برای خرید ابتدا وارد شوید.");
      router.push(`/login?next=/events/${event.id}/seats`);
      return;
    }
    setBusy(true);
    try {
      const booking = await getApi().createBooking(event.id, selection);
      sessionStorage.removeItem(storageKey);
      router.push(`/checkout/${booking.id}`);
    } catch (e) {
      notify(errorMessage(e), "error");
      setBusy(false);
    }
  }

  return (
    <div className="shell py-6">
      <Steps current={0} />
      <Link href={`/events/${event.id}`} className="mt-4 inline-flex min-h-11 items-center gap-1 text-sm font-bold text-brand">
        <ArrowRight size={16} /> بازگشت به رویداد
      </Link>
      <h1 className="heading">صندلی خود را انتخاب کنید</h1>
      <p className="text-sm text-mute">
        {event.title} · {formatLongDate(event.startsAt)}، {formatTime(event.startsAt)} · {event.venue}
      </p>

      <div className="mt-5 grid items-start gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div className="min-w-0 space-y-5">
          <HallOverview
            tiers={tiers}
            activeId={active.id}
            counts={Object.fromEntries(Object.entries(selection).map(([id, s]) => [id, s.length]))}
            stageLabel={event.category === "sport" ? "زمین بازی" : "صحنه"}
            onPick={setActiveId}
          />
          <section className="card p-3 sm:p-5">
            <h2 className="font-display text-xl">{active.name}</h2>
            <p className="mb-3 text-xs text-mute">{active.perks} · {toman(active.price)}</p>
            <SeatGrid
              tier={active}
              color={SECTION_COLORS[activeIndex % SECTION_COLORS.length]}
              selected={selection[active.id] ?? []}
              onToggle={(seat) => toggle(active.id, seat)}
            />
          </section>
        </div>

        <aside className="card p-5 lg:sticky lg:top-24" id="summary">
          <h2 className="font-display text-xl">صندلی‌های شما</h2>
          {!order && <p className="mt-2 text-sm text-mute">بخش را روی نقشه انتخاب کنید و روی صندلی خالی بزنید.</p>}
          {order && (
            <>
              <ul className="mt-3 space-y-2">
                {order.lines.flatMap((line) =>
                  line.seats.map((n) => (
                    <li key={`${line.tierId}-${n}`} className="flex items-center justify-between gap-2 rounded-2xl bg-paper py-1 pl-1 pr-3 text-sm">
                      <span>
                        <b>{line.tierName}</b> · ردیف {faNum(seatPosition(n).row)}، صندلی {faNum(seatPosition(n).seat)}
                      </span>
                      <button onClick={() => toggle(line.tierId, n)} aria-label="حذف صندلی" className="grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-white">
                        <X size={16} />
                      </button>
                    </li>
                  )),
                )}
              </ul>
              <dl className="mt-4 space-y-1 border-t border-line pt-3 text-sm">
                <div className="flex justify-between"><dt className="text-mute">جمع بلیت‌ها ({faNum(order.count)})</dt><dd>{toman(order.subtotal)}</dd></div>
                <div className="flex justify-between"><dt className="text-mute">کارمزد خدمات (۵٪)</dt><dd>{toman(order.fee)}</dd></div>
                <div className="flex justify-between text-lg font-black"><dt>مبلغ نهایی</dt><dd>{toman(order.total)}</dd></div>
              </dl>
            </>
          )}
          <button onClick={buy} disabled={!order || busy} className="btn btn-primary mt-4 min-h-12 w-full text-base">
            {busy ? "در حال ثبت…" : "ادامه خرید"}
          </button>
        </aside>
      </div>

      {/* On phones the total and the button stay in reach while choosing. */}
      {order && (
        <div className="sticky bottom-3 z-40 mt-4 flex items-center justify-between gap-3 rounded-full bg-ink py-2 pl-2 pr-5 text-white shadow-2xl lg:hidden">
          <span className="min-w-0 text-sm">
            <b>{faNum(order.count)} صندلی</b> · {toman(order.total)}
          </span>
          <button onClick={buy} disabled={busy} className="btn btn-primary shrink-0">ادامه خرید</button>
        </div>
      )}
    </div>
  );
}

export default function SeatsPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useApp();
  const event = useData(() => getApi().getEvent(id), [id, user?.id]);

  if (event.error) return <div className="shell py-16"><Empty title="خطا">{event.error}</Empty></div>;
  if (event.loading) return <Loading />;
  if (!event.data) return <div className="shell py-16"><Empty title="رویداد پیدا نشد" href="/events" action="دیدن رویدادها" /></div>;
  return <SeatPicker event={event.data} />;
}
