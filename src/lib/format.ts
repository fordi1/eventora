import type { BookingStatus, Category, EventItem, TicketStatus } from "./types";
import { PHOTOS } from "./data/seed";
import { remaining } from "./logic";

const TZ = "Asia/Tehran";

export const faNum = (n: number) => n.toLocaleString("fa-IR");
export const toman = (n: number) => (n === 0 ? "رایگان" : `${faNum(n)} تومان`);

const fmt = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("fa-IR-u-ca-persian", { timeZone: TZ, ...options });

const dateParts = fmt({ weekday: "long", day: "numeric", month: "long", year: "numeric" });

/** Browsers order Persian date parts differently, so we assemble them ourselves. */
function parts(iso: string) {
  const found = Object.fromEntries(dateParts.formatToParts(new Date(iso)).map((p) => [p.type, p.value]));
  return found as Record<"weekday" | "day" | "month" | "year", string>;
}

const time = fmt({ hour: "2-digit", minute: "2-digit" });
const day = fmt({ day: "numeric" });
const month = fmt({ month: "long" });

export function formatLongDate(iso: string) {
  const p = parts(iso);
  return `${p.weekday} ${p.day} ${p.month} ${p.year}`;
}
export function formatDate(iso: string) {
  const p = parts(iso);
  return `${p.day} ${p.month} ${p.year}`;
}
export const formatTime = (iso: string) => time.format(new Date(iso));
export const formatDay = (iso: string) => day.format(new Date(iso));
export const formatMonth = (iso: string) => month.format(new Date(iso));

export const CATEGORIES: Record<Category, { label: string; image: string }> = {
  concert: { label: "کنسرت", image: PHOTOS.coldplayMexico },
  festival: { label: "فستیوال", image: PHOTOS.tomorrowland },
  classical: { label: "کلاسیک و سنتی", image: PHOTOS.zimmer },
  theatre: { label: "تئاتر", image: PHOTOS.theatre },
  sport: { label: "ورزشی", image: PHOTOS.azadi },
  conference: { label: "همایش", image: PHOTOS.milad },
};

export const BOOKING_STATUS: Record<BookingStatus, { label: string; className: string }> = {
  paid: { label: "پرداخت شده", className: "bg-emerald-100 text-emerald-800" },
  pending: { label: "در انتظار پرداخت", className: "bg-amber-100 text-amber-800" },
  failed: { label: "پرداخت ناموفق", className: "bg-red-100 text-red-700" },
  cancelled: { label: "لغو شده", className: "bg-stone-200 text-stone-700" },
};

export const TICKET_STATUS: Record<TicketStatus, { label: string; className: string }> = {
  valid: { label: "معتبر", className: "bg-emerald-100 text-emerald-800" },
  used: { label: "استفاده شده", className: "bg-stone-200 text-stone-700" },
  void: { label: "باطل شده", className: "bg-red-100 text-red-700" },
};

export const lowestPrice = (event: EventItem) => Math.min(...event.tiers.map((t) => t.price));
export const seatsLeft = (event: EventItem) => event.tiers.reduce((sum, t) => sum + remaining(t), 0);
