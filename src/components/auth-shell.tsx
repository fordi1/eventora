import { PHOTOS } from "@/lib/data/seed";
import { Photo } from "./ui";

export function AuthShell({ title, subtitle, children, photo = PHOTOS.dragons }: { title: string; subtitle: string; children: React.ReactNode; photo?: string }) {
  return (
    <div className="shell py-8">
      <div className="card mx-auto grid max-w-5xl overflow-hidden lg:grid-cols-2">
        <div className="p-6 sm:p-10">
          <h1 className="heading">{title}</h1>
          <p className="mt-1 text-sm text-mute">{subtitle}</p>
          {children}
        </div>
        <div className="relative hidden min-h-[34rem] lg:block">
          <Photo src={photo} alt="" eager className="absolute inset-0" />
          <div className="absolute inset-0 bg-gradient-to-t from-ink via-transparent to-transparent" />
          <p className="absolute inset-x-8 bottom-8 font-display text-3xl text-white">بهترین خاطره‌ها بلیت دارند.</p>
        </div>
      </div>
    </div>
  );
}

/** Only allow redirects to pages inside this site. */
export const safeNext = (next: string | null, fallback: string) =>
  next && next.startsWith("/") && !next.startsWith("//") && !next.includes("\\") ? next : fallback;
