"use client";

import { useActionState } from "react";
import { az } from "@/lib/i18n/az";
import { signIn, type LoginState } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(signIn, {});

  return (
    <form className="form" action={action}>
      <label>
        {az.auth.identifier}
        <input
          name="identifier"
          type="text"
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          defaultValue={state.identifier}
          required
        />
      </label>
      <label>
        {az.auth.password}
        <input name="password" type="password" autoComplete="current-password" required />
      </label>
      {state.error && (
        <p className="error" role="alert">
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending}>
        {pending ? az.auth.pending : az.auth.submit}
      </button>
    </form>
  );
}
