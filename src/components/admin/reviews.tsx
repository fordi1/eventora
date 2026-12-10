"use client";

import { getApi } from "@/lib/data";
import { faNum, formatDate } from "@/lib/format";
import { useData } from "../providers";
import { Loading, Stars } from "../ui";
import { ConfirmButton, useAction } from "./shared";

export function AdminReviews() {
  const data = useData(async () => {
    const api = getApi();
    const [reviews, surveys, events, users] = await Promise.all([api.listReviews(), api.listSurveys(), api.listEvents(), api.listUsers()]);
    return { reviews, surveys, events, users };
  }, []);
  const run = useAction(data.reload);

  if (!data.data) return data.error ? <p className="text-red-700">{data.error}</p> : <Loading />;
  const { reviews, surveys, events, users } = data.data;

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1.3fr_1fr]">
      <section>
        <h2 className="font-display text-xl">نظرها ({faNum(reviews.length)})</h2>
        <ul className="mt-3 space-y-3">
          {reviews.map((r) => (
            <li key={r.id} className={`card p-4 ${r.status === "hidden" ? "opacity-60" : ""}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <b className="text-sm">{r.userName}</b>
                <Stars value={r.rating} size={14} />
              </div>
              <p className="text-xs text-mute">{events.find((e) => e.id === r.eventId)?.title} · {formatDate(r.createdAt)}</p>
              <p className="mt-2 text-sm">{r.comment}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  className="btn btn-sm btn-ghost"
                  onClick={() => run(() => getApi().setReviewStatus(r.id, r.status === "visible" ? "hidden" : "visible"), "وضعیت نظر تغییر کرد.")}
                >
                  {r.status === "visible" ? "پنهان کردن" : "نمایش دوباره"}
                </button>
                <ConfirmButton label="حذف" onConfirm={() => run(() => getApi().deleteReview(r.id), "نظر حذف شد.")} />
              </div>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h2 className="font-display text-xl">پاسخ‌های نظرسنجی ({faNum(surveys.length)})</h2>
        <ul className="mt-3 space-y-3">
          {surveys.map((s) => (
            <li key={s.id} className="card p-4 text-sm">
              <b>{users.find((u) => u.id === s.userId)?.fullName ?? "کاربر حذف‌شده"}</b>
              <p className="text-xs text-mute">
                رضایت {faNum(s.satisfaction)}/۵ · سهولت {faNum(s.ease)}/۵ · توصیه {faNum(s.recommend)}/۱۰ · {formatDate(s.createdAt)}
              </p>
              {s.comment && <p className="mt-2">{s.comment}</p>}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
