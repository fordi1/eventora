import { CreditCard, ShieldCheck } from "lucide-react";
import Link from "next/link";

export function Footer() {
  return (
    <footer className="no-print mt-24 bg-ink text-white/70">
      <div className="shell grid gap-10 py-14 text-sm sm:grid-cols-2 lg:grid-cols-4">
        <div className="sm:col-span-2">
          <b className="font-display text-3xl text-white">ایونتورا</b>
          <p className="mt-3 max-w-md">
            بلیت کنسرت، فستیوال، مسابقه و همایش؛ در چند دقیقه بخرید و با کد QR وارد شوید.
          </p>
        </div>
        <div className="flex flex-col gap-2">
          <b className="text-white">گشت‌وگذار</b>
          <Link href="/events" className="hover:text-white">همه رویدادها</Link>
          <Link href="/account" className="hover:text-white">بلیت‌های من</Link>
          <Link href="/verify" className="hover:text-white">اسکن بلیت (QR)</Link>
        </div>
        <div className="flex flex-col gap-2">
          <b className="text-white">درباره</b>
          <Link href="/admin/login" className="hover:text-white">ورود مدیر</Link>
        </div>
      </div>

      {/* Placeholders only: our own artwork, not the official eNamad seal or a bank logo.
          Replace them with the real badges once the site is licensed. */}
      <div className="border-t border-white/10 py-8">
        <ul className="shell flex flex-wrap items-stretch justify-center gap-4">
          {[
            { icon: ShieldCheck, label: "اینماد", color: "text-brand" },
            { icon: CreditCard, label: "درگاه پرداخت", color: "text-mint" },
          ].map((badge) => (
            <li key={badge.label} className="flex w-32 flex-col items-center gap-2 text-center">
              <span className="grid h-28 w-full place-items-center content-center gap-1 rounded-2xl bg-white px-2 text-ink">
                <badge.icon size={44} strokeWidth={1.6} className={badge.color} />
                <b className="font-display text-base">{badge.label}</b>
              </span>
              <span className="text-xs font-bold text-accent">آزمایشی</span>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
