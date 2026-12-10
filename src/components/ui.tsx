"use client";

import Link from "next/link";
import { Loader2, Star } from "lucide-react";
import { useState } from "react";
import { faNum } from "@/lib/format";

/** Remote photo with a brand gradient behind it, so a slow or blocked image never leaves a hole. */
export function Photo({
  src,
  alt,
  className = "",
  eager = false,
  cors = false,
}: {
  src: string;
  alt: string;
  className?: string;
  eager?: boolean;
  /** Needed when the photo has to be drawn into a PDF. */
  cors?: boolean;
}) {
  const [failed, setFailed] = useState("");
  return (
    <span className={`block overflow-hidden bg-gradient-to-br from-brand via-ink-2 to-brand ${className}`}>
      {src && failed !== src && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={alt}
          loading={eager ? "eager" : "lazy"}
          crossOrigin={cors ? "anonymous" : undefined}
          onError={() => setFailed(src)}
          className="h-full w-full object-cover"
        />
      )}
    </span>
  );
}

export function Stars({ value, size = 16 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex gap-0.5" role="img" aria-label={`امتیاز ${faNum(Math.round(value * 10) / 10)} از ۵`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} size={size} className={i <= Math.round(value) ? "fill-accent text-accent" : "fill-stone-200 text-stone-200"} />
      ))}
    </span>
  );
}

export function StarInput({ value, onChange, label }: { value: number; onChange: (v: number) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex gap-1">
      {[1, 2, 3, 4, 5].map((i) => (
        <button
          key={i}
          type="button"
          role="radio"
          aria-checked={value === i}
          aria-label={`${faNum(i)} ستاره`}
          onClick={() => onChange(i)}
          className="grid h-11 w-11 place-items-center rounded-full transition hover:scale-110"
        >
          <Star size={28} className={i <= value ? "fill-accent text-accent" : "text-stone-300"} />
        </button>
      ))}
    </div>
  );
}

export function Loading() {
  return (
    <div className="grid min-h-[40vh] place-items-center text-mute" role="status">
      <Loader2 className="animate-spin" size={32} />
      <span className="sr-only">در حال بارگذاری</span>
    </div>
  );
}

export function Empty({ title, children, href, action }: { title: string; children?: React.ReactNode; href?: string; action?: string }) {
  return (
    <div className="card mx-auto max-w-xl px-6 py-12 text-center">
      <h2 className="font-display text-2xl">{title}</h2>
      {children && <p className="mt-2 text-sm text-mute">{children}</p>}
      {href && (
        <Link href={href} className="btn btn-primary mt-6">
          {action}
        </Link>
      )}
    </div>
  );
}
