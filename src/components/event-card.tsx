import Link from "next/link";
import { MapPin } from "lucide-react";
import { CATEGORIES, faNum, formatDay, formatMonth, formatTime, lowestPrice, seatsLeft, toman } from "@/lib/format";
import type { EventItem } from "@/lib/types";
import { Photo } from "./ui";

export function EventCard({ event }: { event: EventItem }) {
  const left = seatsLeft(event);
  const capacity = event.tiers.reduce((sum, t) => sum + t.capacity, 0);

  return (
    <Link
      href={`/events/${event.id}`}
      className="group flex flex-col overflow-hidden rounded-3xl bg-white shadow-[0_2px_0_var(--color-line)] transition duration-300 hover:-translate-y-1.5 hover:shadow-[0_24px_48px_-24px_rgb(23_11_46/0.45)]"
    >
      <div className="relative">
        <Photo src={event.image} alt={event.title} className="aspect-[4/3] [&>img]:transition [&>img]:duration-700 group-hover:[&>img]:scale-105" />
        <span className="badge absolute right-3 top-3 bg-ink/80 text-white backdrop-blur">{CATEGORIES[event.category].label}</span>
        {left === 0 ? (
          <span className="badge absolute left-3 top-3 bg-white text-ink">تکمیل ظرفیت</span>
        ) : (
          left / capacity < 0.15 && <span className="badge absolute left-3 top-3 bg-accent text-ink">رو به اتمام</span>
        )}
        <div className="absolute bottom-3 right-3 min-w-16 rounded-2xl bg-white px-3 py-1 text-center leading-tight">
          <b className="block font-display text-2xl text-brand">{formatDay(event.startsAt)}</b>
          <span className="text-xs font-bold">{formatMonth(event.startsAt)}</span>
        </div>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-display text-xl">{event.title}</h3>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-mute">
          <MapPin size={15} className="shrink-0" />
          <span className="truncate">
            {event.city} · {event.venue}
          </span>
        </p>
        <p className="mt-0.5 text-xs text-mute">ساعت {formatTime(event.startsAt)} به وقت تهران</p>
      </div>
      <div className="perforation flex items-center justify-between gap-3 px-5 py-4">
        <div className="leading-tight">
          <span className="block text-xs text-mute">{left ? `${faNum(left)} صندلی خالی` : "فروخته شد"}</span>
          <b className="text-sm">از {toman(lowestPrice(event))}</b>
        </div>
        <span className="btn btn-sm btn-dark group-hover:bg-brand">{left ? "خرید بلیت" : "مشاهده"}</span>
      </div>
    </Link>
  );
}
