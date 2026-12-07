import NextAuth from "next-auth";
import GitHub from "next-auth/providers/github";
import { isAllowedLogin } from "@/lib/auth-allow";

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [GitHub],
  session: { strategy: "jwt" },
  pages: { signIn: "/login", error: "/login" },
  callbacks: {
    signIn({ profile }) {
      return isAllowedLogin(profile?.login, process.env.ADMIN_GITHUB_LOGIN);
    },
    jwt({ token, profile }) {
      // `profile` is only present on the initial sign-in.
      if (profile && typeof profile.login === "string") {
        token.login = profile.login;
      }
      return token;
    },
    session({ session, token }) {
      session.user.login =
        typeof token.login === "string" ? token.login : undefined;
      return session;
    },
  },
});
