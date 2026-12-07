"use client";

import { deleteLinkAction } from "./actions";

export function DeleteButton({ slug, redirectToList }: { slug: string; redirectToList?: boolean }) {
  return (
    <form
      action={deleteLinkAction}
      onSubmit={(e) => {
        if (!confirm(`Ștergi linkul „${slug}”? Statisticile se pierd.`)) e.preventDefault();
      }}
    >
      <input type="hidden" name="slug" value={slug} />
      {redirectToList && <input type="hidden" name="redirect" value="list" />}
      <button
        type="submit"
        aria-label={`Șterge ${slug}`}
        className="rounded-md border border-red-600/40 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950"
      >
        Șterge
      </button>
    </form>
  );
}
