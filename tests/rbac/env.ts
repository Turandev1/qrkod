import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";

const LOCAL_HOSTS = ["127.0.0.1", "localhost"];

/** These tests write with service_role, so anything but a local Supabase is refused. */
export function assertLocalUrl(url: string): string {
  const { hostname } = new URL(url);
  if (!LOCAL_HOSTS.includes(hostname)) {
    throw new Error(`RBAC tests run only against a local Supabase, not "${hostname}".`);
  }
  return url;
}

export function loadEnv() {
  const file = parseEnv(readFileSync(new URL("../../.env.local", import.meta.url), "utf8"));
  const required = (name: string) => {
    const value = file[name];
    if (!value) throw new Error(`Missing ${name} in .env.local`);
    return value;
  };
  return {
    url: assertLocalUrl(required("NEXT_PUBLIC_SUPABASE_URL")),
    publishableKey: required("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"),
    serviceRoleKey: required("SUPABASE_SERVICE_ROLE_KEY"),
  };
}
