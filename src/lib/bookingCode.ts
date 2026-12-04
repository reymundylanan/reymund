// Booking codes: 6 characters, always the full length, no look-alike letters
// (no 0/O or 1/I), from the browser's secure random source. The database
// rejects a code that's already used (unique booking_code), so callers retry.

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // 32 characters: every byte maps evenly

export function newBookingCode(length = 6): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("");
}

/** The insert failed only because that booking code is already taken. */
export function isDuplicateBookingCode(error: { code?: string; message?: string; details?: string } | null | undefined): boolean {
  return !!error && error.code === "23505" && /booking_code/.test(`${error.message ?? ""} ${error.details ?? ""}`);
}
