import "server-only";
import type { ReportTicket } from "@/lib/reports/calculate";
import { selectAll } from "@/lib/supabase/select-all";
import { createClient } from "@/lib/supabase/server";

/**
 * Every current ticket, as the signed-in user sees it (RLS): the page needs more than the
 * chosen period, for the previous period, the filter lists and the repeated breakdowns.
 * Check reports.view and tickets.view first.
 */
export async function readReportTickets(): Promise<ReportTicket[]> {
  const supabase = await createClient();
  const rows = await selectAll((first, last) =>
    supabase
      .from("tickets")
      // One literal: the result's type is read from it.
      .select(
        "number, status, fault_type, created_at, accepted_at, assigned_at, completed_at, closed_at, customer_id, equipment_id, technician_id, customers(name), equipment(code, model), technician:profiles!technician_id(full_name)",
      )
      .is("deleted_at", null)
      .order("number")
      .range(first, last),
  );
  return rows.map((row) => ({
    number: row.number,
    status: row.status,
    faultType: row.fault_type,
    createdAt: row.created_at,
    acceptedAt: row.accepted_at,
    assignedAt: row.assigned_at,
    completedAt: row.completed_at,
    closedAt: row.closed_at,
    storeId: row.customer_id,
    storeName: row.customers?.name ?? null,
    equipmentId: row.equipment_id,
    equipmentCode: row.equipment?.code ?? null,
    equipmentModel: row.equipment?.model ?? null,
    technicianId: row.technician_id,
    technicianName: row.technician?.full_name ?? null,
  }));
}
