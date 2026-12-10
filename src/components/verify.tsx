"use client";

import { useRouter } from "next/navigation";
import { CircleAlert, ShieldCheck, ShieldX } from "lucide-react";
import { useState } from "react";
import { getApi } from "@/lib/data";
import { formatLongDate, TICKET_STATUS } from "@/lib/format";
import { parseTicketCode } from "@/lib/logic";
import { errorMessage, useApp, useData } from "./providers";
import { QrScanner } from "./qr-scanner";
import { Loading } from "./ui";

export function VerifyResult({ initialCode }: { initialCode: string }) {
  const router = useRouter();
  const [code, setCode] = useState(initialCode);
  const { user, notify } = useApp();
  const result = useData(async () => (initialCode ? await getApi().verifyTicket(initialCode) : null), [initialCode]);
  const t = result.data;
  const open = (value: string) => router.push(`/verify/${encodeURIComponent(value)}`);

  /** At the door: an admin marks the ticket as used so it cannot enter twice. */
  async function admit(ticketCode: string) {
    try {
      const ticket = (await getApi().listTickets("all")).find((x) => x.code === ticketCode);
      if (!ticket) throw new Error("بلیت پیدا نشد.");
      await getApi().setTicketStatus(ticket.id, "used");
      notify("ورود ثبت شد.");
      result.reload();
    } catch (e) {
      notify(errorMessage(e), "error");
    }
  }

  return (
    <div className="shell max-w-md py-10">
      <h1 className="heading text-center">اسکن و بررسی بلیت</h1>
      <QrScanner onCode={open} />
      <p className="mt-4 text-center text-xs text-mute">یا شناسه‌ی روی بلیت را وارد کنید</p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (code.trim()) open(parseTicketCode(code) ?? code.trim().toUpperCase());
        }}
        className="mt-2 flex items-stretch gap-2"
      >
        <input value={code} onChange={(e) => setCode(e.target.value)} dir="ltr" placeholder="EVT-XXXX-XXXX" aria-label="شناسه بلیت" className="input mt-0 flex-1 text-center" />
        <button className="btn btn-dark rounded-xl">بررسی</button>
      </form>

      {initialCode &&
        (result.loading ? (
          <Loading />
        ) : t ? (
          <div className="card rise mt-6 overflow-hidden text-center">
            <div className={`p-6 text-white ${t.status === "valid" ? "bg-mint" : "bg-red-600"}`}>
              {t.status === "valid" ? <ShieldCheck size={56} className="mx-auto" /> : <CircleAlert size={56} className="mx-auto" />}
              <b className="mt-2 block font-display text-2xl">بلیت {TICKET_STATUS[t.status].label}</b>
            </div>
            <dl className="space-y-3 p-6 text-sm">
              <div><dt className="text-xs text-mute">رویداد</dt><dd className="font-bold">{t.eventTitle}</dd></div>
              <div><dt className="text-xs text-mute">دارنده</dt><dd className="font-bold">{t.holderName}</dd></div>
              <div><dt className="text-xs text-mute">زمان و مکان</dt><dd className="font-bold">{formatLongDate(t.startsAt)} · {t.venue}، {t.city}</dd></div>
              <div><dt className="text-xs text-mute">نوع و شناسه</dt><dd className="font-bold">{t.tierName} · <bdi dir="ltr">{t.code}</bdi></dd></div>
            </dl>
            {user?.role === "admin" && t.status === "valid" && (
              <div className="px-6 pb-6">
                <button onClick={() => admit(t.code)} className="btn btn-dark w-full">ثبت ورود</button>
              </div>
            )}
          </div>
        ) : (
          <div className="card rise mt-6 p-8 text-center">
            <ShieldX size={56} className="mx-auto text-red-600" />
            <b className="mt-2 block font-display text-2xl">بلیتی با این شناسه پیدا نشد</b>
            <p className="mt-2 text-sm text-mute">{result.error || "در حالت دمو، فقط بلیت‌هایی که در همین مرورگر ساخته شده‌اند قابل بررسی‌اند."}</p>
          </div>
        ))}
    </div>
  );
}
