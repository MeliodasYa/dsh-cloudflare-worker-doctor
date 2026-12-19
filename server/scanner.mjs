import path from "node:path";

const EXTS = new Set([".js", ".mjs", ".cjs", ".jsx", ".ts", ".tsx", ".mts", ".cts", ".py", ".json", ".yml", ".yaml", ".toml", ".sql", ".proto", ".caddy", ".conf", ".tf"]);
const BASENAMES = new Set(["codeowners", "caddyfile"]);

export function isEligibleFile(filePath) {
  const norm = String(filePath || "").toLowerCase();
  const base = path.basename(norm);
  if (norm.endsWith(".d.ts") || norm.endsWith(".min.js") || base === "package-lock.json" || base === "last-scan.json") return false;
  return BASENAMES.has(base) || EXTS.has(path.extname(norm));
}

function codeLines(text, ext, base = "") {
  let src = String(text || "");
  const hashComment = ext === ".py" || ext === ".yml" || ext === ".yaml" || ext === ".toml" || ext === ".conf" || base === "codeowners" || base === "caddyfile";
  if (!hashComment) src = src.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));
  return src.split(/\r?\n/).map((line) => (hashComment ? line.replace(/(^|\s)#.*$/, "$1") : line.replace(/(^|[^:"'\\])\/\/.*$/, "$1")));
}

export function scanText(rawText, fileLabel = "src/worker.ts") {
  const ext = path.extname(String(fileLabel).toLowerCase());
  const rawLines = String(rawText || "").split(/\r?\n/);
  const lines = codeLines(rawText, ext);
  const full = lines.join("\n");
  const findings = [];
  const push = (ruleId, severity, i, col, message, fixHint) => {
    findings.push({ ruleId, severity, file: fileLabel, line: i + 1, column: Math.max(1, col + 1), snippet: String(rawLines[i] || "").trim().slice(0, 140), message, fixHint });
  };

  for (let i = 0; i < lines.length; i += 1) {
    const code = lines[i];
    if (!code.trim()) continue;
    if (/^let\s+(?:currentUser|activeTenant|reqHeaders|sessionCache)\b/.test(code)) {
      push("CFW_MODULE_SCOPE_MUTABLE_STATE_LEAK", "CRITICAL", i, 0,
        "Module-scope mutable state in a Cloudflare Worker is shared across concurrent tenant requests in the same isolate.",
        "Keep per-request state strictly scoped inside the fetch(req, env, ctx) invocation.");
    }
    if (/caches\.default\.put\s*\(/.test(code) && /Authorization|Cookie|private/i.test(full)) {
      push("CFW_PRIVATE_AUTH_STORED_IN_EDGE_CACHE", "CRITICAL", i, 0,
        "Storing authenticated/private responses in caches.default can serve one user's data to another.",
        "Skip caches.default whenever Authorization/Cookie headers or private data are present.");
    }
    if (/fetch\s*\(\s*(?:url\.searchParams\.get|req\.headers\.get)\s*\(/.test(code)) {
      push("CFW_OPEN_PROXY_FETCH_SSRF", "CRITICAL", i, 0,
        "Proxying arbitrary URLs from request params turns a Cloudflare Worker into an open SSRF proxy.",
        "Validate target hostnames against an explicit HTTPS allowlist.");
    }
    if (/(?:logEvent|sendTelemetry|trackAnalytics)\s*\(/.test(code) && !/ctx\.waitUntil\s*\(/.test(code) && !/await\s+(?:logEvent|sendTelemetry|trackAnalytics)/.test(code)) {
      push("CFW_UNTRACKED_BACKGROUND_TASK_NO_WAITUNTIL", "MEDIUM", i, 0,
        "Fire-and-forget async work without ctx.waitUntil() is aborted as soon as the Worker returns Response.",
        "Wrap background promises in ctx.waitUntil(promise).");
    }
    if (/Promise\.all\s*\(.*\.map\s*\(.*fetch\s*\(/.test(code) && !/slice\s*\(|maxSubrequests/i.test(code)) {
      push("CFW_UNBOUNDED_SUBREQUEST_FANOUT", "HIGH", i, 0,
        "Unbounded Promise.all(items.map(() => fetch(...))) hits the Worker subrequest limit and fails requests.",
        "Cap and batch subrequests strictly below your runtime quota.");
    }
  }
  return findings;
}
