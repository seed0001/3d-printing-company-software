import type { NextAuthConfig } from "next-auth";

export const authConfig = {
  // Required when the app is reachable through a reverse proxy / tunnel (Cloudflare
  // Tunnel, LAN IP, etc) whose hostname NextAuth doesn't know about in advance —
  // without this it rejects auth requests (login, session, CSRF) from any origin
  // other than what it expects, which is why sign-in silently failed for anyone
  // connecting through the tunnel's *.trycloudflare.com domain instead of localhost.
  trustHost: true,
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  providers: [],
  callbacks: {
    jwt: ({ token, user }) => {
      if (user) {
        token.role = user.role;
        token.id = user.id;
      }
      return token;
    },
    session: ({ session, token }) => {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as "ADMIN" | "STAFF";
      }
      return session;
    },
  },
} satisfies NextAuthConfig;
