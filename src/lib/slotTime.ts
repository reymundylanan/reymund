// Booking time slots are labels like "9:30 AM" on a calendar day built in
// the browser's local time. These helpers decide whether a slot has
// already started, so the booking form can disable it.

/** Local Date for `time` ("h:mm AM/PM") on `date`'s calendar day. */
export function slotStart(date: Date, time: string): Date {
  const [clock, meridiem] = time.trim().split(" ");
  const [h, m] = clock.split(":").map(Number);
  let hour24 = h % 12;
  if (meridiem?.toUpperCase() === "PM") hour24 += 12;
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), hour24, m, 0, 0);
}

/** True when the slot starts at or before `now` — i.e. it can no longer be
 * booked. Future days are never affected by today's clock. */
export function isSlotPast(date: Date, time: string, now: Date): boolean {
  return slotStart(date, time).getTime() <= now.getTime();
}

/** The spa's own clock: `d` as Philippine wall-clock time, in a Date whose
 * local fields (hours, day, ...) read as Manila time. Booking slots and
 * "today" follow the spa, not the device (a client abroad or with a wrong
 * clock zone otherwise sees the wrong slots as passed or open). */
export function toManilaClock(d: Date): Date {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
    hourCycle: "h23",
  }).formatToParts(d);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  return new Date(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"));
}

export function manilaNow(): Date {
  return toManilaClock(new Date());
}
