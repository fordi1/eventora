"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LayoutDashboard, LogOut, Menu, Ticket, UserRound, X } from "lucide-react";
import { useEffect, useState } from "react";
import { getApi } from "@/lib/data";
import { useApp } from "./providers";

export function Logo() {
  return (
    <Link href="/" className="flex shrink-0 items-center gap-2" aria-label="ایونتورا، صفحه اصلی">
      <span className="grid h-9 w-9 -rotate-6 place-items-center rounded-xl bg-brand text-white">
        <Ticket size={20} />
      </span>
      <span className="font-display text-2xl leading-none">ایونتورا</span>
    </Link>
  );
}

const NAV = [
  { href: "/events", label: "همه رویدادها" },
  { href: "/events?category=concert", label: "کنسرت‌ها" },
  { href: "/events?category=festival", label: "فستیوال‌ها" },
  { href: "/events?category=sport", label: "ورزشی" },
];

export function Header() {
  const { user, refreshUser, notify } = useApp();
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [pathname]);

  async function logout() {
    await getApi().logout();
    await refreshUser();
    setOpen(false);
    notify("از حساب خود خارج شدید.");
    router.push("/");
  }

  const account = user && (
    <>
      {user.role === "admin" && (
        <Link href="/admin" className="btn btn-sm btn-dark">
          <LayoutDashboard size={16} /> پنل مدیریت
        </Link>
      )}
      <Link href="/account" className="btn btn-sm btn-ghost">
        <UserRound size={16} /> {user.fullName.split(" ")[0]}
      </Link>
      <button onClick={logout} className="btn btn-sm btn-ghost">
        <LogOut size={16} /> خروج
      </button>
    </>
  );

  const guest = user === null && (
    <>
      <Link href="/login" className="btn btn-sm btn-ghost">
        ورود
      </Link>
      <Link href="/register" className="btn btn-sm btn-primary">
        ثبت‌نام
      </Link>
    </>
  );

  return (
    <header className="no-print sticky top-0 z-50 border-b border-line bg-paper/90 backdrop-blur-md">
      <div className="shell flex h-16 items-center justify-between gap-4">
        <div className="flex items-center gap-8">
          <Logo />
          <nav className="hidden gap-6 text-sm font-semibold lg:flex">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className="transition hover:text-brand">
                {n.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="hidden items-center gap-2 md:flex">
          {account}
          {guest}
        </div>
        <button className="grid h-11 w-11 place-items-center rounded-full border border-line bg-white md:hidden" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="منو">
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>
      {open && (
        <div className="border-t border-line bg-paper md:hidden">
          <nav className="shell flex flex-col py-3 font-semibold">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} onClick={() => setOpen(false)} className="py-2.5">
                {n.label}
              </Link>
            ))}
            <div className="mt-2 flex flex-wrap items-stretch gap-2 [&>*]:flex-1">
              {account}
              {guest}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
