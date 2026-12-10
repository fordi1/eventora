import { beforeEach, describe, expect, it } from "vitest";
import { createDemoApi } from "@/lib/data/demo";
import type { Api } from "@/lib/data/api";
import { DEMO_ADMIN, DEMO_USER } from "@/lib/data/seed";

function memoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
  };
}

let api: Api;
beforeEach(() => {
  api = createDemoApi(memoryStorage());
});

const newUser = { fullName: "نیما رضایی", email: "nima@example.com", phone: "09121112233", city: "تهران", password: "Secret123" };

async function firstEvent() {
  const [event] = await api.listEvents();
  return event;
}

/** The first `n` free seat numbers of a section. */
function freeSeats(tier: { capacity: number; taken: number[] }, n: number) {
  const all = Array.from({ length: tier.capacity }, (_, i) => i + 1);
  return all.filter((s) => !tier.taken.includes(s)).slice(0, n);
}

describe("auth", () => {
  it("registers, keeps the session, and logs out", async () => {
    const user = await api.register(newUser);
    expect(user.role).toBe("user");
    expect((await api.currentUser())?.email).toBe("nima@example.com");
    await api.logout();
    expect(await api.currentUser()).toBeNull();
  });
  it("rejects duplicate email and wrong password", async () => {
    await api.register(newUser);
    await expect(api.register(newUser)).rejects.toThrow();
    await expect(api.login(newUser.email, "wrong-password")).rejects.toThrow();
  });
  it("lets both demo accounts log in with their roles", async () => {
    expect((await api.login(DEMO_USER.email, DEMO_USER.password)).role).toBe("user");
    expect((await api.login(DEMO_ADMIN.email, DEMO_ADMIN.password)).role).toBe("admin");
  });
});

describe("booking and payment", () => {
  it("requires login", async () => {
    const event = await firstEvent();
    await expect(api.createBooking(event.id, { [event.tiers[0].id]: freeSeats(event.tiers[0], 1) })).rejects.toThrow();
  });

  it("issues unique tickets and reduces stock only after a successful payment", async () => {
    await api.register(newUser);
    const event = await firstEvent();
    const tier = event.tiers[0];
    const booking = await api.createBooking(event.id, { [tier.id]: freeSeats(tier, 2) });
    expect(booking.status).toBe("pending");
    expect(await api.listTickets("mine")).toHaveLength(0);

    const paid = await api.payBooking(booking.id, true);
    expect(paid.status).toBe("paid");
    const tickets = await api.listTickets("mine");
    expect(tickets).toHaveLength(2);
    expect(new Set(tickets.map((t) => t.code)).size).toBe(2);
    expect(tickets[0].holderName).toBe(newUser.fullName);
    const after = await api.getEvent(event.id);
    expect(after!.tiers[0].sold).toBe(tier.sold + 2);
  });

  it("issues nothing after a failed payment, and allows a retry", async () => {
    await api.register(newUser);
    const event = await firstEvent();
    const booking = await api.createBooking(event.id, { [event.tiers[0].id]: freeSeats(event.tiers[0], 1) });
    expect((await api.payBooking(booking.id, false)).status).toBe("failed");
    expect(await api.listTickets("mine")).toHaveLength(0);
    expect((await api.payBooking(booking.id, true)).status).toBe("paid");
    expect(await api.listTickets("mine")).toHaveLength(1);
  });

  it("puts the chosen seats on the tickets and marks them as taken", async () => {
    await api.register(newUser);
    const event = await firstEvent();
    const tier = event.tiers[0];
    const [a, b] = freeSeats(tier, 2);
    const booking = await api.createBooking(event.id, { [tier.id]: [a, b] });
    await api.payBooking(booking.id, true);
    const tickets = await api.listTickets("mine");
    expect(tickets.map((t) => (t.row - 1) * 12 + t.seat).sort((x, y) => x - y)).toEqual([a, b]);
    expect((await api.getEvent(event.id))!.tiers[0].taken).toEqual(expect.arrayContaining([a, b]));
  });

  it("does not sell the same seat twice", async () => {
    await api.register(newUser);
    const event = await firstEvent();
    const tier = event.tiers[0];
    const seats = freeSeats(tier, 1);
    const first = await api.createBooking(event.id, { [tier.id]: seats });
    const second = await api.createBooking(event.id, { [tier.id]: seats });
    await api.payBooking(first.id, true);
    await expect(api.payBooking(second.id, true)).rejects.toThrow();
    await expect(api.createBooking(event.id, { [tier.id]: seats })).rejects.toThrow();
  });

  it("never charges the same booking twice", async () => {
    await api.register(newUser);
    const event = await firstEvent();
    const booking = await api.createBooking(event.id, { [event.tiers[0].id]: freeSeats(event.tiers[0], 1) });
    await api.payBooking(booking.id, true);
    await expect(api.payBooking(booking.id, true)).rejects.toThrow();
  });

  it("hides one user's booking from another user", async () => {
    await api.register(newUser);
    const event = await firstEvent();
    const booking = await api.createBooking(event.id, { [event.tiers[0].id]: freeSeats(event.tiers[0], 1) });
    await api.logout();
    await api.register({ ...newUser, email: "other@example.com" });
    expect(await api.getBooking(booking.id)).toBeNull();
    await expect(api.payBooking(booking.id, true)).rejects.toThrow();
  });

  it("voids tickets and returns stock when an admin cancels a booking", async () => {
    await api.register(newUser);
    const event = await firstEvent();
    const tier = event.tiers[0];
    const booking = await api.createBooking(event.id, { [tier.id]: freeSeats(tier, 1) });
    await api.payBooking(booking.id, true);
    const [ticket] = await api.listTickets("mine");
    await api.login(DEMO_ADMIN.email, DEMO_ADMIN.password);
    await api.cancelBooking(booking.id);
    expect((await api.verifyTicket(ticket.code))?.status).toBe("void");
    const after = (await api.getEvent(event.id))!.tiers[0];
    expect(after.sold).toBe(tier.sold);
    expect(after.taken).not.toContain((ticket.row - 1) * 12 + ticket.seat);
  });
});

