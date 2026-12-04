"use client";

import { startTransition, useActionState, useEffect, useRef } from "react";
import type { FormState } from "@/lib/forms";
import { az } from "@/lib/i18n/az";

/**
 * A form around a server action. It keeps what was typed when the action returns an error
 * (a plain <form action> would reset the fields) and shows the error or success message.
 */
export function ActionForm({
  action,
  submitLabel,
  confirm,
  className = "form",
  buttonClassName,
  resetOnSuccess = false,
  children,
}: {
  action: (previous: FormState, data: FormData) => Promise<FormState>;
  submitLabel: string;
  /** Asked before submitting, e.g. for archiving. */
  confirm?: string;
  className?: string;
  buttonClassName?: string;
  resetOnSuccess?: boolean;
  children?: React.ReactNode;
}) {
  const [state, dispatch, pending] = useActionState<FormState, FormData>(action, {});
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (resetOnSuccess && state.ok) form.current?.reset();
  }, [resetOnSuccess, state]);

  return (
    <form
      ref={form}
      className={className}
      action={dispatch}
      onSubmit={(event) => {
        event.preventDefault();
        if (confirm && !window.confirm(confirm)) return;
        const data = new FormData(event.currentTarget);
        startTransition(() => dispatch(data));
      }}
    >
      {children}
      {state.error && (
        <p className="error" role="alert">
          {state.error}
        </p>
      )}
      {state.ok && (
        <p className="success" role="status">
          {state.ok}
        </p>
      )}
      <button type="submit" className={buttonClassName} disabled={pending}>
        {pending ? az.common.pending : submitLabel}
      </button>
    </form>
  );
}
