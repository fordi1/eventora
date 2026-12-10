"use client";

import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { PHOTOS } from "@/lib/data/seed";
import { CATEGORIES, faNum, formatLongDate, formatTime } from "@/lib/format";
import { toEnglishDigits } from "@/lib/logic";
import type { Category, EventItem, TicketTier } from "@/lib/types";
import { Photo } from "../ui";

const emptyTier = (): TicketTier => ({ id: "", name: "", perks: "", price: 500_000, capacity: 96, sold: 0, taken: [] });

export const emptyEvent = (): EventItem => ({
  id: "",
  title: "",
  artist: "",
  category: "concert",
  city: "تهران",
  venue: "",
  address: "",
  startsAt: "",
  image: PHOTOS.crowd,
  imageCredit: "",
  description: "",
  featured: false,
  status: "published",
  tiers: [emptyTier()],
});

/** ISO string -> value of <input type="datetime-local"> in the browser's time zone. */
function toLocalInput(iso: string) {
  if (!iso) return "";
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

const toNumber = (v: string) => Number(toEnglishDigits(v).replace(/\D/g, "")) || 0;

export function EventForm({ initial, onSave, onCancel }: { initial: EventItem; onSave: (e: EventItem) => void; onCancel: () => void }) {
  const [form, setForm] = useState(initial);
  const set = <K extends keyof EventItem>(key: K, value: EventItem[K]) => setForm((f) => ({ ...f, [key]: value }));
  const setTier = (index: number, patch: Partial<TicketTier>) =>
    set("tiers", form.tiers.map((t, i) => (i === index ? { ...t, ...patch } : t)));

  const text = (key: "title" | "artist" | "city" | "venue" | "address", label: string, required = true) => (
    <label className="field">
      {label}
      <input required={required} value={form[key]} onChange={(e) => set(key, e.target.value)} className="input" />
    </label>
  );

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSave(form);
      }}
      className="card space-y-6 p-5 sm:p-7"
    >
      <h2 className="font-display text-2xl">{initial.id ? "ویرایش رویداد" : "رویداد جدید"}</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        {text("title", "عنوان رویداد")}
        {text("artist", "هنرمند / برگزارکننده")}
        <label className="field">
          دسته‌بندی
          <select value={form.category} onChange={(e) => set("category", e.target.value as Category)} className="input">
            {Object.entries(CATEGORIES).map(([k, c]) => (
              <option key={k} value={k}>{c.label}</option>
            ))}
          </select>
        </label>
        <label className="field">
          تاریخ و ساعت (میلادی)
          <input
            required
            type="datetime-local"
            dir="ltr"
            value={toLocalInput(form.startsAt)}
            onChange={(e) => set("startsAt", e.target.value ? new Date(e.target.value).toISOString() : "")}
            className="input"
          />
          {form.startsAt && <span className="mt-1 block text-xs text-mute">{formatLongDate(form.startsAt)}، {formatTime(form.startsAt)}</span>}
        </label>
        {text("city", "شهر")}
        {text("venue", "سالن / محل")}
      </div>
      {text("address", "نشانی")}
      <label className="field">
        توضیحات
        <textarea required rows={3} value={form.description} onChange={(e) => set("description", e.target.value)} className="input py-2.5" />
      </label>

      <div className="grid items-end gap-4 sm:grid-cols-[1fr_10rem]">
        <label className="field">
          نشانی عکس (URL)
          <input required type="url" dir="ltr" value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value, imageCredit: "" })} className="input" />
        </label>
        <Photo src={form.image} alt="پیش‌نمایش" className="h-24 rounded-2xl" />
      </div>

      <fieldset>
        <legend className="font-display text-xl">انواع بلیت</legend>
        <div className="mt-3 space-y-3">
          {form.tiers.map((t, i) => (
            <div key={t.id || i} className="grid grid-cols-2 gap-3 rounded-2xl bg-paper p-4 lg:grid-cols-[1fr_1.4fr_9rem_7rem_auto]">
              <label className="field">نام<input required value={t.name} onChange={(e) => setTier(i, { name: e.target.value })} className="input" /></label>
              <label className="field">امکانات<input value={t.perks} onChange={(e) => setTier(i, { perks: e.target.value })} className="input" /></label>
              <label className="field">قیمت (تومان)<input inputMode="numeric" dir="ltr" value={t.price} onChange={(e) => setTier(i, { price: toNumber(e.target.value) })} className="input" /></label>
              <label className="field">ظرفیت<input inputMode="numeric" dir="ltr" value={t.capacity} onChange={(e) => setTier(i, { capacity: toNumber(e.target.value) })} className="input" /></label>
              <div className="col-span-2 flex items-end justify-between gap-2 lg:col-span-1">
                <span className="pb-3 text-xs text-mute lg:hidden">فروخته‌شده: {faNum(t.sold)}</span>
                <button
                  type="button"
                  aria-label="حذف نوع بلیت"
                  disabled={form.tiers.length === 1 || t.sold > 0}
                  title={t.sold > 0 ? "این بلیت فروش داشته است" : "حذف"}
                  onClick={() => set("tiers", form.tiers.filter((_, j) => j !== i))}
                  className="btn btn-danger"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
        <button type="button" onClick={() => set("tiers", [...form.tiers, emptyTier()])} className="btn btn-ghost btn-sm mt-3">
          <Plus size={16} /> افزودن نوع بلیت
        </button>
      </fieldset>

      <div className="flex flex-wrap gap-6 text-sm font-bold">
        <label className="flex min-h-11 items-center gap-2">
          <input type="checkbox" checked={form.featured} onChange={(e) => set("featured", e.target.checked)} className="h-5 w-5 accent-brand" />
          نمایش در برگزیده‌ها
        </label>
        <label className="flex min-h-11 items-center gap-2">
          <input type="checkbox" checked={form.status === "published"} onChange={(e) => set("status", e.target.checked ? "published" : "draft")} className="h-5 w-5 accent-brand" />
          منتشر شده
        </label>
      </div>

      <div className="flex flex-wrap items-stretch gap-3">
        <button className="btn btn-primary">ذخیره رویداد</button>
        <button type="button" onClick={onCancel} className="btn btn-ghost">انصراف</button>
      </div>
    </form>
  );
}
