import Link from "next/link";
import { Suspense } from "react";
import "flag-icons/css/flag-icons.min.css";
import { requireAdmin } from "@/lib/auth-guard";
import { signOutAction } from "./actions";

async function UserBar() {
  const session = await requireAdmin();
  return (
    <div className="flex items-center gap-3 text-sm">
      <span className="hidden text-black/60 sm:inline dark:text-white/60">{session.user.login}</span>
      <form action={signOutAction}>
        <button
          type="submit"
          className="rounded-md border border-black/20 px-3 py-1.5 hover:bg-black/5 dark:border-white/20 dark:hover:bg-white/10"
        >
          Deconectare
        </button>
      </form>
    </div>
  );
}

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <>
      <header className="border-b border-black/10 dark:border-white/15">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-4 py-3">
          <Link href="/admin" className="font-semibold">link.ciprianionita.net</Link>
          <Suspense fallback={null}>
            <UserBar />
          </Suspense>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 space-y-8 px-4 py-6">{children}</main>
    </>
  );
}
