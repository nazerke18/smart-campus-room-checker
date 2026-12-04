import type { Booking } from "@/lib/booking";

// Fictional "current time" on the fictional day, in minutes after midnight.
// 09:00 = 540
export const CURRENT_FICTIONAL_MIN = 540;

// Fictional existing bookings (minutes after midnight, half-open [start, end)).
export const EXISTING_BOOKINGS: readonly Booking[] = [
  { start: 600, end: 660, title: "Existing Booking (10:00 AM – 11:00 AM)" },
];
