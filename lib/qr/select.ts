export type QueryValue = string | string[] | undefined;

/** A query parameter as a list; empty values (the "all stores" option) are dropped. */
export const queryList = (value: QueryValue): string[] => [value ?? []].flat().filter(Boolean);

/**
 * The fridges asked for by ?customer= and ?equipment=. No parameter means no restriction;
 * an unknown or malformed id matches nothing, so a broken link never prints every sticker.
 */
export function pickFridges<Row extends { id: string; customer_id: string }>(
  rows: Row[],
  customer: QueryValue,
  equipment: QueryValue,
): Row[] {
  const stores = queryList(customer);
  const ids = queryList(equipment);
  return rows.filter(
    (row) =>
      (stores.length === 0 || stores.includes(row.customer_id)) &&
      (ids.length === 0 || ids.includes(row.id)),
  );
}
