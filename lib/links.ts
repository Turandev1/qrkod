export const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, "")}`;

/** A map search for the store's coordinates, or for its address when it has none. */
export function mapUrl(store: { address: string; lat: number | null; lng: number | null }) {
  const place =
    store.lat !== null && store.lng !== null ? `${store.lat},${store.lng}` : store.address;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`;
}
