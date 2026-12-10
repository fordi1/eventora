"use client";

import Link from "next/link";
import { ScanLine } from "lucide-react";
import { useState } from "react";
import { getApi } from "@/lib/data";
import { faNum, TICKET_STATUS } from "@/lib/format";
import type { TicketStatus } from "@/lib/types";
import { useData } from "../providers";
import { Loading } from "../ui";
import { matches, SearchBox, useAction } from "./shared";

export function AdminTickets() {
  const tickets = useData(() => getApi().listTickets("all"), []);
  const run = useAction(tickets.reload);
  const [query, setQuery] = useState("");

  if (!tickets.data) return tickets.error ? <p className="text-red-700">{tickets.error}</p> : <Loading />;
  const list = tickets.data.filter((t) => matches(query, t.code, t.holderName, t.eventTitle));

  return (
    <div>
      <div className="flex flex-wrap items-stretch gap-2">
        <SearchBox value={query} onChange={setQuery} placeholder="شناسه بلیت، نام یا رویداد" />
        <Link href="/verify" className="btn btn-primary">
          <ScanLine size={18} /> اسکن QR
        </Link>
      </div>
      <p className="mt-3 text-xs text-mute">هنگام ورود، وضعیت بلیت را «استفاده شده» کنید تا دوباره پذیرفته نشود.</p>
      <ul className="mt-3 space-y-3">
        {list.slice(0, 100).map((t) => (
          <li key={t.id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="min-w-0">
              <b>{t.holderName}</b> — <span className="text-sm">{t.eventTitle}</span>
              <p className="text-xs text-mute"><bdi dir="ltr">{t.code}</bdi> · {t.tierName} · ردیف {faNum(t.row)} صندلی {faNum(t.seat)}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className={`badge ${TICKET_STATUS[t.status].className}`}>{TICKET_STATUS[t.status].label}</span>
              <select
                value={t.status}
                aria-label={`وضعیت بلیت ${t.code}`}
                onChange={(e) => run(() => getApi().setTicketStatus(t.id, e.target.value as TicketStatus), "وضعیت بلیت تغییر کرد.")}
                className="min-h-11 rounded-full border border-line bg-white px-3 text-xs font-bold"
              >
                {Object.entries(TICKET_STATUS).map(([k, v]) => (
                  <option key={k} value={k}>{v.label}</option>
                ))}
              </select>
              <Link href={`/tickets/${t.id}`} className="btn btn-sm btn-ghost">مشاهده</Link>
            </div>
          </li>
        ))}
        {!list.length && <li className="py-8 text-center text-sm text-mute">بلیتی پیدا نشد.</li>}
      </ul>
    </div>
  );
}
