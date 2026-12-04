export type Slot = { start: number; end: number };

export type Booking = Slot & { title: string };

export type RequestInput = { startMin: number | null; endMin: number | null };

export type BookingContext = {
  now: number;
  blocked: boolean;
  bookings: readonly Booking[];
};

export type AvailabilityVerdict = {
  status: "available" | "unavailable";
  reason: string;
  detail?: string;
  slot?: Slot;
};

export function toMinutes(hhmm: string): number | null {
  const m = /^(\d{2}):(\d{2})$/.exec(hhmm.trim());
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return null;
  return h * 60 + min;
}

export function formatClock(min: number): string {
  if (min === 1440) return "12:00 AM";
  let h = Math.floor(min / 60);
  const m = min % 60;
  const ampm = h >= 12 ? "PM" : "AM";
  h = h % 12;
  if (h === 0) h = 12;
  return `${h}:${String(m).padStart(2, "0")} ${ampm}`;
}

export function overlaps(a: Slot, b: Slot): boolean {
  // Touching endpoints are allowed.
  return a.start < b.end && b.start < a.end;
}

export function findBookingConflict<T extends Slot>(
  candidate: Slot,
  bookings: readonly T[]
): T | undefined {
  return bookings.find((booking) => overlaps(candidate, booking));
}

export function checkAvailability(
  input: RequestInput,
  context: BookingContext
): AvailabilityVerdict {
  const { startMin: s, endMin: e } = input;

  // AC1: integer minutes after midnight, 0 <= start < end <= 1440
  if (s == null) {
    return { status: "unavailable", reason: "Enter a valid start time (HH:MM)." };
  }
  if (e == null) {
    return { status: "unavailable", reason: "Enter a valid end time (HH:MM)." };
  }
  if (s < 0 || e > 1440) {
    return {
      status: "unavailable",
      reason: "Times must fall between 00:00 and 24:00.",
      detail: "Start and end are measured in minutes after midnight.",
    };
  }
  if (s >= e) {
    return { status: "unavailable", reason: "End time must be later than the start time." };
  }
  // AC1: start must be strictly after the current fictional time.
  if (s <= context.now) {
    return {
      status: "unavailable",
      reason: `Start time must be after the current fictional time (${formatClock(context.now)}).`,
    };
  }

  // AC2: duration must not exceed 120 minutes.
  const dur = e - s;
  if (dur > 120) {
    return {
      status: "unavailable",
      reason: `Invalid booking duration: ${dur} minutes requested. The maximum allowed duration is 120 minutes.`,
      detail: "Exactly 120 minutes (2 hours) is allowed.",
    };
  }

  const slot = { start: s, end: e };

  // AC3: if the room is blocked, every request is unavailable.
  if (context.blocked) {
    return {
      status: "unavailable",
      reason: "This room is blocked and cannot be booked right now.",
      detail: "The room is under maintenance for the entire fictional day.",
      slot,
    };
  }

  // AC4: reject any request that overlaps an existing booking.
  const clash = findBookingConflict(slot, context.bookings);
  if (clash) {
    return {
      status: "unavailable",
      reason: `This time overlaps the existing booking from ${formatClock(
        clash.start
      )} to ${formatClock(clash.end)}.`,
      detail: "Touching endpoints are allowed, but any overlap makes the slot unavailable.",
      slot,
    };
  }

  // AC5: available. Existing bookings are never modified.
  return {
    status: "available",
    reason: "The room is available for the requested time.",
    detail: `Slot length: ${dur} minute${dur === 1 ? "" : "s"}.`,
    slot,
  };
}

