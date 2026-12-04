import { SectionPlaceholder } from "@/components/section-placeholder";
import { requirePermission } from "@/lib/auth/session";
import { az } from "@/lib/i18n/az";

export default async function DispatchPage() {
  const user = await requirePermission("tickets.view");
  return <SectionPlaceholder title={az.sections.dispatch} user={user} />;
}
