// DEMO mode: the whole database lives in the browser's localStorage.
// Role checks here show how the app behaves; real security comes from Supabase RLS (see supabase/schema.sql).
import { buildOrder, randomCode, seatPosition, seatsAreFree, toEnglishDigits, validateRegistration } from "@/lib/logic";
import type { Booking, EventItem, Review, Survey, Ticket, User } from "@/lib/types";
import type { Api, Scope } from "./api";
import { SEED_BOOKINGS, SEED_EVENTS, SEED_REVIEWS, SEED_SURVEYS, SEED_TICKETS, SEED_USERS, type StoredUser } from "./seed";

type KeyValueStore = Pick<Storage, "getItem" | "setItem" | "removeItem">;

interface Db {
  users: StoredUser[];
  events: EventItem[];
  bookings: Booking[];
  tickets: Ticket[];
  reviews: Review[];
  surveys: Survey[];
}

const DB_KEY = "eventora.db.v2";
const SESSION_KEY = "eventora.session.v1";

const seedDb = (): Db =>
  structuredClone({
    users: SEED_USERS,
    events: SEED_EVENTS,
    bookings: SEED_BOOKINGS,
    tickets: SEED_TICKETS,
    reviews: SEED_REVIEWS,
    surveys: SEED_SURVEYS,
  });

const newId = () => crypto.randomUUID();
const publicUser = ({ password: _password, ...user }: StoredUser): User => user;
const newestFirst = <T extends { createdAt: string }>(items: T[]) =>
  [...items].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

