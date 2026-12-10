// Runs supabase/schema.sql in an in-memory Postgres and checks the security rules.
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";

const USER = "00000000-0000-0000-0000-000000000001";
const OTHER = "00000000-0000-0000-0000-000000000002";
const ADMIN = "00000000-0000-0000-0000-000000000003";

// The small part of Supabase that the schema depends on.
const SUPABASE_STUB = `
  create role anon nologin;
  create role authenticated nologin;
  create schema auth;
  create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema auth to anon, authenticated;
  grant usage on schema public to anon, authenticated;
`;

let db: PGlite;

async function as<T = Record<string, unknown>>(userId: string | null, sql: string, params: unknown[] = []) {
  await db.exec("reset role");
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [userId ?? ""]);
  await db.exec(`set role ${userId ? "authenticated" : "anon"}`);
  try {
    return (await db.query<T>(sql, params)).rows;
  } finally {
    await db.exec("reset role");
    await db.query("select set_config('request.jwt.claim.sub', '', false)");
  }
}

beforeAll(async () => {
  db = new PGlite();
  await db.exec(SUPABASE_STUB);
  await db.exec(readFileSync("supabase/schema.sql", "utf8"));
  await db.exec(readFileSync("supabase/seed.sql", "utf8"));
  for (const [id, email] of [[USER, "a@x.com"], [OTHER, "b@x.com"], [ADMIN, "admin@x.com"]]) {
    await db.query("insert into auth.users values ($1, $2, $3)", [id, email, { full_name: email, phone: "09120000000", role: "admin" }]);
  }
  await db.query("update profiles set role = 'admin' where id = $1", [ADMIN]);
}, 60_000);

const TIER = "tehran-jazz-t1";
let bookingId: string;
let seats: number[];

async function freeSeats(n: number) {
  const [t] = await as<{ capacity: number; taken_seats: number[] }>(ADMIN, "select capacity, taken_seats from ticket_tiers where id = $1", [TIER]);
  const all = Array.from({ length: t.capacity }, (_, i) => i + 1);
  return all.filter((s) => !t.taken_seats.includes(s)).slice(0, n);
}

