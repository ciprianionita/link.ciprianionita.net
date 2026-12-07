import { Suspense } from "react";
import { signOut } from "@/auth";
import { requireAdmin } from "@/lib/auth-guard";

async function AdminContent() {
  const session = await requireAdmin();
  return (
    <div className="space-y-4">
      <h1 className="text-lg font-semibold">
        Admin — signed in as {session.user.login}
      </h1>
      <form
        action={async () => {
          "use server";
          await signOut({ redirectTo: "/login" });
        }}
      >
        <button
          type="submit"
          className="rounded-md border border-black/20 px-4 py-2 text-sm hover:bg-black/5 dark:border-white/20 dark:hover:bg-white/10"
        >
          Sign out
        </button>
      </form>
    </div>
  );
}

export default function AdminPage() {
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <Suspense fallback={null}>
        <AdminContent />
      </Suspense>
    </main>
  );
}
