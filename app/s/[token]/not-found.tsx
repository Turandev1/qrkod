import { az } from "@/lib/i18n/az";
import { azRequest } from "@/lib/i18n/az-request";
import styles from "../request.module.css";

// A scanned sticker of an archived or unknown fridge.
export default function NotFound() {
  return (
    <main className={`page ${styles.page}`}>
      <h1>{az.publicPage.title}</h1>
      <p>{azRequest.errors.not_found}</p>
    </main>
  );
}