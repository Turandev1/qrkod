import QRCode from "qrcode";

/**
 * Level H keeps a scratched sticker readable; margin is the 4-module quiet zone.
 * Colours are fixed so the page theme cannot invert the code.
 */
const options = {
  errorCorrectionLevel: "H",
  margin: 4,
  color: { dark: "#000000", light: "#ffffff" },
} as const;

export const qrSvg = (text: string) => QRCode.toString(text, { ...options, type: "svg" });

/** The same code as a PNG data: URL, for copying and sharing. */
export const qrPng = (text: string) => QRCode.toDataURL(text, { ...options, width: 600 });
