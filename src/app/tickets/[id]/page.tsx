"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Download, Loader2, Printer } from "lucide-react";
import QRCode from "qrcode";
import { useRef, useState } from "react";
import { useApp, useData } from "@/components/providers";
import { TicketTall, TicketWide } from "@/components/ticket-pass";
import { Empty, Loading } from "@/components/ui";
import { getApi } from "@/lib/data";
import { downloadElementAsPdf } from "@/lib/pdf";

export default function TicketPage() {
  const { id } = useParams<{ id: string }>();
  const { user, notify } = useApp();
  const printRef = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);

  const state = useData(async () => {
    const api = getApi();
    const me = await api.currentUser();
    if (!me) return { ticket: null, qr: "" };
    const tickets = await api.listTickets(me.role === "admin" ? "all" : "mine");
    const ticket = tickets.find((t) => t.id === id) ?? null;
    const qr = ticket
      ? await QRCode.toDataURL(`${window.location.origin}/verify/${ticket.code}`, { width: 480, margin: 1 })
      : "";
    return { ticket, qr };
  }, [id, user?.id]);

  if (state.loading || user === undefined) return <Loading />;
  const ticket = state.data?.ticket;
  if (!ticket)
    return <div className="shell py-16"><Empty title="بلیت پیدا نشد" href="/login" action="ورود به حساب">{state.error || "برای دیدن بلیت با حساب خریدار وارد شوید."}</Empty></div>;
  const qr = state.data!.qr;

  async function download() {
    setBusy(true);
    try {
      await downloadElementAsPdf(printRef.current!, `eventora-${ticket!.code}.pdf`);
      notify("فایل PDF دانلود شد.");
    } catch {
      notify("ساخت PDF ممکن نشد. از دکمه چاپ و گزینه Save as PDF استفاده کنید.", "error");
    }
    setBusy(false);
  }

  return (
    <div className="shell py-8">
      <div className="no-print">
        <h1 className="heading text-center">بلیت دیجیتال شما</h1>
        <p className="text-center text-sm text-mute">این کد را دم در نشان دهید.</p>
        <div className="mt-6 hidden justify-center xl:flex">
          <TicketWide ticket={ticket} qr={qr} />
        </div>
        <div className="mt-6 xl:hidden">
          <TicketTall ticket={ticket} qr={qr} />
        </div>
        <div className="mx-auto mt-6 flex max-w-sm flex-wrap items-stretch gap-3">
          <button onClick={download} disabled={busy} className="btn btn-primary flex-1">
            {busy ? <Loader2 size={18} className="animate-spin" /> : <Download size={18} />} دانلود PDF
          </button>
          <button onClick={() => window.print()} className="btn btn-dark">
            <Printer size={18} /> چاپ
          </button>
          <Link href="/account" className="btn btn-ghost">بلیت‌های من</Link>
        </div>
      </div>

      {/* Off-screen copy at a fixed size: source of the PDF and the printed page. */}
      <div className="print-only" aria-hidden>
        <div ref={printRef} className="w-[960px]">
          <TicketWide ticket={ticket} qr={qr} />
        </div>
      </div>
    </div>
  );
}
