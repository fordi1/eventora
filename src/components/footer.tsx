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
    </footer>
  );
}
