import type {
  Booking,
  EventItem,
  RegisterInput,
  Review,
  Role,
  Selection,
  Survey,
  Ticket,
  TicketCheck,
  TicketStatus,
  User,
} from "@/lib/types";

export type Scope = "mine" | "all";

/**
 * Everything the UI can do with data. Two implementations exist:
 * demo.ts (browser storage) and supabase.ts (real database).
 * Methods throw an Error with a Persian message when something is not allowed.
 */
export interface Api {
  mode: "demo" | "supabase";

  currentUser(): Promise<User | null>;
  register(input: RegisterInput): Promise<User>;
  login(email: string, password: string): Promise<User>;
  logout(): Promise<void>;
  updateProfile(patch: Pick<User, "fullName" | "phone" | "city">): Promise<User>;

  /** Admins also receive drafts. */
  listEvents(): Promise<EventItem[]>;
  getEvent(id: string): Promise<EventItem | null>;
  /** An empty id creates a new event. Admin only. */
  saveEvent(event: EventItem): Promise<EventItem>;
  deleteEvent(id: string): Promise<void>;

  createBooking(eventId: string, selection: Selection): Promise<Booking>;
  /** Records the gateway result. Success issues the tickets. */
  payBooking(bookingId: string, success: boolean): Promise<Booking>;
  getBooking(id: string): Promise<Booking | null>;
  listBookings(scope: Scope): Promise<Booking[]>;
  cancelBooking(id: string): Promise<void>;
  deleteBooking(id: string): Promise<void>;

  listTickets(scope: Scope): Promise<Ticket[]>;
  setTicketStatus(id: string, status: TicketStatus): Promise<void>;
  verifyTicket(code: string): Promise<TicketCheck | null>;

  /** Without an eventId, returns all reviews the caller may see. */
  listReviews(eventId?: string): Promise<Review[]>;
  addReview(eventId: string, rating: number, comment: string): Promise<void>;
  setReviewStatus(id: string, status: Review["status"]): Promise<void>;
  deleteReview(id: string): Promise<void>;

  submitSurvey(input: Pick<Survey, "bookingId" | "satisfaction" | "ease" | "recommend" | "comment">): Promise<void>;
  /** Admins get all surveys, users get their own. */
  listSurveys(): Promise<Survey[]>;

  listUsers(): Promise<User[]>;
  setUserRole(id: string, role: Role): Promise<void>;
  setUserBlocked(id: string, blocked: boolean): Promise<void>;
  deleteUser(id: string): Promise<void>;
}
