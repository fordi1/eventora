"use client";

import { useState } from "react";
import { getApi } from "@/lib/data";
import { BOOKING_STATUS, faNum, formatDate, toman } from "@/lib/format";
import { useData } from "../providers";
import { Loading } from "../ui";
import { ConfirmButton, matches, SearchBox, useAction } from "./shared";

export function AdminBookings() {
  const bookings = useData(() => getApi().listBookings("all"), []);
  const run = useAction(bookings.reload);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");

  if (!bookings.data) return bookings.error ? <p className="text-red-700">{bookings.error}</p> : <Loading />;
  const list = bookings.data.filter((b) => (!status || b.status === status) && matches(query, b.buyerName, b.eventTitle, b.code, b.buyerEmail));

  return (
    <div>
      <div className="flex flex-wrap items-stretch gap-2">
        <SearchBox value={query} onChange={setQuery} placeholder="نام، رویداد یا کد سفارش" />
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="وضعیت" className="min-h-11 rounded-full border border-line bg-white px-4 text-sm font-semibold">
          <option value="">همه وضعیت‌ها</option>
          {Object.entries(BOOKING_STATUS).map(([k, v]) => (
            <option key={k} value={k}>{v.label}</option>
          ))}
        </select>
      </div>
      <ul className="mt-4 space-y-3">
        {list.map((b) => (
          <li key={b.id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="min-w-0">
              <b>{b.eventTitle}</b>
              <p className="text-sm">{b.buyerName} · <bdi dir="ltr">{b.buyerPhone}</bdi></p>
              <p className="text-xs text-mute">
                <bdi dir="ltr">{b.code}</bdi> · {formatDate(b.createdAt)} · {b.lines.map((l) => `${l.tierName} × ${faNum(l.quantity)}`).join("، ")}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <b className="text-sm">{toman(b.total)}</b>
              <span className={`badge ${BOOKING_STATUS[b.status].className}`}>{BOOKING_STATUS[b.status].label}</span>
              {b.status !== "cancelled" && <ConfirmButton label="لغو رزرو" className="btn-ghost" onConfirm={() => run(() => getApi().cancelBooking(b.id), "رزرو لغو و ظرفیت آزاد شد.")} />}
              <ConfirmButton label="حذف" onConfirm={() => run(() => getApi().deleteBooking(b.id), "رزرو حذف شد.")} />
            </div>
          </li>
        ))}
        {!list.length && <li className="py-8 text-center text-sm text-mute">موردی پیدا نشد.</li>}
      </ul>
    </div>
  );
}
