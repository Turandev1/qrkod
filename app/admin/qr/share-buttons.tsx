"use client";

import { useState } from "react";
import { azQr } from "@/lib/i18n/az-qr";
import styles from "./qr.module.css";

/** Copying and sharing one QR code. Browsers allow both only on https or localhost. */
export function ShareButtons({
  code,
  store,
  url,
  png,
}: {
  code: string;
  store: string;
  url: string;
  /** The code as a data: URL. */
  png: string;
}) {
  const [status, setStatus] = useState("");

  async function attempt(action: () => Promise<void>, done: string, failed: string) {
    setStatus("");
    try {
      await action();
      setStatus(done);
    } catch (error) {
      // The user closed the share window.
      if (error instanceof DOMException && error.name === "AbortError") return;
      console.error("Could not copy or share the QR code:", error);
      setStatus(failed);
    }
  }

  const image = async () => (await fetch(png)).blob();

  // The promise goes into ClipboardItem as is: Safari refuses a write that starts after an await.
  const copyImage = () =>
    navigator.clipboard.write([new ClipboardItem({ "image/png": image() })]);

  async function share() {
    const file = new File([await image()], `${code}.png`, { type: "image/png" });
    const message = { title: code, text: `${code} - ${store}\n${url}` };
    const withFile = { ...message, files: [file] };
    await navigator.share(navigator.canShare?.(withFile) ? withFile : message);
  }

  return (
    <div className={`no-print ${styles.share}`}>
      <button
        type="button"
        className="secondary"
        onClick={() => attempt(copyImage, azQr.imageCopied, azQr.copyFailed)}
      >
        {azQr.copyImage}
      </button>
      <button
        type="button"
        className="secondary"
        onClick={() =>
          attempt(() => navigator.clipboard.writeText(url), azQr.linkCopied, azQr.copyFailed)
        }
      >
        {azQr.copyLink}
      </button>
      <button type="button" className="secondary" onClick={() => attempt(share, "", azQr.shareFailed)}>
        {azQr.share}
      </button>
      <p role="status">{status}</p>
    </div>
  );
}
