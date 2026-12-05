import type { CurrentUser } from "./types";

/** The first page a signed-in user lands on, by permission. */
export function homePathFor({ permissions }: Pick<CurrentUser, "permissions">): string {
  if (permissions.has("users.view")) return "/admin";
  if (permissions.has("tickets.view")) return "/admin/requests";
  if (permissions.has("tickets.work")) return "/tech";
  return "/";
}
