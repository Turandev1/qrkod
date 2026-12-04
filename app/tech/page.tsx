import { SectionPlaceholder } from "@/components/section-placeholder";
import { requirePermission } from "@/lib/auth/session";
import { az } from "@/lib/i18n/az";

export default async function TechPage() {
  const user = await requirePermission("tickets.work");
  return <SectionPlaceholder title={az.sections.tech} user={user} />;
}
