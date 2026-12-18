"use client";

import { useEffect, useState } from "react";
import { signIn } from "next-auth/react";
import Link from "next/link";

type OAuthId = "google" | "azure-ad" | "github";

const OAUTH_LABELS: Record<OAuthId, string> = {
  google: "Continue with Google",
  "azure-ad": "Continue with Microsoft",
  github: "Continue with GitHub",
};

export function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [oauth, setOauth] = useState<OAuthId[]>([]);
  const [oauthLoading, setOauthLoading] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/auth/oauth-config")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data?.oauth)) setOauth(data.oauth as OAuthId[]);
      })
      .catch(() => setOauth([]));
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await signIn("credentials", {
        email: email.trim(),
        password,
        redirect: false,
      });
      if (res?.error) {
        setError("Invalid email or password.");
        setLoading(false);
        return;
      }
      if (res?.ok) {
        window.location.href = "/app";
        return;
      }
      setError("Something went wrong. Please try again.");
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleOAuth(provider: OAuthId) {
    setError(null);
    setOauthLoading(provider);
    try {
      await signIn(provider, { callbackUrl: "/app?verified=1" });
    } catch {
      setError("Could not start sign-in. Please try again.");
      setOauthLoading(null);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-5">
      <div className="w-full max-w-sm">
        <div className="rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[var(--shadow-md)]">
          <h2 className="text-[20px] font-semibold text-[var(--text)] mb-1">Seeknimbly HR</h2>
          <p className="text-[13px] text-[var(--text-secondary)] mb-6">
            Sign in to test with free credits — Google, Microsoft, or email. You do not need to type
            your address into our form when using a provider.
          </p>

          {oauth.length > 0 && (
            <div className="space-y-2 mb-5">
              {oauth.map((id) => (
                <button
                  key={id}
                  type="button"
                  disabled={!!oauthLoading}
                  onClick={() => handleOAuth(id)}
                  className="w-full h-10 rounded-lg border border-[var(--border)] bg-[var(--bg)] text-[14px] font-semibold text-[var(--text)] hover:bg-[var(--background-secondary)] disabled:opacity-60"
                >
                  {oauthLoading === id ? "Redirecting…" : OAUTH_LABELS[id]}
                </button>
              ))}
              <p className="text-[11px] text-[var(--text-tertiary)] leading-snug">
                OAuth grants 1,000 free credits on first sign-in. The identity provider still shares an
                email (or private relay) so we can attach credits — we do not ask you to type it here.
              </p>
              <div className="relative my-4">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-[var(--border)]" />
                </div>
                <div className="relative flex justify-center text-[11px] uppercase tracking-wide">
                  <span className="bg-[var(--surface)] px-2 text-[var(--text-tertiary)]">or</span>
                </div>
              </div>
            </div>
          )}

          {oauth.length === 0 && (
            <p className="text-[12px] text-[var(--text-tertiary)] mb-4 rounded-lg border border-dashed border-[var(--border)] p-3">
              Google / Microsoft / GitHub sign-in will appear here once OAuth client IDs are set in
              the environment. Until then, use corporate email trial from the{" "}
              <Link href="/" className="underline text-[var(--brand-secondary)]">
                landing page
              </Link>{" "}
              or admin credentials.
            </p>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="email" className="block text-[13px] font-medium text-[var(--text-secondary)] mb-1.5">
                Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full h-10 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 text-[15px] text-[var(--text)] placeholder:text-[var(--text-tertiary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:border-transparent"
                placeholder="you@example.com"
                disabled={loading}
              />
            </div>
            <div>
              <label htmlFor="password" className="block text-[13px] font-medium text-[var(--text-secondary)] mb-1.5">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full h-10 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 text-[15px] text-[var(--text)] placeholder:text-[var(--text-tertiary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:border-transparent"
                placeholder="••••••••"
                disabled={loading}
              />
            </div>
            {error && (
              <p className="text-[13px] text-red-600" role="alert">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={loading}
              className="w-full h-10 rounded-lg bg-[var(--brand-secondary)] text-white text-[14px] font-semibold disabled:opacity-60"
            >
              {loading ? "Signing in…" : "Sign in"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
