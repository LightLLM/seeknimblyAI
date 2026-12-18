import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";
import AzureADProvider from "next-auth/providers/azure-ad";
import GitHubProvider from "next-auth/providers/github";
import { upsertTrialAccount } from "@/lib/credits";
import { consumeTrialToken } from "@/lib/trialStore";

function splitName(name?: string | null): { first: string | null; last: string | null } {
  if (!name?.trim()) return { first: null, last: null };
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return { first: parts[0], last: null };
  return { first: parts[0], last: parts.slice(1).join(" ") };
}

/** Build NextAuth providers from env — OAuth only registered when client IDs exist. */
export function buildAuthProviders() {
  const providers: NextAuthOptions["providers"] = [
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
  ];

  if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
    providers.push(
      GoogleProvider({
        clientId: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        allowDangerousEmailAccountLinking: true,
      })
    );
  }

  if (process.env.AZURE_AD_CLIENT_ID && process.env.AZURE_AD_CLIENT_SECRET && process.env.AZURE_AD_TENANT_ID) {
    providers.push(
      AzureADProvider({
        clientId: process.env.AZURE_AD_CLIENT_ID,
        clientSecret: process.env.AZURE_AD_CLIENT_SECRET,
        tenantId: process.env.AZURE_AD_TENANT_ID,
        allowDangerousEmailAccountLinking: true,
      })
    );
  }

  if (process.env.GITHUB_ID && process.env.GITHUB_SECRET) {
    providers.push(
      GitHubProvider({
        clientId: process.env.GITHUB_ID,
        clientSecret: process.env.GITHUB_SECRET,
        allowDangerousEmailAccountLinking: true,
      })
    );
  }

  return providers;
}

export function listEnabledOAuthProviders(): Array<"google" | "azure-ad" | "github"> {
  const out: Array<"google" | "azure-ad" | "github"> = [];
  if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) out.push("google");
  if (process.env.AZURE_AD_CLIENT_ID && process.env.AZURE_AD_CLIENT_SECRET && process.env.AZURE_AD_TENANT_ID) {
    out.push("azure-ad");
  }
  if (process.env.GITHUB_ID && process.env.GITHUB_SECRET) out.push("github");
  return out;
}

export function getAuthOptions(): NextAuthOptions {
  return {
    providers: buildAuthProviders(),
    session: { strategy: "jwt", maxAge: 30 * 24 * 60 * 60 },
    pages: { signIn: "/login" },
    callbacks: {
      async signIn({ user, account }) {
        const provider = account?.provider;
        if (provider === "google" || provider === "azure-ad" || provider === "github") {
          const email = user.email?.trim().toLowerCase();
          // Credits + access are keyed by email today. OAuth still shares an email
          // (or private relay) from the IdP — users do not type it into our form.
          if (!email) return false;
          const { first, last } = splitName(user.name);
          await upsertTrialAccount({
            email,
            first_name: first,
            last_name: last,
            company_name: null,
            phone: null,
          });
        }
        return true;
      },
      async jwt({ token, user, account }) {
        if (user) {
          token.id = user.id;
          token.email = user.email;
        }
        if (account?.provider) {
          token.authProvider = account.provider;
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
  };
}
