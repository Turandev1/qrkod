import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

export interface Technician {
  id: string;
  fullName: string;
  phone: string | null;
}

/** Who can be given a ticket. Check the caller's tickets.view or tickets.assign first. */
export async function listAssignableTechnicians(): Promise<Technician[]> {
  const { data, error } = await createAdminClient().rpc("assignable_technicians");
  if (error) throw new Error("Could not read the technicians", { cause: error });
  return data.map((t) => ({ id: t.id, fullName: t.full_name, phone: t.phone }));
}
