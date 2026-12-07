import "server-only";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { isAllowedLogin } from "@/lib/auth-allow";

/**
 * Defense in depth: call at the top of every admin page and Server Action.
 * Proxy does not protect Server Actions invoked directly.
 */
export async function requireAdmin() {
  const session = await auth();
  if (!isAllowedLogin(session?.user?.login, process.env.ADMIN_GITHUB_LOGIN)) {
    redirect("/login");
  }
  return session!;
}
