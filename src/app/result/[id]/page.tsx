"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { CircleCheck, CircleX, QrCode } from "lucide-react";
import { Steps } from "@/components/steps";
import { SurveyForm } from "@/components/survey-form";
import { useApp, useData } from "@/components/providers";
import { Empty, Loading } from "@/components/ui";
import { getApi } from "@/lib/data";
import { faNum, toman } from "@/lib/format";

export default function ResultPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useApp();
  const state = useData(async () => {
    const booking = await getApi().getBooking(id);
    const tickets = booking?.status === "paid" ? (await getApi().listTickets("mine")).filter((t) => t.bookingId === id) : [];
    return { booking, tickets };
  }, [id, user?.id]);

  if (state.loading || user === undefined) return <Loading />;
  const booking = state.data?.booking;
  if (!booking) return <div className="shell py-16"><Empty title="سفارش پیدا نشد" href="/account" action="رفتن به حساب من">{state.error}</Empty></div>;

  if (booking.status !== "paid")
    return (
      <div className="shell max-w-lg py-14 text-center">
        <CircleX size={72} className="rise mx-auto text-red-600" />
        <h1 className="heading mt-4">پرداخت انجام نشد</h1>
        <p className="mt-2 text-mute">مبلغی از حساب شما کم نشده است. سفارش شما محفوظ است و می‌توانید دوباره تلاش کنید.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {booking.status !== "cancelled" && <Link href={`/pay/${booking.id}`} className="btn btn-primary">تلاش دوباره</Link>}
          <Link href={`/events/${booking.eventId}`} className="btn btn-ghost">بازگشت به رویداد</Link>
        </div>
      </div>
    );

  return (
    <div className="shell max-w-2xl py-8">
      <Steps current={4} />
      <div className="mt-10 text-center">
        <CircleCheck size={72} className="rise mx-auto text-mint" />
        <h1 className="heading mt-4">خریدت با موفقیت انجام شد!</h1>
        <p className="mt-2 text-mute">
          {booking.eventTitle} · {toman(booking.total)}
          <span className="block text-sm">کد پیگیری: <bdi dir="ltr">{booking.paymentRef}</bdi></span>
        </p>
      </div>
      <ul className="mt-8 space-y-3">
        {state.data!.tickets.map((t, i) => (
          <li key={t.id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
            <div>
              <b>بلیت {faNum(i + 1)} — {t.tierName}</b>
              <p className="text-sm text-mute">ردیف {faNum(t.row)} · صندلی {faNum(t.seat)} · <bdi dir="ltr">{t.code}</bdi></p>
            </div>
            <Link href={`/tickets/${t.id}`} className="btn btn-dark"><QrCode size={18} /> مشاهده و دانلود</Link>
          </li>
        ))}
      </ul>
      <SurveyForm bookingId={booking.id} />
      <div className="mt-6 text-center">
        <Link href="/account" className="btn btn-ghost">همه بلیت‌های من</Link>
      </div>
    </div>
  );
}
