import NextAuth from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { upsertTrialAccount } from "@/lib/credits";
import { consumeTrialToken } from "@/lib/trialStore";

const handler = NextAuth({
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
        token: { label: "Magic token", type: "text" },
      },
      async authorize(credentials) {
        if (!credentials) return null;

        if (credentials.token && typeof credentials.token === "string") {
          try {
            const row = await consumeTrialToken(credentials.token);
            if (!row) return null;

            await upsertTrialAccount({
              email: row.email,
              first_name: row.first_name,
              last_name: row.last_name,
              company_name: row.company_name,
              phone: row.phone,
            });

            const fullName = [row.first_name, row.last_name].filter(Boolean).join(" ").trim();
            const name = fullName || row.company_name || row.email.split("@")[0];
            return {
              id: String(row.id),
              email: row.email,
              name: name || row.email.split("@")[0],
            };
          } catch {
            return null;
          }
        }

        if (!credentials?.email || !credentials?.password) return null;
        const email = process.env.AUTH_EMAIL;
        const password = process.env.AUTH_PASSWORD;
        if (!email || !password) return null;
        if (credentials.email === email && credentials.password === password) {
          return { id: "1", email: credentials.email, name: credentials.email.split("@")[0] };
        }
        return null;
      },
    }),
  ],
  session: { strategy: "jwt", maxAge: 30 * 24 * 60 * 60 },
  pages: { signIn: "/login" },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.email = user.email;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.email = token.email as string;
      }
      return session;
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
});

export { handler as GET, handler as POST };
