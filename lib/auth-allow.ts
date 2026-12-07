/**
 * Pure allow-check for admin login. Case-insensitive exact match against
 * ADMIN_GITHUB_LOGIN; missing/empty env or missing login denies everyone.
 */
export function isAllowedLogin(
  login: unknown,
  adminLogin: string | undefined,
): boolean {
  if (typeof login !== "string") return false;
  const expected = adminLogin?.trim().toLowerCase();
  const actual = login.trim().toLowerCase();
  if (!expected || !actual) return false;
  return actual === expected;
}
