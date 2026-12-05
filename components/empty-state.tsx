import type { ReactNode } from "react";

export function EmptyState({
  icon = "📭",
  title,
  text,
  action,
}: {
  icon?: string;
  title: string;
  text?: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty" role="status">
      <div className="empty__icon" aria-hidden>{icon}</div>
      <p className="empty__title">{title}</p>
      {text && <p className="empty__text">{text}</p>}
      {action}
    </div>
  );
}