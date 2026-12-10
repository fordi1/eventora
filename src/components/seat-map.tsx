"use client";

import { faNum, toman } from "@/lib/format";
import { remaining, SEATS_PER_ROW, seatPosition } from "@/lib/logic";
import type { TicketTier } from "@/lib/types";

/** Section colors, from the closest (most expensive) to the farthest. */
export const SECTION_COLORS = ["#9d6bff", "#2f9be8", "#17a673", "#e0569b"];

/** The hall seen from above: the stage, then sections ordered by price. */
export function HallOverview({
  tiers,
  activeId,
  counts,
  stageLabel,
  onPick,
}: {
  tiers: TicketTier[];
  activeId: string;
  counts: Record<string, number>;
  stageLabel: string;
  onPick: (id: string) => void;
}) {
  return (
    <div className="rounded-3xl bg-ink p-4 text-white sm:p-6">
      <div className="mx-auto w-3/4 rounded-b-[100%] bg-gradient-to-b from-brand to-brand-dark pb-5 pt-2 text-center font-display text-xl shadow-[0_14px_40px_-6px_rgb(157_107_255/0.75)]">
        {stageLabel}
      </div>
      <div className="mt-6 flex flex-col items-center gap-2">
        {tiers.map((t, i) => {
          const left = remaining(t);
          const color = SECTION_COLORS[i % SECTION_COLORS.length];
          const active = t.id === activeId;
          return (
            <button
              key={t.id}
              type="button"
              aria-pressed={active}
              onClick={() => onPick(t.id)}
              className="flex min-h-14 flex-wrap items-center justify-between gap-x-3 rounded-b-[2rem] rounded-t-xl border-2 px-4 py-2 text-right transition hover:brightness-125"
              style={{
                width: `${Math.min(100, 66 + (i * 34) / Math.max(1, tiers.length - 1))}%`,
                borderColor: color,
                background: active ? `${color}55` : `${color}1f`,
              }}
            >
              <b className="flex items-center gap-2 text-sm">
                <span className="h-3 w-3 rounded-full" style={{ background: color }} />
                {t.name}
                {counts[t.id] ? <span className="badge bg-white text-ink">{faNum(counts[t.id])}</span> : null}
              </b>
              <span className="text-xs text-white/75">
                {toman(t.price)} · {left ? `${faNum(left)} جای خالی` : "تکمیل"}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Every seat of one section. */
export function SeatGrid({
  tier,
  color,
  selected,
  onToggle,
}: {
  tier: TicketTier;
  color: string;
  selected: number[];
  onToggle: (seat: number) => void;
}) {
  const taken = new Set(tier.taken);
  const chosen = new Set(selected);
  const rows = Math.ceil(tier.capacity / SEATS_PER_ROW);

  return (
    <div>
      <div className="max-h-[26rem] overflow-auto pb-2">
        <div className="mx-auto flex w-max flex-col gap-1.5 px-1 py-1" role="group" aria-label={`صندلی‌های ${tier.name}`}>
          {Array.from({ length: rows }, (_, r) => (
            <div key={r} className="flex items-center gap-[3px] sm:gap-1.5">
              <span className="w-6 shrink-0 text-center text-[11px] text-mute" aria-hidden>{faNum(r + 1)}</span>
              {Array.from({ length: SEATS_PER_ROW }, (_, c) => {
                const n = r * SEATS_PER_ROW + c + 1;
                const aisle = c === SEATS_PER_ROW / 2 ? "ms-2 sm:ms-5" : "";
                if (n > tier.capacity) return <span key={n} className={`h-6 w-6 sm:h-8 sm:w-8 ${aisle}`} />;
                const isTaken = taken.has(n);
                const isChosen = chosen.has(n);
                const { row, seat } = seatPosition(n);
                return (
                  <button
                    key={n}
                    type="button"
                    disabled={isTaken}
                    aria-pressed={isChosen}
                    aria-label={`ردیف ${faNum(row)} صندلی ${faNum(seat)}${isTaken ? "، فروخته شده" : ""}`}
                    onClick={() => onToggle(n)}
                    className={`h-6 w-6 shrink-0 rounded-b-md rounded-t-xl border-2 text-[10px] font-bold leading-none transition sm:h-8 sm:w-8 sm:text-xs ${aisle} ${
                      isTaken
                        ? "border-stone-300 bg-stone-300 text-stone-400"
                        : isChosen
                          ? "scale-110 border-accent-dark bg-accent text-ink shadow-lg"
                          : "bg-white hover:scale-110"
                    }`}
                    style={!isTaken && !isChosen ? { borderColor: color } : undefined}
                  >
                    {isTaken ? "×" : faNum(seat)}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
      <ul className="mt-3 flex flex-wrap justify-center gap-4 text-xs">
        <li className="flex items-center gap-1.5"><span className="h-4 w-4 rounded border-2 bg-white" style={{ borderColor: color }} /> خالی</li>
        <li className="flex items-center gap-1.5"><span className="h-4 w-4 rounded bg-accent" /> انتخاب شما</li>
        <li className="flex items-center gap-1.5"><span className="h-4 w-4 rounded bg-stone-300" /> فروخته شده</li>
      </ul>
    </div>
  );
}
