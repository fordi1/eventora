// Supabase mode: same interface as demo.ts, backed by supabase/schema.sql.
// Permissions are enforced by the database (RLS), not by this file.
import { createClient, type PostgrestError } from "@supabase/supabase-js";
import { toEnglishDigits, validateRegistration } from "@/lib/logic";
import type { Booking, EventItem, Review, Survey, Ticket, TicketCheck, User } from "@/lib/types";
import type { Api, Scope } from "./api";

type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

const toUser = (r: Row): User => ({
  id: r.id, fullName: r.full_name, email: r.email, phone: r.phone, city: r.city,
  role: r.role, blocked: r.blocked, createdAt: r.created_at,
});

const toEvent = (r: Row): EventItem => ({
  id: r.id, title: r.title, artist: r.artist, category: r.category, city: r.city, venue: r.venue,
  address: r.address, startsAt: r.starts_at, image: r.image, imageCredit: r.image_credit,
  description: r.description, featured: r.featured, status: r.status,
  tiers: [...(r.ticket_tiers as Row[])]
    .sort((a, b) => a.position - b.position)
    .map((t) => ({ id: t.id, name: t.name, perks: t.perks, price: Number(t.price), capacity: t.capacity, sold: t.sold, taken: t.taken_seats })),
});

const toBooking = (r: Row): Booking => ({
  id: r.id, code: r.code, userId: r.user_id, eventId: r.event_id, eventTitle: r.event_title,
  buyerName: r.buyer_name, buyerEmail: r.buyer_email, buyerPhone: r.buyer_phone, lines: r.lines,
  subtotal: Number(r.subtotal), fee: Number(r.fee), total: Number(r.total), status: r.status,
  paymentRef: r.payment_ref, createdAt: r.created_at,
});

const toTicket = (r: Row): Ticket => ({
  id: r.id, code: r.code, bookingId: r.booking_id, userId: r.user_id, eventId: r.event_id,
  eventTitle: r.event_title, artist: r.artist, holderName: r.holder_name, venue: r.venue, city: r.city,
  startsAt: r.starts_at, image: r.image, tierName: r.tier_name, gate: r.gate, row: r.row_no,
  seat: r.seat, status: r.status,
});

const toReview = (r: Row): Review => ({
  id: r.id, eventId: r.event_id, userId: r.user_id, userName: r.user_name, rating: r.rating,
  comment: r.comment, status: r.status, createdAt: r.created_at,
});

const toSurvey = (r: Row): Survey => ({
  id: r.id, userId: r.user_id, bookingId: r.booking_id, satisfaction: r.satisfaction, ease: r.ease,
  recommend: r.recommend, comment: r.comment, createdAt: r.created_at,
});

/** Throws database errors. Messages raised by our SQL functions are already in Persian. */
function unwrap<T>({ data, error }: { data: T; error: PostgrestError | null }): T {
  if (error) throw new Error(/[؀-ۿ]/.test(error.message) ? error.message : "خطا در ارتباط با پایگاه داده.");
  return data;
}

