export interface QrBase {
  base: string;
  /** Local or plain-http address: such a sticker must not go on a real fridge. */
  testOnly: boolean;
}

const LOCAL_HOST = /^(.+\.)?localhost$|^127(\.\d+){3}$|^0\.0\.0\.0$|^\[::1\]$/;

/** The address to print into the codes, or null when APP_URL cannot be used. */
export function parseQrBase(value: string | undefined): QrBase | null {
  if (!value || !URL.canParse(value)) return null;
  const url = new URL(value);
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;
  // The app serves /s/<token> at the root only: anything more would print dead codes.
  if (url.username || url.password || url.search || url.hash) return null;
  if (!/^\/+$/.test(url.pathname)) return null;
  return {
    base: url.origin,
    testOnly: url.protocol === "http:" || LOCAL_HOST.test(url.hostname),
  };
}

export const stickerUrl = (base: string, token: string) => `${base}/s/${token}`;
