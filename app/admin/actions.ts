"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { signOut } from "@/auth";
import { createLinkOp, deleteLinkOp, updateLinkOp, type ActionState } from "@/lib/admin-ops";
import { requireAdmin } from "@/lib/auth-guard";
import { getRedis } from "@/lib/redis";

export async function createLinkAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const res = await createLinkOp(getRedis(), formData);
  if (res.ok) revalidatePath("/admin", "layout");
  return res;
}

export async function updateLinkAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const res = await updateLinkOp(getRedis(), formData);
  if (res.ok) revalidatePath("/admin", "layout");
  return res;
}

export async function deleteLinkAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const res = await deleteLinkOp(getRedis(), formData);
  if (!res.ok) return;
  revalidatePath("/admin", "layout");
  // From the detail page the link is gone, so go back to the list.
  if (formData.get("redirect") === "list") redirect("/admin");
}

export async function signOutAction(): Promise<void> {
  await requireAdmin();
  await signOut({ redirectTo: "/login" });
}
