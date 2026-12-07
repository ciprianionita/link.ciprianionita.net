import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth-guard";
import { listLinks } from "@/lib/links";
import { getRedis } from "@/lib/redis";
import { CopyButton } from "./copy-button";
import { CountryFlag } from "./country-flag";
import { DeleteButton } from "./delete-button";
import { LinkForm } from "./link-form";
import { shortUrlFor } from "@/lib/admin-ops";

const PAGE_SIZE = 50;
const dateFmt = new Intl.DateTimeFormat("ro-RO", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Europe/Bucharest",
});

async function LinksTable({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  await requireAdmin();
  const { page: rawPage } = await searchParams;
  const page = Math.max(1, Math.floor(Number(rawPage)) || 1);
  const rows = await listLinks(getRedis(), { offset: (page - 1) * PAGE_SIZE, limit: PAGE_SIZE + 1 });
  const links = rows.slice(0, PAGE_SIZE);
  const hasNext = rows.length > PAGE_SIZE;

  if (links.length === 0) {
    return (
      <p className="rounded-md border border-dashed border-black/20 p-6 text-center text-sm dark:border-white/20">
        {page > 1 ? "Nicio pagină cu linkuri aici." : "Niciun link încă. Creează primul mai sus."}
      </p>
    );
  }

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Linkuri scurte</caption>
          <thead className="border-b border-black/10 text-xs uppercase text-black/60 dark:border-white/15 dark:text-white/60">
            <tr>
              <th scope="col" className="py-2 pr-3">Slug</th>
              <th scope="col" className="py-2 pr-3">URL țintă</th>
              <th scope="col" className="py-2 pr-3 text-right">Click-uri</th>
              <th scope="col" className="py-2 pr-3">Țări</th>
              <th scope="col" className="py-2 pr-3">Creat</th>
              <th scope="col" className="py-2"><span className="sr-only">Acțiuni</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/10 dark:divide-white/10">
            {links.map((l) => (
              <tr key={l.slug}>
                <td className="py-2 pr-3 font-mono">
                  <Link href={`/admin/${l.slug}`} className="underline">{l.slug}</Link>
                </td>
                <td className="max-w-[16rem] truncate py-2 pr-3" title={l.url}>{l.url}</td>
                <td className="py-2 pr-3 text-right tabular-nums">{l.clicks}</td>
                <td className="py-2 pr-3">
                  {l.countries.length === 0 ? (
                    <span className="text-black/40 dark:text-white/40">—</span>
                  ) : (
                    <ul className="flex items-center gap-2 whitespace-nowrap">
                      {l.countries.map(([code, n]) => (
                        <li key={code} className="flex items-center gap-1">
                          <CountryFlag code={code} />
                          <span className="text-xs tabular-nums text-black/60 dark:text-white/60">{n}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </td>
                <td className="whitespace-nowrap py-2 pr-3">{dateFmt.format(new Date(l.createdAt))}</td>
                <td className="py-2">
                  <div className="flex items-center justify-end gap-2">
                    <CopyButton text={shortUrlFor(l.slug)} />
                    <DeleteButton slug={l.slug} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <nav aria-label="Paginare" className="flex items-center justify-between text-sm">
        {page > 1 ? (
          <Link href={page === 2 ? "/admin" : `/admin?page=${page - 1}`} className="underline">← Anterioare</Link>
        ) : <span />}
        <span className="text-black/60 dark:text-white/60">Pagina {page}</span>
        {hasNext ? (
          <Link href={`/admin?page=${page + 1}`} className="underline">Următoare →</Link>
        ) : <span />}
      </nav>
    </div>
  );
}

export default function AdminPage({ searchParams }: PageProps<"/admin">) {
  return (
    <>
      <LinkForm />
      <section aria-labelledby="all-links" className="space-y-3">
        <h2 id="all-links" className="text-base font-semibold">Linkuri</h2>
        <Suspense fallback={<p className="text-sm">Se încarcă…</p>}>
          <LinksTable searchParams={searchParams as Promise<{ page?: string }>} />
        </Suspense>
      </section>
    </>
  );
}
