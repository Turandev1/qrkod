/** What every form action returns. A successful create usually redirects instead. */
export interface FormState {
  error?: string;
  ok?: string;
}

/** A trimmed text field; "" when it is missing. */
export function field(data: FormData, name: string): string {
  const value = data.get(name);
  return typeof value === "string" ? value.trim() : "";
}

export const isUuid = (value: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