describe("supabase schema", () => {
  it("creates every new profile as a normal user, whatever the signup data says", async () => {
    const [p] = await as<{ role: string }>(USER, "select role from profiles where id = $1", [USER]);
    expect(p.role).toBe("user");
  });

  it("lets visitors read published events but not bookings or profiles", async () => {
    expect((await as(null, "select * from events")).length).toBeGreaterThan(10);
    await expect(as(null, "select * from bookings")).resolves.toHaveLength(0);
    await expect(as(null, "select * from profiles")).resolves.toHaveLength(0);
  });

  it("stops a user from making themselves admin", async () => {
    await expect(as(USER, "update profiles set role = 'admin' where id = $1", [USER])).rejects.toThrow();
  });

  it("stops a user from editing events or inserting bookings directly", async () => {
    await as(USER, "update ticket_tiers set price = 1");
    const [tier] = await as<{ price: number }>(USER, "select price from ticket_tiers where id = $1", [TIER]);
    expect(Number(tier.price)).toBe(620000);
    await expect(
      as(USER, "insert into bookings (code,user_id,event_id,event_title,buyer_name,buyer_email,buyer_phone,lines,subtotal,fee,total,status) values ('x',$1,'tehran-jazz','x','x','x','x','[]',0,0,0,'paid')", [USER]),
    ).rejects.toThrow();
    await expect(as(USER, "select save_event('{}'::jsonb)")).rejects.toThrow();
  });

  it("prices a booking on the server and issues tickets only after success", async () => {
    seats = await freeSeats(2);
    const [b] = await as<{ id: string; total: number; status: string }>(USER, "select * from create_booking('tehran-jazz', $1)", [{ [TIER]: seats }]);
    bookingId = b.id;
    expect(Number(b.total)).toBe(1302000);
    expect(b.status).toBe("pending");
    await as(USER, "select pay_booking($1, false)", [bookingId]);
    expect(await as(USER, "select * from tickets")).toHaveLength(0);
    await as(USER, "select pay_booking($1, true)", [bookingId]);
    expect(await as(USER, "select * from tickets")).toHaveLength(2);
    const [tier] = await as<{ sold: number }>(USER, "select sold from ticket_tiers where id = $1", [TIER]);
    expect(tier.sold).toBe(76);
    await expect(as(USER, "select pay_booking($1, true)", [bookingId])).rejects.toThrow();
  });

  it("puts the chosen seats on the tickets", async () => {
    const rows = await as<{ row_no: number; seat: number }>(USER, "select row_no, seat from tickets");
    expect(rows.map((r) => (r.row_no - 1) * 12 + r.seat).sort((a, b) => a - b)).toEqual(seats);
  });

  it("rejects sold, duplicate, out-of-range and too many seats", async () => {
    const book = (list: number[]) => as(USER, "select create_booking('tehran-jazz', $1)", [{ [TIER]: list }]);
    await expect(book([seats[0]])).rejects.toThrow();
    const [free] = await freeSeats(1);
    await expect(book([free, free])).rejects.toThrow();
    await expect(book([0])).rejects.toThrow();
    await expect(book([121])).rejects.toThrow();
    await expect(book(await freeSeats(9))).rejects.toThrow();
  });

  it("keeps bookings private", async () => {
    expect(await as(OTHER, "select * from bookings")).toHaveLength(0);
    expect(await as(OTHER, "select * from tickets")).toHaveLength(0);
    await expect(as(OTHER, "select pay_booking($1, true)", [bookingId])).rejects.toThrow();
    await expect(as(OTHER, "select admin_cancel_booking($1)", [bookingId])).rejects.toThrow();
  });

  it("does not expose the internal stock function", async () => {
    await expect(as(USER, "select release_booking($1)", [bookingId])).rejects.toThrow();
  });

  it("lets anyone verify a ticket by code", async () => {
    const [t] = await as<{ code: string }>(USER, "select code from tickets limit 1");
    const [check] = await as<{ status: string }>(null, "select * from verify_ticket($1)", [t.code]);
    expect(check.status).toBe("valid");
  });

  it("handles reviews and surveys", async () => {
    await as(USER, "select add_review('tehran-jazz', 5, 'great')");
    await as(USER, "select add_review('tehran-jazz', 4, 'good')");
    const rows = await as<{ rating: number }>(null, "select rating from reviews where event_id = 'tehran-jazz'");
    expect(rows).toEqual([{ rating: 4 }]);
    await as(USER, "select submit_survey($1, 5, 5, 10, '')", [bookingId]);
    expect(await as(ADMIN, "select * from surveys")).toHaveLength(1);
  });

  it("lets an admin save events, cancel bookings and delete users", async () => {
    await as(ADMIN, "select save_event($1)", [
      { id: "", title: "t", artist: "a", category: "concert", city: "c", venue: "v", address: "", startsAt: "2027-01-01T10:00:00Z", image: "", imageCredit: "", description: "", featured: false, status: "draft", tiers: [{ id: "", name: "n", perks: "", price: 10, capacity: 5, sold: 0, taken: [] }] },
    ]);
    expect(await as(ADMIN, "select * from events where title = 't'")).toHaveLength(1);
    expect(await as(null, "select * from events where title = 't'")).toHaveLength(0);

    await expect(as(ADMIN, "delete from events where id = 'tehran-jazz'")).rejects.toThrow();
    await as(ADMIN, "select admin_cancel_booking($1)", [bookingId]);
    const [tier] = await as<{ sold: number }>(ADMIN, "select sold from ticket_tiers where id = $1", [TIER]);
    expect(tier.sold).toBe(74);

    await expect(as(ADMIN, "update profiles set role = 'user' where id = $1", [ADMIN])).rejects.toThrow();
    await expect(as(ADMIN, "select admin_delete_user($1)", [ADMIN])).rejects.toThrow();
    await as(ADMIN, "select admin_delete_user($1)", [OTHER]);
    expect(await as(ADMIN, "select * from profiles")).toHaveLength(2);
  });

  it("locks out blocked users", async () => {
    await as(ADMIN, "update profiles set blocked = true where id = $1", [USER]);
    await expect(as(USER, "select create_booking('tehran-jazz', $1)", [{ [TIER]: [1] }])).rejects.toThrow();
  });
});
