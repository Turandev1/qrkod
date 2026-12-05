import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

export interface Technician {
  id: string;
  fullName: string;
  phone: string | null;
  /** False: the technician gets no message when assigned. */
  telegramConnected: boolean;
}

/** Who can be given a ticket. Check the caller's tickets.view or tickets.assign first. */
export async function listAssignableTechnicians(): Promise<Technician[]> {
  const db = createAdminClient();
  // At once, not one after the other: each is a round trip to the database.
  const [{ data, error }, connected] = await Promise.all([
    db.rpc("assignable_technicians"),
    db.from("profiles").select("id").not("telegram_chat_id", "is", null),
  ]);
  if (error) throw new Error("Could not read the technicians", { cause: error });
  if (connected.error) {
    throw new Error("Could not read the technicians", { cause: connected.error });
  }
  const ids = new Set(connected.data.map((p) => p.id));
  return data.map((t) => ({
    id: t.id,
    fullName: t.full_name,
    phone: t.phone,
    telegramConnected: ids.has(t.id),
  }));
}
