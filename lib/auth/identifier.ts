// Supabase Auth signs users in by e-mail. Staff who log in with a phone number
// (technicians) get an internal address derived from it, so no SMS provider is needed.
export const PHONE_EMAIL_DOMAIN = "phone.qrservis.local";

/** Azerbaijani number in any common spelling to "+994XXXXXXXXX", otherwise null. */
export function normalizePhone(input: string): string | null {
  if (!/^\+?[\d\s()-]+$/.test(input.trim())) return null;
  const digits = input.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("994")) return `+${digits}`;
  if (digits.length === 10 && digits.startsWith("0")) return `+994${digits.slice(1)}`;
  if (digits.length === 9 && !digits.startsWith("0")) return `+994${digits}`;
  return null;
}

/** What the login form accepts (e-mail or phone) to the Supabase Auth e-mail. */
export function loginEmail(identifier: string): string | null {
  const value = identifier.trim();
  if (value.includes("@")) {
    const email = value.toLowerCase();
    // The internal domain is reachable only through the phone number.
    return email.endsWith(`@${PHONE_EMAIL_DOMAIN}`) ? null : email;
  }
  const phone = normalizePhone(value);
  return phone ? `${phone.slice(1)}@${PHONE_EMAIL_DOMAIN}` : null;
}
