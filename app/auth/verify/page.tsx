"use client";

import { signIn } from "next-auth/react";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";

function AuthVerifyInner() {
  const searchParams = useSearchParams();
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const started = useRef(false);

  useEffect(() => {
    const token = searchParams.get("token");
    if (!token) {
      window.location.href = "/?error=invalid_link";
      return;
    }

    // Guard against React Strict Mode double-invocation in development.
    if (started.current) return;
    started.current = true;

    async function verify() {
      const res = await signIn("credentials", {
        token,
        redirect: false,
      });
      if (res?.ok) {
        setStatus("success");
        window.setTimeout(() => {
          window.location.href = "/app?verified=1";
        }, 1600);
        return;
      }
      setStatus("error");
      window.location.href = "/?error=invalid_link";
    }

    void verify();
  }, [searchParams]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--background-secondary)] px-4">
      <div className="w-full max-w-md rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-8 text-center shadow-[var(--shadow-md)]">
        {status === "loading" && (
          <>
            <h1 className="text-[20px] font-semibold text-[var(--foreground)] mb-2">Verifying your email…</h1>
            <p className="text-[14px] text-[var(--muted-foreground)]">Confirming your corporate address.</p>
          </>
        )}
        {status === "success" && (
          <>
            <h1 className="text-[20px] font-semibold text-[var(--foreground)] mb-2">Email verified</h1>
            <p className="text-[14px] text-[var(--muted-foreground)]">
              Your corporate email is confirmed. Unlocking your free credits and taking you to the backend…
            </p>
          </>
        )}
        {status === "error" && (
          <p className="text-[14px] text-[var(--muted-foreground)]">This link is invalid or expired. Redirecting…</p>
        )}
      </div>
    </div>
  );
}

export default function AuthVerifyPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[var(--background-secondary)]">
          <p className="text-[var(--muted-foreground)] text-[15px]">Verifying your link…</p>
        </div>
      }
    >
      <AuthVerifyInner />
    </Suspense>
  );
}
