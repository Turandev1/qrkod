"use client";

import { useActionState, useEffect, useRef } from "react";
import { az } from "@/lib/i18n/az";
import { signIn, type LoginState } from "./actions";
import styles from "./auth.module.css";

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(
    signIn,
    {}
  );
  const errorRef = useRef<HTMLParagraphElement>(null);

  // Xəta görünəndə ekran oxuyucusu və klaviatura üçün fokus xəta üzərinə.
  useEffect(() => {
    if (state.error) errorRef.current?.focus();
  }, [state.error]);

  const invalid = state.error ? true : undefined;
  const describedBy = state.error ? "login-error" : undefined;

  return (
    <form className={`form ${styles.formCard}`} action={action}>
      <div className={styles.field}>
        <label htmlFor="identifier">{az.auth.identifier}</label>
        <input
          id="identifier"
          name="identifier"
          type="text"
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          defaultValue={state.identifier}
          aria-invalid={invalid}
          aria-describedby={describedBy}
          disabled={pending}
          required
        />
      </div>

      <div className={styles.field}>
        <label htmlFor="password">{az.auth.password}</label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          aria-invalid={invalid}
          aria-describedby={describedBy}
          disabled={pending}
          required
        />
      </div>

      {state.error && (
        <p
          id="login-error"
          ref={errorRef}
          className={styles.error}
          role="alert"
          tabIndex={-1}
        >
          {state.error}
        </p>
      )}

      <button
        type="submit"
        className={styles.submit}
        disabled={pending}
        aria-busy={pending}
      >
        {pending ? az.auth.pending : az.auth.submit}
      </button>
    </form>
  );
}