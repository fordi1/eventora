# Eventora — ایونتورا

سایت فارسی و راست‌چین خرید آنلاین بلیت کنسرت و رویداد.

A Persian (RTL) event ticket booking website built with Next.js, TypeScript, Tailwind CSS and Supabase.

## سایت آنلاین

**<https://eventora-fordi.vercel.app>**

نسخه‌ی آنلاین به Supabase وصل است: هر کسی می‌تواند ثبت‌نام کند و بلیت (با پرداخت آزمایشی) بخرد، و حساب‌ها و بلیت‌ها در پایگاه داده ذخیره می‌شوند. پنل مدیریت در `/admin/login` است و فقط با حسابی باز می‌شود که نقش آن `admin` باشد. حساب‌های آزمایشیِ پایین روی سایت آنلاین کار **نمی‌کنند**.

## چطور اجرا کنیم

پیش‌نیاز: [Node.js](https://nodejs.org) نسخه‌ی ۲۰٫۹ یا بالاتر.

```bash
git clone https://github.com/fordi1/eventora.git
cd eventora
npm install
npm run dev
```

سپس <http://localhost:3000> را باز کنید. بدون هیچ تنظیمی در **حالت دمو** اجرا می‌شود (داده‌ها در مرورگر ذخیره می‌شوند).

### حساب‌های آزمایشی

فقط در حالت دمو (اجرای محلی بدون فایل `.env.local`):

| نقش | ایمیل | رمز | صفحه ورود |
|---|---|---|---|
| کاربر | `demo@eventora.ir` | `Demo@1234` | `/login` |
| مدیر | `admin@eventora.ir` | `Admin@1234` | `/admin/login` |

برای برگشتن داده‌های دمو به حالت اول، Local Storage مرورگر را برای این سایت پاک کنید.

### دستورها

| دستور | کار |
|---|---|
| `npm run dev` | اجرای برنامه برای توسعه |
| `npm run build` | ساخت نسخه‌ی نهایی |
| `npm start` | اجرای نسخه‌ی نهایی (بعد از build) |
| `npm test` | تست‌های خودکار |
| `npm run typecheck` | بررسی خطاهای TypeScript |
| `npm run seed:sql` | ساخت دوباره‌ی `supabase/seed.sql` از رویدادهای دمو |

## ساختار پوشه‌ها

```
.
├── src/
│   ├── app/                 صفحه‌ها (هر پوشه یک آدرس است)
│   │   ├── page.tsx         صفحه‌ی اصلی
│   │   ├── events/          لیست رویدادها، جزئیات و انتخاب صندلی
│   │   ├── checkout/        تأیید سفارش
│   │   ├── pay/             درگاه پرداخت آزمایشی
│   │   ├── result/          نتیجه‌ی پرداخت
│   │   ├── tickets/         بلیت دیجیتال (QR، PDF، چاپ)
│   │   ├── verify/          اسکن و بررسی بلیت
│   │   ├── account/         حساب کاربر
│   │   ├── admin/           پنل مدیریت
│   │   ├── login/           ورود
│   │   ├── register/        ثبت‌نام
│   │   ├── layout.tsx       قالب مشترک همه‌ی صفحه‌ها
│   │   └── globals.css      رنگ‌ها و استایل‌های عمومی
│   ├── components/          اجزای قابل استفاده‌ی دوباره
│   │   └── admin/           تب‌های پنل مدیریت
│   └── lib/
│       ├── logic.ts         قوانین برنامه (قیمت، صندلی، اعتبارسنجی)
│       ├── types.ts         نوع داده‌ها
│       ├── format.ts        تاریخ شمسی و عدد فارسی
│       ├── payment.ts       درگاه پرداخت (درگاه واقعی اینجا وصل می‌شود)
│       ├── pdf.ts           ساخت PDF بلیت
│       └── data/
│           ├── api.ts       قرارداد مشترک داده
│           ├── demo.ts      حالت دمو (ذخیره در مرورگر)
│           ├── supabase.ts  حالت Supabase
│           └── seed.ts      رویدادهای نمونه
├── supabase/                ساختار پایگاه داده و داده‌ی نمونه
├── tests/                   تست‌های خودکار
├── scripts/                 ابزار ساخت seed.sql
└── docs/                    ارائه‌ی پروژه و منابع عکس‌ها
```

## Features

- Home page with search, categories, featured events; filters and sorting
- Seat selection on a hall map, checkout, simulated payment (success / failure / retry)
- Unique digital ticket with QR code, PDF download and print
- QR scanning by camera or from a picture; admins can check a ticket in at the door
- Registration, login, profile, tickets, booking history
- Star reviews and satisfaction survey (NPS)
- Admin dashboard: events and ticket tiers, bookings, tickets, users, reviews, surveys

The camera scanner on `/verify` only works on `localhost` or over HTTPS.

## Supabase setup (optional)

1. Create a project at <https://supabase.com>.
2. In **SQL Editor**, run `supabase/schema.sql`, then `supabase/seed.sql`.
3. Copy `.env.example` to `.env.local` and fill in the project URL and the anon (publishable) key.
4. For an easy demo, turn off **Authentication → Sign In / Providers → Email → Confirm email**.
5. Restart `npm run dev`, register an account on the site, then make it an admin in the SQL Editor:

```sql
update public.profiles set role = 'admin' where email = 'you@example.com';
```

Never put the `service_role` key in a `NEXT_PUBLIC_` variable.

### Forgotten password

The site has no "forgot password" page yet. The project owner can set a new password in the
SQL Editor (replace both placeholders):

```sql
update auth.users
set encrypted_password = extensions.crypt('NEW_PASSWORD', extensions.gen_salt('bf'))
where email = 'you@example.com';
```

### Paused project

Free Supabase projects are paused after about a week without activity. If the site shows no
events, open the Supabase dashboard and restore the project.

## Deploy to Vercel

1. Import the repository at <https://vercel.com/new>.
2. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` (or neither, for demo mode) and deploy.
3. Every push to `main` deploys automatically. After changing environment variables, redeploy.

## Security

- **Demo mode is not secure.** Everything lives in the visitor's browser and can be edited there.
- **Supabase mode** enforces roles with Row Level Security: users read only their own bookings and
  tickets, cannot change their role, and cannot set prices.
- The payment is **simulated**: the buyer chooses the result. Before accepting real money, verify
  payments on a server and revoke `pay_booking` from browser roles (see `src/lib/payment.ts`).

## Photos

Real photos from Wikimedia Commons under free licenses. Authors are listed in
[docs/PHOTO-CREDITS.md](docs/PHOTO-CREDITS.md).
