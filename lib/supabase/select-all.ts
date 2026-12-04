// The API returns at most 1000 rows (max_rows), silently. Lists read in pages instead.
const PAGE = 500;

/**
 * All rows of a query. Order it by something unique so pages do not overlap:
 *   selectAll((from, to) => db.from("customers").select("*").order("name").order("id").range(from, to))
 */
export async function selectAll<Row>(
  page: (from: number, to: number) => PromiseLike<{ data: Row[] | null; error: unknown }>,
): Promise<Row[]> {
  const rows: Row[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await page(from, from + PAGE - 1);
    if (error || !data) throw new Error("Could not read the list", { cause: error });
    rows.push(...data);
    if (data.length < PAGE) return rows;
  }
}
