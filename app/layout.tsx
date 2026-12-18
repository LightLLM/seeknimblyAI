import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "./providers";

export const metadata: Metadata = {
  title: "Seeknimbly AI — HR operations on autopilot",
  description:
    "AI-powered HR for payroll, compliance, and benefits across the US and Canada. Start with 1,000 free credits — no card required.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="antialiased min-h-screen text-[15px] leading-[1.47] bg-[#000] text-[rgba(255,255,255,0.95)]">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
