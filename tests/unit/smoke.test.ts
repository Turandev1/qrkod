import { expect, test } from "vitest";
import { az } from "@/lib/i18n/az";

test("test setup resolves project imports", () => {
  expect(az.appName).toBeTruthy();
});
