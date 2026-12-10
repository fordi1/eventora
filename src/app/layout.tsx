import type { Metadata, Viewport } from "next";
import "@fontsource-variable/vazirmatn";
import "@fontsource/lalezar";
import "./globals.css";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { Providers } from "@/components/providers";

export const metadata: Metadata = {
  title: { default: "ایونتورا | خرید آنلاین بلیت کنسرت و رویداد", template: "%s | ایونتورا" },
  description: "خرید آنلاین بلیت کنسرت، فستیوال، مسابقه و همایش با بلیت دیجیتال QR.",
};

export const viewport: Viewport = { themeColor: "#170b2e" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl" data-scroll-behavior="smooth">
      <body>
        <Providers>
          <Header />
          <main className="min-h-[70vh]">{children}</main>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
