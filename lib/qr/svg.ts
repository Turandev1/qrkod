import QRCode from "qrcode";

/**
 * Level H keeps a scratched sticker readable; margin is the 4-module quiet zone.
 * Colours are fixed so the page theme cannot invert the code.
 */
export const qrSvg = (text: string) =>
  QRCode.toString(text, {
    type: "svg",
    errorCorrectionLevel: "H",
    margin: 4,
    color: { dark: "#000000", light: "#ffffff" },
  });
