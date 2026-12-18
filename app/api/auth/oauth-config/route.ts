import { NextResponse } from "next/server";
import { listEnabledOAuthProviders } from "@/lib/auth/options";

/** Public: which OAuth buttons the login UI should show (does not replace NextAuth /api/auth/providers). */
export async function GET() {
  return NextResponse.json({
    oauth: listEnabledOAuthProviders(),
    note:
      "OAuth signs you in via Google / Microsoft / GitHub without typing an email into our form. The identity provider still shares an email (or relay address) so we can grant credits.",
  });
}
