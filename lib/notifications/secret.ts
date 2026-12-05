// Checking the shared secret of the routes that have no session.
import { createHash, timingSafeEqual } from "node:crypto";

const hash = (value: string) => createHash("sha256").update(value).digest();

/** Takes the same time whatever differs. Nothing matches a secret that is not set. */
export function matchesSecret(given: string | null, expected: string | undefined): boolean {
  return !!expected && given !== null && timingSafeEqual(hash(given), hash(expected));
}
