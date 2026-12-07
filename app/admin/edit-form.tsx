"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import type { ActionState } from "@/lib/admin-ops";
import { updateLinkAction } from "./actions";

function Submit() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="rounded-md bg-foreground px-4 py-2 text-sm font-medium text-background disabled:opacity-60"
    >
      {pending ? "Se salvează…" : "Salvează"}
    </button>
  );
}

export function EditForm({ slug, url }: { slug: string; url: string }) {
  const [state, action] = useActionState<ActionState, FormData>(updateLinkAction, { ok: false });
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="slug" value={slug} />
      <div className="space-y-1">
        <label htmlFor="url" className="text-sm font-medium">URL țintă</label>
        <input id="url" name="url" required maxLength={2048} defaultValue={url} inputMode="url"
          className="w-full rounded-md border border-black/20 bg-transparent px-3 py-2 text-sm dark:border-white/20" />
      </div>
      <div className="flex items-center gap-3">
        <Submit />
        <p aria-live="polite" className="text-sm">
          {state.error && <span role="alert" className="text-red-700 dark:text-red-400">{state.error}</span>}
          {state.ok && <span className="text-green-700 dark:text-green-400">Salvat.</span>}
        </p>
      </div>
    </form>
  );
}
