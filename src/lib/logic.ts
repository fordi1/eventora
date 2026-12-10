// Pure business rules. No browser or database code here, so it is easy to test.
import type { BookingLine, RegisterInput, Selection, TicketTier } from "./types";

export const SERVICE_FEE_RATE = 0.05;
export const MAX_TICKETS_PER_ORDER = 8;
export const SEATS_PER_ROW = 12;

/** Each section numbers its seats 1..capacity, filled row by row. */
export const seatPosition = (n: number) => ({
  row: Math.floor((n - 1) / SEATS_PER_ROW) + 1,
  seat: ((n - 1) % SEATS_PER_ROW) + 1,
});

/** True when every chosen seat exists in the section, is listed once, and is still free. */
export function seatsAreFree(tier: TicketTier, seats: number[]): boolean {
  const taken = new Set(tier.taken);
  return (
    new Set(seats).size === seats.length &&
    seats.every((n) => Number.isInteger(n) && n >= 1 && n <= tier.capacity && !taken.has(n))
  );
}

/** Finds the ticket code inside a scanned QR link or typed text. */
export function parseTicketCode(text: string): string | null {
  return text.toUpperCase().match(/EVT-[A-Z0-9]{4}-[A-Z0-9]{4}/)?.[0] ?? null;
}

export const remaining = (tier: TicketTier) => Math.max(0, tier.capacity - tier.sold);

export interface Order {
  lines: BookingLine[];
  subtotal: number;
  fee: number;
  total: number;
  count: number;
}

/** Turns a selection into a priced order. Prices always come from the tiers, never from the caller. */
export function buildOrder(tiers: TicketTier[], selection: Selection): Order {
  const lines: BookingLine[] = [];
  for (const [tierId, seats] of Object.entries(selection)) {
    if (seats.length === 0) continue;
    const tier = tiers.find((t) => t.id === tierId);
    if (!tier) throw new Error("نوع بلیت انتخاب‌شده وجود ندارد.");
    if (!seatsAreFree(tier, seats)) throw new Error("صندلی انتخاب‌شده دیگر در دسترس نیست. دوباره انتخاب کنید.");
    const sorted = [...seats].sort((a, b) => a - b);
    lines.push({ tierId, tierName: tier.name, unitPrice: tier.price, quantity: sorted.length, seats: sorted });
  }
  const count = lines.reduce((sum, l) => sum + l.quantity, 0);
  if (count === 0) throw new Error("حداقل یک صندلی انتخاب کنید.");
  if (count > MAX_TICKETS_PER_ORDER) throw new Error("در هر سفارش حداکثر ۸ بلیت قابل خرید است.");
  const subtotal = lines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0);
  const fee = Math.round(subtotal * SERVICE_FEE_RATE);
  return { lines, subtotal, fee, total: subtotal + fee, count };
}

export function toEnglishDigits(value: string): string {
  return value
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660));
}

export type RegistrationErrors = Partial<Record<keyof RegisterInput, string>>;

export function validateRegistration(input: RegisterInput): RegistrationErrors {
  const errors: RegistrationErrors = {};
  if (input.fullName.trim().length < 3) errors.fullName = "نام و نام خانوادگی را کامل وارد کنید.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) errors.email = "ایمیل معتبر نیست.";
  if (!/^09\d{9}$/.test(toEnglishDigits(input.phone.trim())))
    errors.phone = "شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود.";
  if (input.password.length < 8) errors.password = "رمز عبور حداقل ۸ نویسه باشد.";
  return errors;
}

export function average(values: number[]): number {
  return values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;
}

/** Net Promoter Score: % of promoters (9-10) minus % of detractors (0-6). */
export function npsScore(scores: number[]): number {
  if (!scores.length) return 0;
  const promoters = scores.filter((s) => s >= 9).length;
  const detractors = scores.filter((s) => s <= 6).length;
  return Math.round(((promoters - detractors) / scores.length) * 100);
}

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function randomCode(prefix: string, length = 8): string {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  const body = Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("");
  return `${prefix}-${body.slice(0, 4)}-${body.slice(4)}`;
}
