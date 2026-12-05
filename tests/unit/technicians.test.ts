import { expect, test, vi } from "vitest";
import { createAdminClient } from "@/lib/supabase/admin";
import { listAssignableTechnicians } from "@/lib/tickets/technicians";

vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: vi.fn() }));

test("reads both lists at once and marks who has Telegram", async () => {
  const asked: string[] = [];
  let answer!: (value: unknown) => void;
  vi.mocked(createAdminClient).mockReturnValue({
    rpc: (name: string) => {
      asked.push(name);
      return new Promise((resolve) => (answer = resolve));
    },
    from: (table: string) => ({
      select: () => ({
        not: async () => {
          asked.push(table);
          // "other" is connected but cannot be given a ticket.
          return { data: [{ id: "b" }, { id: "other" }], error: null };
        },
      }),
    }),
  } as never);

  const list = listAssignableTechnicians();
  // The second query did not wait for the first one's answer.
  await vi.waitFor(() => expect(asked).toEqual(["assignable_technicians", "profiles"]));
  answer({
    data: [
      { id: "a", full_name: "A", phone: null },
      { id: "b", full_name: "B", phone: "+994500000000" },
    ],
    error: null,
  });

  await expect(list).resolves.toEqual([
    { id: "a", fullName: "A", phone: null, telegramConnected: false },
    { id: "b", fullName: "B", phone: "+994500000000", telegramConnected: true },
  ]);
});
