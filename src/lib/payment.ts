// Payment is kept behind one small interface so a real gateway can replace the simulator.
//
// To plug in a real gateway (ZarinPal, IDPay, Stripe, ...):
//   1. Implement PaymentGateway: `start` calls your own server route, which asks the
//      provider for a payment URL and returns it.
//   2. The provider redirects back to a server route that VERIFIES the payment with the
//      provider, then marks the booking as paid using the Supabase service-role key.
//   3. Revoke `pay_booking` from the browser (see the note in supabase/schema.sql).
import type { Booking } from "./types";

export interface PaymentGateway {
  id: string;
  name: string;
  /** Returns the URL the browser should go to in order to pay. */
  start(booking: Booking): Promise<{ redirectUrl: string }>;
}

export const simulatedGateway: PaymentGateway = {
  id: "simulated",
  name: "درگاه آزمایشی ایونتورا",
  async start(booking) {
    return { redirectUrl: `/pay/${booking.id}` };
  },
};

export const gateway: PaymentGateway = simulatedGateway;
