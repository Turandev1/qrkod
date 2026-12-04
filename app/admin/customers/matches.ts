// Dotted and dotless i are folded together, so "KLIMASAN" is found by "klimasan".
const fold = (text: string) => text.toLocaleLowerCase("az").replaceAll("ı", "i");

/** Does any of the values contain the search text? An empty search matches everything. */
export function matches(query: string, ...values: (string | null | undefined)[]): boolean {
  const needle = fold(query);
  return values.some((value) => fold(value ?? "").includes(needle));
}
