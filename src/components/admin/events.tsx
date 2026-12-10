"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
import { useState } from "react";
import { getApi } from "@/lib/data";
import { faNum, formatDate, seatsLeft } from "@/lib/format";
import type { EventItem } from "@/lib/types";
import { useData } from "../providers";
import { Loading, Photo } from "../ui";
import { emptyEvent, EventForm } from "./event-form";
import { ConfirmButton, matches, SearchBox, useAction } from "./shared";

export function AdminEvents() {
  const events = useData(() => getApi().listEvents(), []);
  const run = useAction(events.reload);
  const [editing, setEditing] = useState<EventItem | null>(null);
  const [query, setQuery] = useState("");

  if (editing)
    return (
      <EventForm
        initial={editing}
        onCancel={() => setEditing(null)}
        onSave={async (e) => {
          if (await run(() => getApi().saveEvent(e), "رویداد ذخیره شد.")) setEditing(null);
        }}
      />
    );

  if (!events.data) return events.error ? <p className="text-red-700">{events.error}</p> : <Loading />;

  return (
    <div>
      <div className="flex flex-wrap items-stretch gap-2">
        <SearchBox value={query} onChange={setQuery} placeholder="جستجوی رویداد" />
        <button onClick={() => setEditing(emptyEvent())} className="btn btn-primary">
          <Plus size={18} /> رویداد جدید
        </button>
      </div>
      <ul className="mt-4 space-y-3">
        {events.data.filter((e) => matches(query, e.title, e.artist, e.city)).map((e) => (
          <li key={e.id} className="card flex flex-wrap items-center gap-4 p-3">
            <Photo src={e.image} alt="" className="h-16 w-20 shrink-0 rounded-2xl" />
            <div className="min-w-0 flex-1 basis-48">
              <b>{e.title}</b>
              {e.status === "draft" && <span className="badge ms-2 bg-stone-200">پیش‌نویس</span>}
              {e.featured && <span className="badge ms-2 bg-accent/30">برگزیده</span>}
              <p className="text-xs text-mute">
                {formatDate(e.startsAt)} · {e.city} · {faNum(e.tiers.reduce((s, t) => s + t.sold, 0))} فروخته · {faNum(seatsLeft(e))} باقی‌مانده
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href={`/events/${e.id}`} className="btn btn-sm btn-ghost">مشاهده</Link>
              <button onClick={() => setEditing(e)} className="btn btn-sm btn-dark">ویرایش</button>
              <ConfirmButton label="حذف" onConfirm={() => run(() => getApi().deleteEvent(e.id), "رویداد حذف شد.")} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
