import { SectionPlaceholder } from "@/components/section-placeholder";
import { requirePermission } from "@/lib/auth/session";
import { az } from "@/lib/i18n/az";

export default async function ReportsPage() {
  const user = await requirePermission("reports.view");
  return <SectionPlaceholder title={az.sections.reports} user={user} />;
}
