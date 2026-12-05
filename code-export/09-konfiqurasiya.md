# Konfiqurasiya və skriptlər

## `.env.example`

```bash
# Local values: `pnpm db:status`. Never commit .env.local.
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
# Server only. Bypasses RLS.
SUPABASE_SERVICE_ROLE_KEY=
# Public address printed into the QR codes (https://your-domain). Choose it BEFORE printing.
# To scan with a phone during development: this computer's LAN address, e.g. http://192.168.1.10:3000
APP_URL=http://localhost:3000
```

## `eslint.config.mjs`

```js
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
```

## `next.config.ts`

```ts
import type { NextConfig } from "next";

// `next dev` refuses its scripts to any host but localhost, so a phone that opens the site
// at APP_URL would get a form that never becomes active. Has no effect on a production build.
const appUrl = process.env.APP_URL ?? "http://192.168.1.64";

// Every page depends on the signed-in user, so Cache Components stays off: with it,
// a denied page would answer 200 instead of a real redirect or 404.
const nextConfig: NextConfig = {
  allowedDevOrigins: URL.canParse(appUrl) ? [new URL(appUrl).hostname] : [],
};

export default nextConfig;
```

## `package.json`

```json
{
  "name": "qrkodservis",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "eslint",
    "test": "vitest run --project unit",
    "test:rbac": "vitest run --project rbac",
    "typecheck": "tsc --noEmit",
    "create-super-admin": "node --env-file=.env.local scripts/create-super-admin.mjs",
    "db:start": "sh scripts/supabase.sh start",
    "db:stop": "sh scripts/supabase.sh stop",
    "db:reset": "sh scripts/supabase.sh db reset",
    "db:status": "sh scripts/supabase.sh status -o env",
    "db:types": "sh scripts/supabase.sh gen types typescript --local > lib/supabase/database.types.ts"
  },
  "dependencies": {
    "@supabase/ssr": "^0.12.7",
    "@supabase/supabase-js": "^2.120.0",
    "next": "16.5.0",
    "qrcode": "^1.5.4",
    "react": "19.3.1",
    "react-dom": "19.3.1",
    "server-only": "^0.0.1"
  },
  "devDependencies": {
    "@types/node": "^24.19.4",
    "@types/qrcode": "^1.5.6",
    "@types/react": "^19",
    "@types/react-dom": "^19",
    "eslint": "^9.39.5",
    "eslint-config-next": "16.5.0",
    "supabase": "^3.5.0",
    "typescript": "^5",
    "vitest": "^5.1.2"
  },
  "packageManager": "pnpm@12.23.0",
  "engines": {
    "node": ">=24"
  }
}
```

## `pnpm-workspace.yaml`

```yaml
allowBuilds:
  sharp: false
  unrs-resolver: false
```

## `scripts/create-super-admin.mjs`

```js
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
```

## `scripts/podman/docker`

```
#!/bin/sh
# Podman's Docker-compatible API applies a process limit of 0 when the Docker CLI
# sends none, so containers cannot fork. Lift the limit on every new container.
real=/usr/bin/docker
case "$1" in
  run | create)
    cmd=$1
    shift
    exec "$real" "$cmd" --pids-limit -1 "$@"
    ;;
  container)
    case "$2" in
      run | create)
        cmd=$2
        shift 2
        exec "$real" container "$cmd" --pids-limit -1 "$@"
        ;;
    esac
    ;;
esac
exec "$real" "$@"
```

## `scripts/supabase.sh`

```bash
#!/bin/sh
# Runs the Supabase CLI. Without access to a Docker daemon it uses rootless Podman.
if ! docker info >/dev/null 2>&1; then
  systemctl --user start podman.socket || exit 1
  export DOCKER_HOST="unix:///run/user/$(id -u)/podman/podman.sock"
  PATH="$(cd "$(dirname "$0")/podman" && pwd):$PATH"
fi
exec supabase "$@"
```

## `tests/empty.ts`

```ts
export {};
```

## `tsconfig.json`

```json
{
  "compilerOptions": {
    "target": "ES2017",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "react-jsx",
    "incremental": true,
    "plugins": [
      {
        "name": "next"
      }
    ],
    "paths": {
      "@/*": ["./*"]
    }
  },
  "include": [
    "next-env.d.ts",
    "**/*.ts",
    "**/*.tsx",
    ".next/types/**/*.ts",
    ".next/dev/types/**/*.ts",
    "**/*.mts"
  ],
  "exclude": ["node_modules"]
}
```

## `vitest.config.mts`

```
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
    alias: {
      // "server-only" throws outside the React server bundle; tests run in plain Node.
      "server-only": fileURLToPath(new URL("./tests/empty.ts", import.meta.url)),
    },
  },
  test: {
    projects: [
      { extends: true, test: { name: "unit", include: ["tests/unit/**/*.test.ts"] } },
      {
        extends: true,
        // Needs a running local Supabase; files share one database, so they run one at a time.
        test: { name: "rbac", include: ["tests/rbac/**/*.test.ts"], fileParallelism: false },
      },
    ],
  },
});
```
