# dsh-cloudflare-worker-doctor

Zero-token Cloudflare Workers & Edge runtime auditor: flags module-level mutable state leaking across tenant isolates, dropped async tasks omitting ctx.waitUntil(), open proxy fetch SSRF, private responses stored in caches.default, and unbounded Promise.all subrequest fan-outs.

Built for **DeepSeek Harness (`dsh`)**: zero npm dependencies, zero LLM tokens, owner-only API routes.

## Agent tools

- `cloudflare_worker_doctor_scan`: Scan Cloudflare Workers JS/TS code for module-scope mutable state, missing ctx.waitUntil(), open-proxy SSRF, private edge cache leaks, and unbounded subrequest fan-outs.
- `cloudflare_worker_doctor_generate_handler`: Generate zero-dep isolate-safe Cloudflare Worker fetch handler with subrequest cap & Vary cache guard from 'allowedHost=api.example.com maxSubrequests=10'.

## Develop

```bash
npm run check
```

## License

MIT
