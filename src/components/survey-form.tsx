"use client";

import { useState } from "react";
import { getApi } from "@/lib/data";
import { faNum } from "@/lib/format";
import { errorMessage, useApp } from "./providers";
import { StarInput } from "./ui";

export function SurveyForm({ bookingId }: { bookingId: string }) {
  const { notify } = useApp();
  const [satisfaction, setSatisfaction] = useState(0);
  const [ease, setEase] = useState(0);
  const [recommend, setRecommend] = useState<number | null>(null);
  const [comment, setComment] = useState("");
  const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    try {
      await getApi().submitSurvey({ bookingId, satisfaction, ease, recommend: recommend!, comment: comment.trim() });
      setDone(true);
    } catch (err) {
      notify(errorMessage(err), "error");
    }
  }

  if (done) return <p className="card mt-8 p-6 text-center font-bold text-mint">ممنون که نظرت را گفتی! 🎉</p>;

  return (
    <form onSubmit={submit} className="card mt-8 p-6">
      <h2 className="font-display text-2xl">نظرسنجی ۳۰ ثانیه‌ای</h2>
      <p className="mt-4 text-sm font-bold">از خرید خود چقدر راضی بودید؟</p>
      <StarInput value={satisfaction} onChange={setSatisfaction} label="رضایت کلی" />
      <p className="mt-3 text-sm font-bold">فرایند خرید چقدر آسان بود؟</p>
      <StarInput value={ease} onChange={setEase} label="سهولت خرید" />
      <p className="mt-3 text-sm font-bold">چقدر احتمال دارد ایونتورا را به دوستان‌تان پیشنهاد دهید؟ (۰ تا ۱۰)</p>
      <div role="radiogroup" aria-label="احتمال پیشنهاد" className="mt-2 grid grid-cols-6 gap-1.5 sm:grid-cols-11">
        {Array.from({ length: 11 }, (_, i) => (
          <button
            key={i}
            type="button"
            role="radio"
            aria-checked={recommend === i}
            onClick={() => setRecommend(i)}
            className={`h-11 rounded-xl border text-sm font-bold ${recommend === i ? "border-brand bg-brand text-white" : "border-line"}`}
          >
            {faNum(i)}
          </button>
        ))}
      </div>
      <label className="field mt-4">
        پیشنهاد شما (اختیاری)
        <textarea value={comment} onChange={(e) => setComment(e.target.value)} maxLength={600} rows={2} className="input py-2.5" />
      </label>
      <button disabled={!satisfaction || !ease || recommend === null} className="btn btn-dark mt-4">ارسال</button>
    </form>
  );
}
