// Creates the first super admin. The owner runs it once and types the password:
//   node --env-file=.env.local scripts/create-super-admin.mjs
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { createClient } from "@supabase/supabase-js";

const MIN_PASSWORD_LENGTH = 8;
// PHONE_EMAIL_DOMAIN in lib/auth/identifier.ts: the login form rejects it as an e-mail.
const PHONE_EMAIL_SUFFIX = "@phone.qrservis.local";

class Refusal extends Error {}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

// Terminal echo goes through this stream, so it can be switched off for the password.
let muted = false;
const output = new Writable({
  write(chunk, encoding, done) {
    if (!muted) process.stdout.write(chunk, encoding);
    done();
  },
});

async function askHidden(rl, question) {
  process.stdout.write(question);
  muted = true;
  try {
    return await rl.question("");
  } finally {
    muted = false;
    process.stdout.write("\n");
  }
}

async function main() {
  if (!url || !serviceRoleKey) {
    throw new Refusal("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required.");
  }
  const supabase = createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  console.log(`Supabase: ${url}`);




  const role = await supabase.from("roles").select("id").eq("key", "super_admin").single();
  if (role.error) throw new Error(`Could not read the super_admin role: ${role.error.message}`);

  // Deactivated and archived ones count too: this script only creates the very first.
  const existing = await supabase.from("profiles").select("id").eq("role_id", role.data.id).limit(1);
  if (existing.error) throw new Error(`Could not read profiles: ${existing.error.message}`);
  if (existing.data.length > 0) throw new Refusal("A super admin already exists. Nothing was changed.");

  if (!process.stdin.isTTY) throw new Refusal("Run this in an interactive terminal.");
  // historySize 0: the arrow keys must not bring the password back at a later prompt.
  const rl = createInterface({ input: process.stdin, output, terminal: true, historySize: 0 });
  let email, fullName, password;
  try {
    email = (await rl.question("E-mail: ")).trim().toLowerCase();
    if (!email.includes("@") || email.endsWith(PHONE_EMAIL_SUFFIX)) {
      throw new Refusal("That is not a usable e-mail address.");
    }

    fullName = (await rl.question("Full name: ")).trim();
    if (!fullName) throw new Refusal("The full name is required.");

    password = await askHidden(rl, `Password (at least ${MIN_PASSWORD_LENGTH} characters): `);
    if (password.length < MIN_PASSWORD_LENGTH) {
      throw new Refusal(`The password must have at least ${MIN_PASSWORD_LENGTH} characters.`);
    }
    if ((await askHidden(rl, "Password again: ")) !== password) {
      throw new Refusal("The passwords do not match.");
    }
  } finally {
    rl.close();
  }

  const created = await supabase.auth.admin.createUser({ email, password, email_confirm: true });
  if (created.error) throw new Error(`Could not create the account: ${created.error.message}`);
  const { id } = created.data.user;

  const profile = await supabase
    .from("profiles")
    .insert({ id, full_name: fullName, role_id: role.data.id });
  if (profile.error) {
    const removed = await supabase.auth.admin.deleteUser(id);
    const leftover = removed.error
      ? ` The auth user ${id} could not be removed (${removed.error.message}); delete it by hand.`
      : " The auth user was removed again.";
    throw new Error(`Could not create the profile: ${profile.error.message}.${leftover}`);
  }

  console.log(`Super admin created: ${email}`);
}

try {
  await main();
} catch (error) {
  if (error.name === "AbortError") console.error("\nCancelled. Nothing was changed.");
  else console.error(error instanceof Refusal ? error.message : error);
  process.exitCode = 1;
}
