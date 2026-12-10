import { faNum, formatLongDate, formatTime, TICKET_STATUS } from "@/lib/format";
import type { Ticket } from "@/lib/types";
import { Photo } from "./ui";

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <span className="block text-[11px] text-white/55">{label}</span>
      <b className="block text-sm leading-6">{value}</b>
    </div>
  );
}

/**
 * Wide printable ticket (fixed 960px) used on desktop, for PDF and for printing:
 * photo, black body, and a white tear-off stub with the QR code.
 */
export function TicketWide({ ticket, qr }: { ticket: Ticket; qr: string }) {
  return (
    <div className="flex h-[360px] w-[960px] overflow-hidden rounded-3xl bg-ink text-white" dir="rtl">
      <Photo src={ticket.image} alt="" eager cors className="h-full w-[260px] shrink-0" />
      <div className="flex min-w-0 flex-1 flex-col p-7">
        <div className="flex items-center justify-between gap-3">
          <span className="font-display text-lg text-accent">ایونتورا</span>
          <span className="rounded-full border border-white/30 px-3 text-xs">{ticket.tierName}</span>
        </div>
        <h2 className="mt-2 font-display text-[32px] leading-[1.35]">{ticket.eventTitle}</h2>
        <p className="w-fit text-sm text-accent" dir="auto">{ticket.artist}</p>
        <div className="mt-auto grid grid-cols-2 gap-x-6 gap-y-3">
          <Field label="تاریخ و ساعت" value={`${formatLongDate(ticket.startsAt)}، ${formatTime(ticket.startsAt)}`} />
          <Field label="محل برگزاری" value={`${ticket.venue}، ${ticket.city}`} />
          <Field label="نام دارنده بلیت" value={<span className="font-display text-2xl">{ticket.holderName}</span>} />
          <div className="flex gap-6">
            <Field label="ورودی" value={faNum(ticket.gate)} />
            <Field label="ردیف" value={faNum(ticket.row)} />
            <Field label="صندلی" value={faNum(ticket.seat)} />
          </div>
        </div>
      </div>
      <div className="flex w-[220px] shrink-0 flex-col items-center justify-center gap-2 border-r-4 border-dashed border-ink bg-white px-3 text-ink">
        <b className="font-display text-xl">ورود یک نفر</b>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {qr && <img src={qr} alt="کد QR بلیت" width={170} height={170} />}
        <span className="text-[11px] text-mute">شناسه بلیت</span>
        <b className="text-sm" dir="ltr">{ticket.code}</b>
        {ticket.status !== "valid" && <b className="text-red-600">{TICKET_STATUS[ticket.status].label}</b>}
      </div>
    </div>
  );
}

/** Vertical version for phones: the QR code is large enough to scan at the door. */
export function TicketTall({ ticket, qr }: { ticket: Ticket; qr: string }) {
  return (
    <div className="mx-auto w-full max-w-sm overflow-hidden rounded-3xl bg-ink text-white">
      <Photo src={ticket.image} alt="" eager className="aspect-[16/9]" />
      <div className="p-5">
        <span className="badge border border-white/30">{ticket.tierName}</span>
        <h2 className="mt-2 font-display text-2xl">{ticket.eventTitle}</h2>
        <div className="mt-3 space-y-2">
          <Field label="تاریخ و ساعت" value={`${formatLongDate(ticket.startsAt)}، ${formatTime(ticket.startsAt)}`} />
          <Field label="محل برگزاری" value={`${ticket.venue}، ${ticket.city}`} />
          <Field label="نام دارنده بلیت" value={ticket.holderName} />
          <div className="flex gap-8">
            <Field label="ورودی" value={faNum(ticket.gate)} />
            <Field label="ردیف" value={faNum(ticket.row)} />
            <Field label="صندلی" value={faNum(ticket.seat)} />
          </div>
        </div>
      </div>
      <div className="perforation flex flex-col items-center bg-white p-5 text-ink">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {qr && <img src={qr} alt="کد QR بلیت" className="w-48" />}
        <span className="mt-1 text-xs text-mute">شناسه بلیت</span>
        <b dir="ltr">{ticket.code}</b>
        <span className={`badge mt-2 ${TICKET_STATUS[ticket.status].className}`}>{TICKET_STATUS[ticket.status].label}</span>
      </div>
    </div>
  );
}
