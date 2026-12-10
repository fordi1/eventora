"use client";

import { useParams, useRouter } from "next/navigation";
import { CircleCheck, CircleX, Loader2, Lock } from "lucide-react";
import { useState } from "react";
import { errorMessage, useApp, useData } from "@/components/providers";
import { Empty, Loading } from "@/components/ui";
import { getApi } from "@/lib/data";
import { toman } from "@/lib/format";
import { gateway } from "@/lib/payment";

/** The simulated bank gateway. No card data is collected: the tester picks the result. */
export default function GatewayPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user, notify } = useApp();
  const [processing, setProcessing] = useState<boolean | null>(null);
  const booking = useData(() => getApi().getBooking(id), [id, user?.id]);

  if (booking.loading || user === undefined) return <Loading />;
  const b = booking.data;
  if (!b || b.status === "paid" || b.status === "cancelled")
    return <div className="shell py-16"><Empty title="این تراکنش در دسترس نیست" href="/account" action="رفتن به حساب من">{booking.error}</Empty></div>;

  async function finish(success: boolean) {
    setProcessing(success);
    await new Promise((resolve) => setTimeout(resolve, 1400));
    try {
      await getApi().payBooking(b!.id, success);
      router.replace(`/result/${b!.id}`);
    } catch (e) {
      notify(errorMessage(e), "error");
      setProcessing(null);
    }
  }

  return (
    <div className="shell max-w-lg py-10">
      <div className="overflow-hidden rounded-3xl border-2 border-brand bg-white">
        <div className="flex items-center justify-between gap-3 bg-brand px-5 py-4 text-white">
          <b className="font-display text-xl">{gateway.name}</b>
          <Lock size={20} />
        </div>
        <div className="p-6">
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between gap-3"><dt className="text-mute">پذیرنده</dt><dd className="font-bold">ایونتورا</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-mute">شماره سفارش</dt><dd className="font-bold"><bdi dir="ltr">{b.code}</bdi></dd></div>
            <div className="flex justify-between gap-3"><dt className="text-mute">بابت</dt><dd className="text-left font-bold">{b.eventTitle}</dd></div>
          </dl>
          <p className="mt-5 border-y border-line py-4 text-center font-display text-3xl">{toman(b.total)}</p>
          {processing === null ? (
            <div className="mt-6 grid gap-3">
              <button onClick={() => finish(true)} className="btn min-h-12 bg-mint text-base text-white hover:brightness-110">
                <CircleCheck size={20} /> پرداخت موفق
              </button>
              <button onClick={() => finish(false)} className="btn btn-danger min-h-12 text-base">
                <CircleX size={20} /> پرداخت ناموفق
              </button>
              <button onClick={() => router.push(`/checkout/${b.id}`)} className="btn btn-ghost">انصراف و بازگشت</button>
            </div>
          ) : (
            <p role="status" className="mt-8 flex items-center justify-center gap-2 pb-4 font-bold">
              <Loader2 className="animate-spin" /> در حال پردازش تراکنش…
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
