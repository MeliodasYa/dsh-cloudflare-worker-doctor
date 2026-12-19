/**
 * dsh-cloudflare-worker-doctor — Browser UI (Apple HIG CF Worker Doctor Workbench, zero external deps).
 */
window.__ModuleLoader__.load({
  id: "dsh-cloudflare-worker-doctor",
  factory: (require) => {
    const React = require("react");
    const { useState, useEffect, useCallback } = React;
    const h = React.createElement;

    const PANEL_ID = "dsh-cloudflare-worker-doctor-panel";
    const SIDE_ID = "dsh-cloudflare-worker-doctor-side";
    const API_BASE = "/dsh-cloudflare-worker-doctor/api";
    const STYLE_ID = "dsh-cloudflare-worker-doctor-style";

    const I18N = {
      "en": {
        "filesScanned": "Files",
        "critical": "Critical",
        "liveAlerts": "Live Alerts",
        "scanning": "Auditing...",
        "title": "CF Worker Doctor",
        "subtitle": "Global Isolate State · Missing waitUntil · Open Proxy · Private Edge Cache · Subreq Fanout",
        "auditTab": "Worker Risks",
        "guardTab": "Edge Handler Gen",
        "hits": "Edge Risks",
        "scanBtn": "Audit CF Workers",
        "genBtn": "Generate Safe Worker",
        "noScan": "Click Audit CF Workers to stop cross-tenant isolate leaks and silent async drops.",
        "cleanMsg": "Edge workers avoid mutable globals, wrap background tasks in waitUntil, and pin hosts."
      },
      "zh": {
        "filesScanned": "已扫文件",
        "critical": "高危",
        "liveAlerts": "写入告警",
        "scanning": "正在审计...",
        "title": "CF Worker Doctor 边缘运行时诊断",
        "subtitle": "顶层状态串租户 · 漏调 waitUntil · 开放代理 SSRF · 边缘缓存泄密 · 子请求爆上限",
        "auditTab": "边缘隐患",
        "guardTab": "安全 Worker 生成",
        "hits": "边缘风险",
        "scanBtn": "审计 CF Workers",
        "genBtn": "生成隔离安全 Worker",
        "noScan": "点击「审计 CF Workers」，抓出高并发下多租户请求串号和静默丢失后台日志。",
        "cleanMsg": "无共享可变全局状态、waitUntil 保活、上游域名锁定与子请求封顶均已落实！"
      }
    };

    const CSS = `
.cw-root { --cw-bg:#f5f5f7; --cw-surface:#ffffff; --cw-glass:rgba(255,255,255,0.78); --cw-fill:rgba(118,118,128,0.12); --cw-border:rgba(60,60,67,0.12); --cw-text:#1d1d1f; --cw-text-2:rgba(29,29,31,0.68); --cw-blue:#0071e3; --cw-green:#248a3d; --cw-red:#d70015; --cw-red-tint:rgba(255,59,48,0.14); --cw-font:-apple-system,BlinkMacSystemFont,"SF Pro Display","SF Pro Text","PingFang SC",sans-serif; --cw-mono:ui-monospace,"SF Mono",Menlo,Consolas,monospace; font-family:var(--cw-font); color:var(--cw-text); background:var(--cw-bg); height:100%; display:flex; flex-direction:column; overflow:hidden; -webkit-font-smoothing:antialiased; }
html.dark .cw-root,[data-theme="dark"] .cw-root,[data-color-mode="dark"] .cw-root { --cw-bg:#000000; --cw-surface:#1c1c1e; --cw-glass:rgba(28,28,30,0.78); --cw-fill:rgba(118,118,128,0.24); --cw-border:rgba(255,255,255,0.12); --cw-text:#f5f5f7; --cw-text-2:rgba(245,245,247,0.70); --cw-blue:#0a84ff; --cw-green:#30d158; --cw-red:#ff453a; --cw-red-tint:rgba(255,69,58,0.18); }
@media (prefers-color-scheme:dark) { .cw-root { --cw-bg:#000000; --cw-surface:#1c1c1e; --cw-glass:rgba(28,28,30,0.78); --cw-fill:rgba(118,118,128,0.24); --cw-border:rgba(255,255,255,0.12); --cw-text:#f5f5f7; --cw-text-2:rgba(245,245,247,0.70); --cw-blue:#0a84ff; --cw-green:#30d158; --cw-red:#ff453a; --cw-red-tint:rgba(255,69,58,0.18); } }
.cw-num { font-variant-numeric:tabular-nums; }
.cw-bar { display:flex; align-items:center; justify-content:space-between; gap:10px; padding:12px 16px; background:var(--cw-glass); backdrop-filter:blur(20px) saturate(180%); border-bottom:1px solid var(--cw-border); flex-wrap:wrap; }
.cw-seg { display:inline-flex; padding:2px; gap:2px; background:var(--cw-fill); border-radius:10px; }
.cw-seg button { border:0; background:transparent; color:var(--cw-text-2); font-size:12px; font-weight:500; padding:4px 10px; border-radius:8px; cursor:pointer; }
.cw-seg button[aria-selected="true"] { background:var(--cw-surface); color:var(--cw-text); box-shadow:0 1px 3px rgba(0,0,0,0.12); }
.cw-btn { border:0; border-radius:9999px; font-size:12px; font-weight:500; padding:6px 13px; cursor:pointer; background:var(--cw-fill); color:var(--cw-text); }
.cw-btn-primary { background:var(--cw-blue); color:#fff; }
.cw-body { flex:1; overflow-y:auto; padding:14px 16px; display:flex; flex-direction:column; gap:12px; }
.cw-bento { display:grid; grid-template-columns:repeat(auto-fit,minmax(135px,1fr)); gap:10px; }
.cw-card { background:var(--cw-surface); border:1px solid var(--cw-border); border-radius:14px; padding:13px 15px; }
.cw-kpi-label { font-size:11px; color:var(--cw-text-2); font-weight:500; }
.cw-kpi-val { font-size:21px; font-weight:600; letter-spacing:-0.025em; margin-top:3px; }
.cw-pill { display:inline-flex; align-items:center; gap:6px; padding:3px 9px; border-radius:9999px; font-size:11px; font-weight:600; border:1px solid var(--cw-border); background:var(--cw-fill); cursor:pointer; }
.cw-badge { display:inline-flex; align-items:center; padding:2px 8px; border-radius:9999px; font-size:11px; font-weight:600; }
.cw-area { width:100%; min-height:110px; box-sizing:border-box; background:var(--cw-fill); border:1px solid transparent; border-radius:10px; padding:9px 11px; color:var(--cw-text); font-family:var(--cw-mono); font-size:12px; outline:none; resize:vertical; }
`;

    function ensureStyle() { if (typeof document !== "undefined" && !document.getElementById(STYLE_ID)) { const el = document.createElement("style"); el.id = STYLE_ID; el.textContent = CSS; document.head.appendChild(el); } }
    function GlyphIcon({ size = 18 }) {
      return h("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round" },
        h("path", { d: "M6 16L18 16M6 16L4 13L6 10L9 10L11 7L15 7L17 10L20 12L18 16" })
      );
    }
    async function apiFetch(route, opts = {}) { const res = await fetch(`${API_BASE}${route}`, { headers: { "Content-Type": "application/json", ...(opts.headers || {}) }, ...opts }); return res.json(); }
    class ErrorBoundary extends React.Component {
      constructor(props) { super(props); this.state = { error: null }; }
      static getDerivedStateFromError(error) { return { error }; }
      render() { return this.state.error ? h("div", { className: "cw-root", style: { padding: 16 } }, String(this.state.error.message || this.state.error)) : this.props.children; }
    }

    function MainPanel({ defaultLang = "zh" }) {
      const [lang, setLang] = useState(defaultLang);
      const t = I18N[lang] || I18N.en;
      const [tab, setTab] = useState("audit");
      const [state, setState] = useState(null);
      const [scan, setScan] = useState(null);
      const [ifaceIn, setIfaceIn] = useState("allowedHost=api.example.com maxSubrequests=10");
      const [gRes, setGRes] = useState(null);
      const [busy, setBusy] = useState(false);

      useEffect(() => { ensureStyle(); }, []);
      const refresh = useCallback(async () => { try { const r = await apiFetch("/state"); if (r?.ok) { setState(r); if (r.lastScan) setScan(r.lastScan); } } catch {} }, []);
      useEffect(() => { refresh(); }, [refresh]);

      async function runScan() { setBusy(true); try { const r = await apiFetch("/scan", { method: "POST", body: JSON.stringify({}) }); if (r?.ok) setScan(r); } finally { setBusy(false); } }
      async function genGuard() { setBusy(true); try { setGRes(await apiFetch("/generate", { method: "POST", body: JSON.stringify({ input: ifaceIn }) })); } finally { setBusy(false); } }

      return h("div", { className: "cw-root" },
        h("div", { className: "cw-bar" },
          h("div", { style: { display: "flex", alignItems: "center", gap: 10 } }, h(GlyphIcon, { size: 19 }),
            h("div", null, h("div", { style: { fontSize: 14, fontWeight: 600, letterSpacing: "-0.02em" } }, t.title), h("div", { style: { fontSize: 11, color: "var(--cw-text-2)" } }, t.subtitle))
          ),
          h("div", { style: { display: "flex", alignItems: "center", gap: 8 } },
            h("div", { className: "cw-seg" },
              h("button", { "aria-selected": tab === "audit", onClick: () => setTab("audit") }, t.auditTab),
              h("button", { "aria-selected": tab === "guard", onClick: () => setTab("guard") }, t.guardTab)
            ),
            h("button", { className: "cw-btn", onClick: () => setLang(lang === "zh" ? "en" : "zh") }, lang === "zh" ? "EN" : "中文"),
            h("button", { className: "cw-btn cw-btn-primary", disabled: busy, onClick: runScan }, busy ? t.scanning : t.scanBtn)
          )
        ),
        h("div", { className: "cw-body" },
          h("div", { className: "cw-bento cw-num" },
            h("div", { className: "cw-card" }, h("div", { className: "cw-kpi-label" }, t.filesScanned), h("div", { className: "cw-kpi-val" }, scan?.filesScanned ?? 0)),
            h("div", { className: "cw-card" }, h("div", { className: "cw-kpi-label" }, t.hits), h("div", { className: "cw-kpi-val", style: { color: (scan?.totalFindings || 0) > 0 ? "var(--cw-red)" : "var(--cw-green)" } }, scan?.totalFindings ?? 0)),
            h("div", { className: "cw-card" }, h("div", { className: "cw-kpi-label" }, t.critical), h("div", { className: "cw-kpi-val", style: { color: (scan?.criticalCount || 0) > 0 ? "var(--cw-red)" : "var(--cw-text)" } }, scan?.criticalCount ?? 0)),
            h("div", { className: "cw-card" }, h("div", { className: "cw-kpi-label" }, t.liveAlerts), h("div", { className: "cw-kpi-val" }, state?.liveAlerts?.length ?? 0))
          ),
          tab === "audit" && (!scan ? h("div", { className: "cw-card", style: { color: "var(--cw-text-2)", fontSize: 13 } }, t.noScan)
            : scan.totalFindings === 0 ? h("div", { className: "cw-card", style: { color: "var(--cw-green)", fontSize: 13, fontWeight: 500 } }, t.cleanMsg)
            : h("div", { style: { display: "flex", flexDirection: "column", gap: 8 } },
                ...scan.findings.slice(0, 60).map((f, idx) => h("div", { key: idx, className: "cw-card" },
                  h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center" } },
                    h("span", { style: { fontFamily: "var(--cw-mono)", fontWeight: 600, fontSize: 12.5 } }, `${f.file}:${f.line}:${f.column}`),
                    h("span", { className: "cw-badge", style: { background: "var(--cw-red-tint)", color: "var(--cw-red)" } }, `${f.severity} · ${f.ruleId}`)
                  ),
                  h("div", { style: { fontSize: 12, color: "var(--cw-text-2)", marginTop: 4 } }, f.message),
                  h("div", { style: { fontSize: 11.5, color: "var(--cw-green)", marginTop: 4 } }, f.fixHint)
                )))),
          tab === "guard" && h("div", { className: "cw-card", style: { display: "flex", flexDirection: "column", gap: 10 } },
            h("textarea", { className: "cw-area", value: ifaceIn, onChange: (e) => setIfaceIn(e.target.value) }),
            h("div", null, h("button", { className: "cw-btn cw-btn-primary", disabled: busy, onClick: genGuard }, t.genBtn)),
            gRes && h("pre", { style: { fontFamily: "var(--cw-mono)", fontSize: 11.5, background: "var(--cw-fill)", padding: "8px 10px", borderRadius: 10, margin: 0, overflowX: "auto" } }, gRes.code || JSON.stringify(gRes, null, 2))
          )
        )
      );
    }

    function HeaderPill({ onClick }) {
      const [scan, setScan] = useState(null);
      useEffect(() => { ensureStyle(); let a = true; const l = async () => { try { const r = await apiFetch("/state"); if (a && r?.ok) setScan(r.lastScan); } catch {} }; l(); const t = setInterval(l, 15000); return () => { a = false; clearInterval(t); }; }, []);
      const c = scan?.totalFindings ?? 0;
      return h("button", { className: "cw-pill cw-num", onClick, title: "Open CF Worker Doctor" },
        h("span", { style: { width: 7, height: 7, borderRadius: "50%", background: !scan ? "#8e8e93" : c > 0 ? "#ff3b30" : "#34c759", display: "inline-block" } }),
        h("span", null, scan ? `EDGE · ${c} risks` : "EDGE · Ready")
      );
    }

    function apply(ctx) {
      const lang = String(ctx?.locale?.current || (typeof navigator !== "undefined" ? navigator.language : "zh")).toLowerCase().startsWith("zh") ? "zh" : "en";
      const wrap = () => () => h(ErrorBoundary, null, h(MainPanel, { defaultLang: lang }));
      try {
        ctx.slots?.inject?.("main", function* () { yield ctx.slots.register({ name: "main", key: PANEL_ID }, wrap()); });
        ctx.slots?.inject?.("sidebar.panellist", () => ctx.slots.register({ name: "sidebar.panellist", id: PANEL_ID, order: 180, label: () => "CF Worker Doctor" }, () => h(GlyphIcon, { size: 18 })));
      } catch {}
      try {
        ctx.effect?.(() => ctx.sidebarRightTabs?.register?.({
          id: SIDE_ID, kind: SIDE_ID, priority: "extension", title: () => "CF Worker Doctor",
          guide: [{ id: "cwguide", order: 170, title: () => "CF Worker Doctor", description: () => "Cloudflare Workers Isolate & Edge-Cache Auditor" }],
        }), "dsh-cloudflare-worker-doctor: side tab");
        ctx.slots?.inject?.("sidebar.right.pane.tab", () => ctx.slots.register({ name: "sidebar.right.pane.tab", key: SIDE_ID }, wrap()));
        ctx.slots?.inject?.("conversation.session.header.utilities", () => ctx.slots.register({ name: "conversation.session.header.utilities", id: "dsh-cloudflare-worker-doctor-hdr", order: 152 }, () =>
          h(HeaderPill, { onClick: () => ctx.sidebarRight?.open?.({ kind: SIDE_ID }) || ctx.layout?.openPanel?.(PANEL_ID) })
        ));
      } catch {}
    }

    return { apply, inject: ["slots", "locale", "sidebarRightTabs", "sidebarRight", "layout"] };
  },
});
