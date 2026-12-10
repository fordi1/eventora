export type Role = "user" | "admin";

export interface User {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  city: string;
  role: Role;
  blocked: boolean;
  createdAt: string;
}

export type Category = "concert" | "festival" | "classical" | "theatre" | "sport" | "conference";

export interface TicketTier {
  id: string;
  name: string;
  perks: string;
  /** Price in Toman. */
  price: number;
  capacity: number;
  sold: number;
  /** Seat numbers (1..capacity) that are already sold. `sold` is always `taken.length`. */
  taken: number[];
}

export interface EventItem {
  id: string;
  title: string;
  artist: string;
  category: Category;
  city: string;
  venue: string;
  address: string;
  startsAt: string;
  image: string;
  imageCredit: string;
  description: string;
  featured: boolean;
  status: "published" | "draft";
  tiers: TicketTier[];
}

/** tierId -> chosen seat numbers */
export type Selection = Record<string, number[]>;

export interface BookingLine {
  tierId: string;
  tierName: string;
  unitPrice: number;
  quantity: number;
  seats: number[];
}

export type BookingStatus = "pending" | "paid" | "failed" | "cancelled";

export interface Booking {
  id: string;
  code: string;
  userId: string;
  eventId: string;
  eventTitle: string;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  lines: BookingLine[];
  subtotal: number;
  fee: number;
  total: number;
  status: BookingStatus;
  paymentRef: string;
  createdAt: string;
}

export type TicketStatus = "valid" | "used" | "void";

/** A ticket keeps a snapshot of the event so it stays correct even if the event is edited. */
export interface Ticket {
  id: string;
  code: string;
  bookingId: string;
  userId: string;
  eventId: string;
  eventTitle: string;
  artist: string;
  holderName: string;
  venue: string;
  city: string;
  startsAt: string;
  image: string;
  tierName: string;
  gate: number;
  row: number;
  seat: number;
  status: TicketStatus;
}

export type TicketCheck = Pick<
  Ticket,
  "code" | "eventTitle" | "holderName" | "venue" | "city" | "startsAt" | "tierName" | "status"
>;

export interface Review {
  id: string;
  eventId: string;
  userId: string;
  userName: string;
  rating: number;
  comment: string;
  status: "visible" | "hidden";
  createdAt: string;
}

export interface Survey {
  id: string;
  userId: string;
  bookingId: string;
  /** 1..5 */
  satisfaction: number;
  /** 1..5 */
  ease: number;
  /** 0..10, used for Net Promoter Score */
  recommend: number;
  comment: string;
  createdAt: string;
}

export interface RegisterInput {
  fullName: string;
  email: string;
  phone: string;
  city: string;
  password: string;
}
