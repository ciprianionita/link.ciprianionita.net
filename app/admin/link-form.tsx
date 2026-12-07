"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import type { ActionState } from "@/lib/admin-ops";
import { createLinkAction } from "./actions";
import { CopyButton } from "./copy-button";

const input =
  "w-full rounded-md border border-black/20 bg-transparent px-3 py-2 text-sm dark:border-white/20";

function Submit() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="rounded-md bg-foreground px-4 py-2 text-sm font-medium text-background disabled:opacity-60"
    >
      {pending ? "Se creează…" : "Scurtează"}
    </button>
  );
}

export function LinkForm() {
  const [state, action] = useActionState<ActionState, FormData>(createLinkAction, { ok: false });

  return (
    <section aria-labelledby="new-link" className="space-y-3">
      <h2 id="new-link" className="text-base font-semibold">Link nou</h2>
      <form action={action} className="grid gap-3 sm:grid-cols-[2fr_1fr_auto] sm:items-end">
        <div className="space-y-1">
          <label htmlFor="url" className="text-sm font-medium">URL țintă</label>
          <input id="url" name="url" required maxLength={2048} inputMode="url" autoComplete="off"
            placeholder="https://exemplu.ro/pagina" className={input} />
        </div>
        <div className="space-y-1">
          <label htmlFor="slug" className="text-sm font-medium">Slug (opțional)</label>
          <input id="slug" name="slug" maxLength={64} autoComplete="off" autoCapitalize="none"
            placeholder="generat automat" className={input} />
        </div>
        <Submit />
      </form>
      <div aria-live="polite" className="text-sm">
        {state.error && (
          <p role="alert" className="text-red-700 dark:text-red-400">{state.error}</p>
        )}
        {state.ok && state.shortUrl && (
          <p className="flex flex-wrap items-center gap-2">
            <span>Creat:</span>
            <a href={state.shortUrl} className="font-mono underline" target="_blank" rel="noreferrer">
              {state.shortUrl}
            </a>
            <CopyButton text={state.shortUrl} />
          </p>
        )}
      </div>
    </section>
  );
}
