import { SectionPlaceholder } from "@/components/section-placeholder";
import { requirePermission } from "@/lib/auth/session";
import { az } from "@/lib/i18n/az";

export default async function AdminPage() {
  const user = await requirePermission("users.view");
  return <SectionPlaceholder title={az.sections.admin} user={user} />;
}