describe("admin access control", () => {
  it("blocks normal users from admin actions", async () => {
    await api.login(DEMO_USER.email, DEMO_USER.password);
    const event = await firstEvent();
    await expect(api.saveEvent(event)).rejects.toThrow();
    await expect(api.deleteEvent(event.id)).rejects.toThrow();
    await expect(api.listUsers()).rejects.toThrow();
    await expect(api.listBookings("all")).rejects.toThrow();
  });
  it("lets an admin create, edit and delete an event", async () => {
    await api.login(DEMO_ADMIN.email, DEMO_ADMIN.password);
    const base = await firstEvent();
    const created = await api.saveEvent({ ...base, id: "", title: "رویداد تازه" });
    expect(created.id).not.toBe(base.id);
    await api.saveEvent({ ...created, title: "ویرایش شده" });
    expect((await api.getEvent(created.id))?.title).toBe("ویرایش شده");
    await api.deleteEvent(created.id);
    expect(await api.getEvent(created.id)).toBeNull();
  });
  it("does not let an admin remove or demote their own account", async () => {
    const admin = await api.login(DEMO_ADMIN.email, DEMO_ADMIN.password);
    await expect(api.deleteUser(admin.id)).rejects.toThrow();
    await expect(api.setUserRole(admin.id, "user")).rejects.toThrow();
  });
  it("prevents a blocked user from logging in", async () => {
    await api.login(DEMO_ADMIN.email, DEMO_ADMIN.password);
    const target = (await api.listUsers()).find((u) => u.email === DEMO_USER.email)!;
    await api.setUserBlocked(target.id, true);
    await expect(api.login(DEMO_USER.email, DEMO_USER.password)).rejects.toThrow();
  });
});

describe("reviews and surveys", () => {
  it("keeps one review per user per event and hides moderated ones from visitors", async () => {
    await api.register(newUser);
    const event = await firstEvent();
    const before = (await api.listReviews(event.id)).length;
    await api.addReview(event.id, 5, "عالی بود");
    await api.addReview(event.id, 3, "متوسط بود");
    const mine = await api.listReviews(event.id);
    expect(mine).toHaveLength(before + 1);
    const review = mine.find((r) => r.userName === newUser.fullName)!;
    expect(review.rating).toBe(3);

    await api.login(DEMO_ADMIN.email, DEMO_ADMIN.password);
    await api.setReviewStatus(review.id, "hidden");
    await api.logout();
    expect(await api.listReviews(event.id)).toHaveLength(before);
  });
  it("rejects an out-of-range rating", async () => {
    await api.register(newUser);
    const event = await firstEvent();
    await expect(api.addReview(event.id, 6, "x")).rejects.toThrow();
  });
});
