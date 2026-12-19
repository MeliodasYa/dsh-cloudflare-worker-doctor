function parseKv(input) {
  const out = {};
  for (const part of String(input || "").trim().split(/\s+/)) {
    const idx = part.indexOf("=");
    if (idx > 0) out[part.slice(0, idx).trim()] = part.slice(idx + 1).trim();
  }
  return out;
}

export function generate({ input = "allowedHost=api.example.com maxSubrequests=10" } = {}) {
  const kv = parseKv(input);
  const allowedHost = kv.allowedHost || "api.example.com";
  const maxSubrequests = Number(kv.maxSubrequests || 10);
  if (!/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(allowedHost) || !Number.isInteger(maxSubrequests) || maxSubrequests < 1 || maxSubrequests > 40) {
    return { ok: false, error: "Invalid allowedHost or maxSubrequests (1..40)." };
  }
  const lines = [
    "export const WORKER_POLICY = " + JSON.stringify({ allowedHost, maxSubrequests }) + ";",
    "",
    "export function validateUpstreamUrl(rawUrl) {",
    "  const u = new URL(String(rawUrl || \"\"));",
    "  if (u.protocol !== \"https:\" || u.hostname.toLowerCase() !== WORKER_POLICY.allowedHost.toLowerCase()) {",
    "    throw new Error(\"Disallowed upstream target\");",
    "  }",
    "  return u.toString();",
    "}",
    "",
    "export function canUseEdgeCache(req) {",
    "  return req.method === \"GET\" && !req.headers.get(\"authorization\") && !req.headers.get(\"cookie\");",
    "}",
  ];
  return { ok: true, allowedHost, maxSubrequests, code: lines.join("\n") + "\n" };
}