export function createSupabaseApi(url: string, anonKey: string): Api {
  const db = createClient(url, anonKey);

  async function userId() {
    const { data } = await db.auth.getSession();
    return data.session?.user.id ?? null;
  }

  async function currentUser(): Promise<User | null> {
    const id = await userId();
    if (!id) return null;
    const row = unwrap(await db.from("profiles").select("*").eq("id", id).maybeSingle());
    return row && !row.blocked ? toUser(row) : null;
  }

  async function requireUser() {
    const user = await currentUser();
    if (!user) throw new Error("برای ادامه ابتدا وارد حساب خود شوید.");
    return user;
  }

  /** RLS already filters rows; this adds a clear message and limits "mine" for admins. */
  async function scoped(table: "bookings" | "tickets", scope: Scope) {
    const user = await requireUser();
    if (scope === "all" && user.role !== "admin") throw new Error("این بخش فقط برای مدیر در دسترس است.");
    let query = db.from(table).select("*");
    if (scope === "mine") query = query.eq("user_id", user.id);
    if (table === "bookings") query = query.order("created_at", { ascending: false });
    return unwrap(await query) as Row[];
  }

  return {
    mode: "supabase",
    currentUser,

    async register(input) {
      const errors = Object.values(validateRegistration(input));
      if (errors.length) throw new Error(errors[0]);
      const { data, error } = await db.auth.signUp({
        email: input.email.trim(),
        password: input.password,
        options: {
          data: { full_name: input.fullName.trim(), phone: toEnglishDigits(input.phone.trim()), city: input.city.trim() },
        },
      });
      if (error) throw new Error("ثبت‌نام انجام نشد. شاید این ایمیل قبلاً ثبت شده باشد.");
      if (!data.session) throw new Error("ایمیل تأیید برای شما ارسال شد. پس از تأیید وارد شوید.");
      return requireUser();
    },

    async login(email, password) {
      const { error } = await db.auth.signInWithPassword({ email: email.trim(), password });
      if (error) throw new Error("ایمیل یا رمز عبور درست نیست.");
      const user = await currentUser();
      if (!user) {
        await db.auth.signOut();
        throw new Error("این حساب مسدود شده است.");
      }
      return user;
    },

    async logout() {
      await db.auth.signOut();
    },

    async updateProfile(patch) {
      const user = await requireUser();
      unwrap(
        await db
          .from("profiles")
          .update({ full_name: patch.fullName.trim(), phone: toEnglishDigits(patch.phone.trim()), city: patch.city.trim() })
          .eq("id", user.id),
      );
      return requireUser();
    },

    async listEvents() {
      return (unwrap(await db.from("events").select("*, ticket_tiers(*)").order("starts_at")) as Row[]).map(toEvent);
    },

    async getEvent(id) {
      const row = unwrap(await db.from("events").select("*, ticket_tiers(*)").eq("id", id).maybeSingle());
      return row ? toEvent(row) : null;
    },

    async saveEvent(event) {
      const id = unwrap(await db.rpc("save_event", { p: event })) as string;
      return (await this.getEvent(id))!;
    },

    async deleteEvent(id) {
      unwrap(await db.from("events").delete().eq("id", id));
    },

    async createBooking(eventId, selection) {
      await requireUser();
      return toBooking(unwrap(await db.rpc("create_booking", { p_event_id: eventId, p_selection: selection })));
    },

    async payBooking(bookingId, success) {
      return toBooking(unwrap(await db.rpc("pay_booking", { p_booking_id: bookingId, p_success: success })));
    },

    async getBooking(id) {
      if (!(await userId())) return null;
      const { data } = await db.from("bookings").select("*").eq("id", id).maybeSingle();
      return data ? toBooking(data) : null;
    },

    async listBookings(scope) {
      return (await scoped("bookings", scope)).map(toBooking);
    },

    async cancelBooking(id) {
      unwrap(await db.rpc("admin_cancel_booking", { p_id: id }));
    },

    async deleteBooking(id) {
      unwrap(await db.rpc("admin_delete_booking", { p_id: id }));
    },

    async listTickets(scope) {
      return (await scoped("tickets", scope)).map(toTicket);
    },

    async setTicketStatus(id, status) {
      unwrap(await db.from("tickets").update({ status }).eq("id", id));
    },

    async verifyTicket(code) {
      const [r] = unwrap(await db.rpc("verify_ticket", { p_code: code })) as Row[];
      if (!r) return null;
      const check: TicketCheck = {
        code: r.code, eventTitle: r.event_title, holderName: r.holder_name, venue: r.venue,
        city: r.city, startsAt: r.starts_at, tierName: r.tier_name, status: r.status,
      };
      return check;
    },

    async listReviews(eventId) {
      let query = db.from("reviews").select("*").order("created_at", { ascending: false });
      if (eventId) query = query.eq("event_id", eventId);
      return (unwrap(await query) as Row[]).map(toReview);
    },

    async addReview(eventId, rating, comment) {
      unwrap(await db.rpc("add_review", { p_event_id: eventId, p_rating: rating, p_comment: comment }));
    },

    async setReviewStatus(id, status) {
      unwrap(await db.from("reviews").update({ status }).eq("id", id));
    },

    async deleteReview(id) {
      unwrap(await db.from("reviews").delete().eq("id", id));
    },

    async submitSurvey(s) {
      unwrap(
        await db.rpc("submit_survey", {
          p_booking_id: s.bookingId, p_satisfaction: s.satisfaction, p_ease: s.ease,
          p_recommend: s.recommend, p_comment: s.comment,
        }),
      );
    },

    async listSurveys() {
      await requireUser();
      return (unwrap(await db.from("surveys").select("*").order("created_at", { ascending: false })) as Row[]).map(toSurvey);
    },

    async listUsers() {
      if ((await requireUser()).role !== "admin") throw new Error("این بخش فقط برای مدیر در دسترس است.");
      return (unwrap(await db.from("profiles").select("*").order("created_at", { ascending: false })) as Row[]).map(toUser);
    },

    async setUserRole(id, role) {
      unwrap(await db.from("profiles").update({ role }).eq("id", id));
    },

    async setUserBlocked(id, blocked) {
      unwrap(await db.from("profiles").update({ blocked }).eq("id", id));
    },

    async deleteUser(id) {
      unwrap(await db.rpc("admin_delete_user", { p_id: id }));
    },
  };
}
