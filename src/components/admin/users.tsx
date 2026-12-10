"use client";

import { useState } from "react";
import { getApi } from "@/lib/data";
import { formatDate } from "@/lib/format";
import { useApp, useData } from "../providers";
import { Loading } from "../ui";
import { ConfirmButton, matches, SearchBox, useAction } from "./shared";

export function AdminUsers() {
  const { user: me } = useApp();
  const users = useData(() => getApi().listUsers(), []);
  const run = useAction(users.reload);
  const [query, setQuery] = useState("");

  if (!users.data) return users.error ? <p className="text-red-700">{users.error}</p> : <Loading />;
  const list = users.data.filter((u) => matches(query, u.fullName, u.email, u.phone));

  return (
    <div>
      <div className="flex"><SearchBox value={query} onChange={setQuery} placeholder="نام، ایمیل یا موبایل" /></div>
      <ul className="mt-4 space-y-3">
        {list.map((u) => (
          <li key={u.id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="min-w-0">
              <b>{u.fullName}</b>
              {u.role === "admin" && <span className="badge ms-2 bg-brand text-white">مدیر</span>}
              {u.blocked && <span className="badge ms-2 bg-red-100 text-red-700">مسدود</span>}
              <p className="break-all text-xs text-mute"><bdi dir="ltr">{u.email} · {u.phone}</bdi></p>
              <p className="text-xs text-mute">{u.city && `${u.city} · `}عضویت {formatDate(u.createdAt)}</p>
            </div>
            {u.id === me?.id ? (
              <span className="text-xs text-mute">حساب شما</span>
            ) : (
              <div className="flex flex-wrap gap-2">
                <ConfirmButton
                  label={u.role === "admin" ? "لغو دسترسی مدیر" : "مدیر کردن"}
                  className="btn-ghost"
                  onConfirm={() => run(() => getApi().setUserRole(u.id, u.role === "admin" ? "user" : "admin"), "نقش کاربر تغییر کرد.")}
                />
                <button
                  className="btn btn-sm btn-ghost"
                  onClick={() => run(() => getApi().setUserBlocked(u.id, !u.blocked), u.blocked ? "کاربر آزاد شد." : "کاربر مسدود شد.")}
                >
                  {u.blocked ? "رفع مسدودی" : "مسدود کردن"}
                </button>
                <ConfirmButton label="حذف" onConfirm={() => run(() => getApi().deleteUser(u.id), "کاربر حذف شد.")} />
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