export function createDemoApi(storage: KeyValueStore): Api {
  function read(): Db {
    const raw = storage.getItem(DB_KEY);
    if (raw) {
      try {
        return JSON.parse(raw) as Db;
      } catch {
        // Corrupted storage: start again from the seed data.
      }
    }
    return seedDb();
  }

  function write(db: Db) {
    storage.setItem(DB_KEY, JSON.stringify(db));
  }

  function sessionUser(db: Db): StoredUser | null {
    const id = storage.getItem(SESSION_KEY);
    const user = db.users.find((u) => u.id === id);
    return user && !user.blocked ? user : null;
  }

  function requireUser(db: Db): StoredUser {
    const user = sessionUser(db);
    if (!user) throw new Error("برای ادامه ابتدا وارد حساب خود شوید.");
    return user;
  }

  function requireAdmin(db: Db): StoredUser {
    const user = requireUser(db);
    if (user.role !== "admin") throw new Error("این بخش فقط برای مدیر در دسترس است.");
    return user;
  }

  function find<T extends { id: string }>(items: T[], id: string, what: string): T {
    const item = items.find((x) => x.id === id);
    if (!item) throw new Error(`${what} پیدا نشد.`);
    return item;
  }

  function scoped<T extends { userId: string }>(db: Db, items: T[], scope: Scope): T[] {
    if (scope === "all") {
      requireAdmin(db);
      return items;
    }
    const user = requireUser(db);
    return items.filter((x) => x.userId === user.id);
  }

  /** Gives paid seats back to the event and marks the tickets as void. */
  function releaseBooking(db: Db, booking: Booking) {
    if (booking.status !== "paid") return;
    const event = db.events.find((e) => e.id === booking.eventId);
    for (const line of booking.lines) {
      const tier = event?.tiers.find((t) => t.id === line.tierId);
      if (!tier) continue;
      tier.taken = tier.taken.filter((n) => !line.seats.includes(n));
      tier.sold = tier.taken.length;
    }
    for (const ticket of db.tickets) if (ticket.bookingId === booking.id) ticket.status = "void";
  }

  function guardSelf(admin: User, targetId: string) {
    if (admin.id === targetId) throw new Error("نمی‌توانید حساب خودتان را تغییر دهید.");
  }

  return {
    mode: "demo",

    async currentUser() {
      const user = sessionUser(read());
      return user ? publicUser(user) : null;
    },

    async register(input) {
      const errors = Object.values(validateRegistration(input));
      if (errors.length) throw new Error(errors[0]);
      const db = read();
      const email = input.email.trim().toLowerCase();
      if (db.users.some((u) => u.email === email)) throw new Error("این ایمیل قبلاً ثبت شده است.");
      const user: StoredUser = {
        id: newId(),
        fullName: input.fullName.trim(),
        email,
        phone: toEnglishDigits(input.phone.trim()),
        city: input.city.trim(),
        password: input.password,
        role: "user",
        blocked: false,
        createdAt: new Date().toISOString(),
      };
      db.users.push(user);
      write(db);
      storage.setItem(SESSION_KEY, user.id);
      return publicUser(user);
    },

    async login(email, password) {
      const user = read().users.find((u) => u.email === email.trim().toLowerCase() && u.password === password);
      if (!user) throw new Error("ایمیل یا رمز عبور درست نیست.");
      if (user.blocked) throw new Error("این حساب مسدود شده است.");
      storage.setItem(SESSION_KEY, user.id);
      return publicUser(user);
    },

    async logout() {
      storage.removeItem(SESSION_KEY);
    },

    async updateProfile(patch) {
      const db = read();
      const user = requireUser(db);
      const phone = toEnglishDigits(patch.phone.trim());
      if (patch.fullName.trim().length < 3) throw new Error("نام و نام خانوادگی را کامل وارد کنید.");
      if (!/^09\d{9}$/.test(phone)) throw new Error("شماره موبایل معتبر نیست.");
      Object.assign(user, { fullName: patch.fullName.trim(), phone, city: patch.city.trim() });
      write(db);
      return publicUser(user);
    },

    async listEvents() {
      const db = read();
      const isAdmin = sessionUser(db)?.role === "admin";
      return db.events
        .filter((e) => isAdmin || e.status === "published")
        .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
    },

    async getEvent(id) {
      const db = read();
      const event = db.events.find((e) => e.id === id);
      if (!event || (event.status === "draft" && sessionUser(db)?.role !== "admin")) return null;
      return event;
    },

    async saveEvent(input) {
      const db = read();
      requireAdmin(db);
      if (!input.title.trim()) throw new Error("عنوان رویداد الزامی است.");
      if (!input.tiers.length) throw new Error("حداقل یک نوع بلیت تعریف کنید.");
      const id = input.id || newId();
      const existing = db.events.find((e) => e.id === input.id);
      const tiers = input.tiers.map((t) => {
        // Sold seats always come from the database, never from the form.
        const taken = existing?.tiers.find((x) => x.id === t.id)?.taken ?? [];
        // A copied event must not share tier ids with the original.
        return { ...t, id: input.id && t.id ? t.id : newId(), taken, sold: taken.length };
      });
      if (tiers.some((t) => !t.name.trim() || t.price < 0 || t.capacity < Math.max(0, ...t.taken)))
        throw new Error("نام، قیمت و ظرفیت بلیت‌ها را بررسی کنید (صندلی‌های فروخته‌شده نباید حذف شوند).");
      const event: EventItem = { ...input, id, tiers };
      const index = db.events.findIndex((e) => e.id === id);
      if (index >= 0) db.events[index] = event;
      else db.events.push(event);
      write(db);
      return event;
    },

    async deleteEvent(id) {
      const db = read();
      requireAdmin(db);
      if (db.bookings.some((b) => b.eventId === id && b.status === "paid"))
        throw new Error("این رویداد فروش دارد. ابتدا رزروها را لغو کنید یا آن را پیش‌نویس کنید.");
      db.events = db.events.filter((e) => e.id !== id);
      db.reviews = db.reviews.filter((r) => r.eventId !== id);
      write(db);
    },

    async createBooking(eventId, selection) {
      const db = read();
      const user = requireUser(db);
      const event = find(db.events, eventId, "رویداد");
      if (event.status !== "published") throw new Error("فروش این رویداد فعال نیست.");
      const { lines, subtotal, fee, total } = buildOrder(event.tiers, selection);
      const booking: Booking = {
        id: newId(),
        code: randomCode("ORD"),
        userId: user.id,
        eventId,
        eventTitle: event.title,
        buyerName: user.fullName,
        buyerEmail: user.email,
        buyerPhone: user.phone,
        lines,
        subtotal,
        fee,
        total,
        status: "pending",
        paymentRef: "",
        createdAt: new Date().toISOString(),
      };
      db.bookings.push(booking);
      write(db);
      return booking;
    },

    async payBooking(bookingId, success) {
      const db = read();
      const user = requireUser(db);
      const booking = find(db.bookings, bookingId, "رزرو");
      if (booking.userId !== user.id) throw new Error("رزرو پیدا نشد.");
      if (booking.status === "paid") throw new Error("این رزرو قبلاً پرداخت شده است.");
      if (booking.status === "cancelled") throw new Error("این رزرو لغو شده است.");

      if (!success) {
        booking.status = "failed";
        write(db);
        return booking;
      }

      const event = find(db.events, booking.eventId, "رویداد");
      // Check again: someone else may have bought these seats meanwhile.
      for (const line of booking.lines) {
        const tier = event.tiers.find((t) => t.id === line.tierId);
        if (!tier || !seatsAreFree(tier, line.seats)) throw new Error("این صندلی همین حالا فروخته شد. صندلی دیگری انتخاب کنید.");
      }
      for (const line of booking.lines) {
        const tier = event.tiers.find((t) => t.id === line.tierId)!;
        for (const n of line.seats) {
          db.tickets.push({
            id: newId(),
            code: randomCode("EVT"),
            bookingId: booking.id,
            userId: user.id,
            eventId: event.id,
            eventTitle: event.title,
            artist: event.artist,
            holderName: booking.buyerName,
            venue: event.venue,
            city: event.city,
            startsAt: event.startsAt,
            image: event.image,
            tierName: tier.name,
            gate: (event.tiers.indexOf(tier) % 8) + 1,
            ...seatPosition(n),
            status: "valid",
          });
        }
        tier.taken = [...tier.taken, ...line.seats].sort((a, b) => a - b);
        tier.sold = tier.taken.length;
      }
      booking.status = "paid";
      booking.paymentRef = randomCode("SIM");
      write(db);
      return booking;
    },

    async getBooking(id) {
      const db = read();
      const user = sessionUser(db);
      const booking = db.bookings.find((b) => b.id === id);
      if (!booking || !user || (booking.userId !== user.id && user.role !== "admin")) return null;
      return booking;
    },

    async listBookings(scope) {
      const db = read();
      return newestFirst(scoped(db, db.bookings, scope));
    },

    async cancelBooking(id) {
      const db = read();
      requireAdmin(db);
      const booking = find(db.bookings, id, "رزرو");
      releaseBooking(db, booking);
      booking.status = "cancelled";
      write(db);
    },

    async deleteBooking(id) {
      const db = read();
      requireAdmin(db);
      releaseBooking(db, find(db.bookings, id, "رزرو"));
      db.bookings = db.bookings.filter((b) => b.id !== id);
      db.tickets = db.tickets.filter((t) => t.bookingId !== id);
      write(db);
    },

    async listTickets(scope) {
      const db = read();
      return [...scoped(db, db.tickets, scope)].reverse();
    },

    async setTicketStatus(id, status) {
      const db = read();
      requireAdmin(db);
      find(db.tickets, id, "بلیت").status = status;
      write(db);
    },

    async verifyTicket(code) {
      const t = read().tickets.find((x) => x.code === code.trim().toUpperCase());
      if (!t) return null;
      const { eventTitle, holderName, venue, city, startsAt, tierName, status } = t;
      return { code: t.code, eventTitle, holderName, venue, city, startsAt, tierName, status };
    },

    async listReviews(eventId) {
      const db = read();
      const user = sessionUser(db);
      return newestFirst(
        db.reviews.filter(
          (r) => (!eventId || r.eventId === eventId) && (r.status === "visible" || user?.role === "admin"),
        ),
      );
    },

    async addReview(eventId, rating, comment) {
      const db = read();
      const user = requireUser(db);
      if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw new Error("امتیاز باید بین ۱ تا ۵ باشد.");
      find(db.events, eventId, "رویداد");
      const existing = db.reviews.find((r) => r.eventId === eventId && r.userId === user.id);
      const fields = { rating, comment: comment.trim().slice(0, 600), createdAt: new Date().toISOString() };
      if (existing) Object.assign(existing, fields);
      else db.reviews.push({ id: newId(), eventId, userId: user.id, userName: user.fullName, status: "visible", ...fields });
      write(db);
    },

    async setReviewStatus(id, status) {
      const db = read();
      requireAdmin(db);
      find(db.reviews, id, "نظر").status = status;
      write(db);
    },

    async deleteReview(id) {
      const db = read();
      requireAdmin(db);
      db.reviews = db.reviews.filter((r) => r.id !== id);
      write(db);
    },

    async submitSurvey(input) {
      const db = read();
      const user = requireUser(db);
      const booking = find(db.bookings, input.bookingId, "رزرو");
      if (booking.userId !== user.id) throw new Error("رزرو پیدا نشد.");
      db.surveys = db.surveys.filter((s) => s.bookingId !== input.bookingId);
      db.surveys.push({ ...input, id: newId(), userId: user.id, createdAt: new Date().toISOString() });
      write(db);
    },

    async listSurveys() {
      const db = read();
      const user = requireUser(db);
      return newestFirst(db.surveys.filter((s) => user.role === "admin" || s.userId === user.id));
    },

    async listUsers() {
      const db = read();
      requireAdmin(db);
      return newestFirst(db.users.map(publicUser));
    },

    async setUserRole(id, role) {
      const db = read();
      guardSelf(requireAdmin(db), id);
      find(db.users, id, "کاربر").role = role;
      write(db);
    },

    async setUserBlocked(id, blocked) {
      const db = read();
      guardSelf(requireAdmin(db), id);
      find(db.users, id, "کاربر").blocked = blocked;
      write(db);
    },

    async deleteUser(id) {
      const db = read();
      guardSelf(requireAdmin(db), id);
      for (const booking of db.bookings) if (booking.userId === id) releaseBooking(db, booking);
      db.users = db.users.filter((u) => u.id !== id);
      db.bookings = db.bookings.filter((b) => b.userId !== id);
      db.tickets = db.tickets.filter((t) => t.userId !== id);
      db.reviews = db.reviews.filter((r) => r.userId !== id);
      db.surveys = db.surveys.filter((s) => s.userId !== id);
      write(db);
    },
  };
}
