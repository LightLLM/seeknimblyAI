#!/usr/bin/env node
/**
 * Engineering connectivity smoke for local or BASE_URL.
 * Usage: node scripts/engineering-smoke.mjs
 *        BASE_URL=https://seeknimblyai.vercel.app node scripts/engineering-smoke.mjs
 */
const base = (process.env.BASE_URL || "http://localhost:3000").replace(/\/$/, "");

async function check(path) {
  const url = `${base}${path}`;
  try {
    const res = await fetch(url, {
      headers: { Accept: "application/json", "User-Agent": "seeknimbly-engineering-smoke/1.0" },
      redirect: "follow",
    });
    const text = await res.text();
    let json = null;
    try {
      json = JSON.parse(text);
    } catch {
      /* html */
    }
    return { path, status: res.status, json, ok: res.ok };
  } catch (err) {
    return { path, status: 0, error: String(err), ok: false };
  }
}

const results = [];
results.push(await check("/api/system/status"));
results.push(await check("/api/auth/oauth-config"));
results.push(await check("/api/auth/csrf"));

console.log(JSON.stringify({ base, results }, null, 2));

const status = results[0]?.json;
if (status?.ai) {
  console.log("\nAI stack:", status.ai.policy);
  console.log("Configured providers:", status.ai.configured);
  console.log("Active:", status.ai.active?.provider, status.ai.active?.model);
}
if (status?.auth) {
  console.log("OAuth enabled:", status.auth.oauth_enabled);
}

const failed = results.filter((r) => !r.ok && r.status !== 429);
process.exit(failed.length ? 1 : 0);
