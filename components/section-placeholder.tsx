import { az } from "@/lib/i18n/az";

export function SectionPlaceholder({ title }: { title: string }) {
  return (
    <>
      <div className="page-head">
        <h1>{title}</h1>
      </div>
      <div className="card">
        <p className="muted">{az.sections.comingSoon}</p>
      </div>
    </>
  );
}
