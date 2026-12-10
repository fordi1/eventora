"use client";

import { useParams, useRouter } from "next/navigation";
import { CreditCard } from "lucide-react";
import { useState } from "react";
import { Steps } from "@/components/steps";
import { errorMessage, useApp, useData } from "@/components/providers";
import { Empty, Loading, Photo } from "@/components/ui";
import { getApi } from "@/lib/data";
import { faNum, formatLongDate, formatTime, toman } from "@/lib/format";
import { seatPosition } from "@/lib/logic";
import { gateway } from "@/lib/payment";

export default function CheckoutPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user, notify } = useApp();
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);

  const state = useData(async () => {
    const booking = await getApi().getBooking(id);
    return { booking, event: booking ? await getApi().getEvent(booking.eventId) : null };
  }, [id, user?.id]);

  if (state.loading || user === undefined) return <Loading />;
  const booking = state.data?.booking;
  const event = state.data?.event;
  if (!booking)
    return <div className="shell py-16"><Empty title="سفارش پیدا نشد" href="/login" action="ورود به حساب">{state.error || "شاید با حساب دیگری وارد شده‌اید."}</Empty></div>;
  if (booking.status === "paid")
    return <div className="shell py-16"><Empty title="این سفارش پرداخت شده است" href={`/result/${booking.id}`} action="دیدن بلیت‌ها" /></div>;
  if (booking.status === "cancelled")
    return <div className="shell py-16"><Empty title="این سفارش لغو شده است" href="/events" action="دیدن رویدادها" /></div>;

  async function pay() {
    setBusy(true);
    try {
      const { redirectUrl } = await gateway.start(booking!);
      router.push(redirectUrl);
    } catch (e) {
      notify(errorMessage(e), "error");
      setBusy(false);
    }
  }

  return (
    <div className="shell max-w-5xl py-8">
      <Steps current={1} />
      <h1 className="heading mt-6">بررسی و تأیید سفارش</h1>
      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1.3fr_1fr]">
        <div className="space-y-6">
          {event && (
            <div className="card flex items-center gap-4 p-4">
              <Photo src={event.image} alt="" className="h-24 w-24 shrink-0 rounded-2xl" />
              <div className="min-w-0">
                <b className="font-display text-xl">{event.title}</b>
                <p className="text-sm text-mute">{formatLongDate(event.startsAt)} · {formatTime(event.startsAt)}</p>
                <p className="text-sm text-mute">{event.venue}، {event.city}</p>
              </div>
            </div>
          )}
          <div className="card p-5">
            <h2 className="font-display text-xl">مشخصات خریدار</h2>
            <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-3">
              <div><dt className="text-xs text-mute">نام</dt><dd className="font-bold">{booking.buyerName}</dd></div>
              <div className="min-w-0"><dt className="text-xs text-mute">ایمیل</dt><dd className="break-all font-bold"><bdi dir="ltr">{booking.buyerEmail}</bdi></dd></div>
              <div><dt className="text-xs text-mute">موبایل</dt><dd className="font-bold"><bdi dir="ltr">{booking.buyerPhone}</bdi></dd></div>
            </dl>
          </div>
        </div>
        <div className="card p-5">
          <h2 className="font-display text-xl">صورت‌حساب</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {booking.lines.map((l) => (
              <li key={l.tierId} className="flex justify-between gap-3">
                <span>
                  {l.tierName} × {faNum(l.quantity)}
                  {l.seats.map((n) => (
                    <span key={n} className="block text-xs text-mute">
                      ردیف {faNum(seatPosition(n).row)}، صندلی {faNum(seatPosition(n).seat)}
                    </span>
                  ))}
                </span>
                <span className="shrink-0">{toman(l.unitPrice * l.quantity)}</span>
              </li>
            ))}
            <li className="flex justify-between text-mute"><span>کارمزد خدمات</span><span>{toman(booking.fee)}</span></li>
          </ul>
          <div className="perforation my-4" style={{ "--notch": "var(--color-paper)" } as React.CSSProperties} />
          <p className="flex justify-between text-lg font-black"><span>قابل پرداخت</span><span>{toman(booking.total)}</span></p>
          <label className="mt-4 flex items-start gap-3 text-sm">
            <input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} className="mt-1 h-5 w-5 shrink-0 accent-brand" />
            قوانین خرید را می‌پذیرم و می‌دانم بلیت به نام خریدار صادر می‌شود.
          </label>
          <button onClick={pay} disabled={!accepted || busy} className="btn btn-primary mt-4 min-h-12 w-full text-base">
            <CreditCard size={18} /> رفتن به درگاه پرداخت
          </button>
        </div>
      </div>
    </div>
  );
}
