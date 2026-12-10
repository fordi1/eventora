import { Check } from "lucide-react";
import { faNum } from "@/lib/format";

const STEPS = ["انتخاب بلیت", "تأیید سفارش", "پرداخت", "دریافت بلیت"];

export function Steps({ current }: { current: number }) {
  return (
    <ol className="no-print flex items-center gap-2 text-xs font-bold" aria-label="مراحل خرید">
      {STEPS.map((label, i) => (
        <li key={label} className="flex flex-1 items-center gap-2 last:flex-none" aria-current={i === current ? "step" : undefined}>
          <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full ${i < current ? "bg-mint text-white" : i === current ? "bg-brand text-white" : "bg-line text-mute"}`}>
            {i < current ? <Check size={14} /> : faNum(i + 1)}
          </span>
          <span className={`whitespace-nowrap ${i === current ? "" : "hidden text-mute sm:inline"}`}>{label}</span>
          {i < STEPS.length - 1 && <span className="h-0.5 flex-1 rounded bg-line" />}
        </li>
      ))}
    </ol>
  );
}
