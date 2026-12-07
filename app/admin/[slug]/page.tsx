import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense, type ReactNode } from "react";
import { shortUrlFor } from "@/lib/admin-ops";
import { requireAdmin } from "@/lib/auth-guard";
import { countryName } from "@/lib/country";
import { getLinkUrl } from "@/lib/links";
import { getRedis } from "@/lib/redis";
import { getStats } from "@/lib/stats";
import { CopyButton } from "../copy-button";
import { CountryFlag } from "../country-flag";
import { DeleteButton } from "../delete-button";
import { EditForm } from "../edit-form";

function DayChart({ data }: { data: { date: string; count: number }[] }) {
  const max = Math.max(1, ...data.map((d) => d.count));
  return (
    <figure>
      <div
        role="img"
        aria-label={`Click-uri pe zi, ultimele ${data.length} zile`}
        className="flex h-32 items-end gap-px"
      >
        {data.map((d) => (
          <div
            key={d.date}
            title={`${d.date}: ${d.count}`}
            className="min-w-0 flex-1 rounded-t-sm bg-foreground/70"
            style={{ height: `${d.count === 0 ? 1 : Math.max(4, (d.count / max) * 100)}%`, opacity: d.count === 0 ? 0.2 : 1 }}
          />
        ))}
      </div>
      <figcaption className="mt-1 flex justify-between text-xs text-black/60 dark:text-white/60">
        <span>{data[0]?.date}</span>
        <span>max {max}/zi</span>
        <span>{data.at(-1)?.date}</span>
      </figcaption>
    </figure>
  );
}

function TopTable({
  title,
  rows,
  renderKey = (k) => k,
}: {
  title: string;
  rows: [string, number][];
  renderKey?: (key: string) => ReactNode;
}) {
  return (
    <div>
      <h3 className="mb-2 text-sm font-semibold">{title}</h3>
      {rows.length === 0 ? (
        <p className="text-sm text-black/60 dark:text-white/60">Fără date.</p>
      ) : (
        <table className="w-full text-sm">
          <tbody className="divide-y divide-black/10 dark:divide-white/10">
            {rows.map(([k, n]) => (
              <tr key={k}>
                <td className="py-1.5 pr-3 break-all">{renderKey(k)}</td>
                <td className="py-1.5 text-right tabular-nums">{n}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

async function Detail({ params }: { params: Promise<{ slug: string }> }) {
  await requireAdmin();
  await connection(); // request-time: stats use the current date
  const { slug } = await params;
  const redis = getRedis();
  const url = await getLinkUrl(redis, slug);
  if (url === null) notFound();
  const stats = await getStats(redis, slug, 30);
  const shortUrl = shortUrlFor(slug);

  return (
    <>
      <div>
        <Link href="/admin" className="text-sm underline">← Toate linkurile</Link>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="font-mono text-xl font-semibold break-all">{slug}</h1>
          <CopyButton text={shortUrl} />
          <DeleteButton slug={slug} redirectToList />
        </div>
        <p className="mt-1 text-sm text-black/60 dark:text-white/60 break-all">{shortUrl}</p>
      </div>
      <section aria-labelledby="edit" className="space-y-3">
        <h2 id="edit" className="text-base font-semibold">Editează destinația</h2>
        <EditForm slug={slug} url={url} />
      </section>
      <section aria-labelledby="stats" className="space-y-4">
        <h2 id="stats" className="text-base font-semibold">Statistici</h2>
        <p className="text-3xl font-semibold tabular-nums">
          {stats.total} <span className="text-sm font-normal">click-uri în total</span>
        </p>
        <DayChart data={stats.byDay} />
        <div className="grid gap-6 sm:grid-cols-2">
          <TopTable
            title="Top țări"
            rows={stats.countries}
            renderKey={(code) => (
              <span className="flex items-center gap-2">
                <CountryFlag code={code} />
                {countryName(code)}
              </span>
            )}
          />
          <TopTable title="Top surse (referrer)" rows={stats.referrers} />
        </div>
      </section>
    </>
  );
}

export default function LinkDetailPage({ params }: PageProps<"/admin/[slug]">) {
  return (
    <Suspense fallback={<p className="text-sm">Se încarcă…</p>}>
      <Detail params={params} />
    </Suspense>
  );
}
