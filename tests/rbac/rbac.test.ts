// Permission and RLS tests through the real API against the local Supabase.
// One test file on purpose: each user signs in once per run (Auth rate limits password
// sign-ins). The tests themselves are in ./suites.
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { assertLocalUrl } from "./env";
import { cleanup, createWorld, type World } from "./fixtures";
import { accessTests } from "./suites/access";
import { functionTests } from "./suites/functions";
import { managementTests } from "./suites/management";
import { notificationTests } from "./suites/notifications";
import { readTests } from "./suites/reads";
import { openTicketTests } from "./suites/tickets";
import { workflowTests } from "./suites/workflow";
import { writeTests } from "./suites/writes";

describe("local-only guard", () => {
  test.each(["http://127.0.0.1:54321", "http://localhost:54321"])("accepts %s", (url) => {
    expect(assertLocalUrl(url)).toBe(url);
  });

  test.each([
    "https://abcdefgh.supabase.co",
    "http://127.0.0.1.example.com",
    "http://localhost@example.com",
  ])("refuses %s", (url) => {
    expect(() => assertLocalUrl(url)).toThrow("local");
  });
});

describe("rbac", () => {
  let world: World | undefined;
  const get = () => world!;

  beforeAll(async () => {
    world = await createWorld();
  }, 60_000);

  afterAll(async () => {
    // createWorld cleans up after itself when it fails.
    if (world) await cleanup(world.admin);
  }, 60_000);

  functionTests(get);
  readTests(get);
  writeTests(get);
  accessTests(get);
  openTicketTests(get);
  workflowTests(get);
  notificationTests(get);
  managementTests(get);
});
