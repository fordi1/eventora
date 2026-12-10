import { expect, it } from "vitest";
import { formatDate, formatLongDate } from "@/lib/format";

it("writes Persian dates in day-month-year order", () => {
  expect(formatDate("2027-02-04T20:30:00+03:30")).toBe("۱۵ بهمن ۱۴۰۵");
  expect(formatLongDate("2027-02-04T20:30:00+03:30")).toBe("پنجشنبه ۱۵ بهمن ۱۴۰۵");
});
