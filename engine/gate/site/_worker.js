/* m98m-gate — the third front door to the engine (8 Dec 2026).
   Some networks (Daniyal's, 8 Dec) block EVERY *.workers.dev name, so neither the engine's own address
   nor m98m-door can open there. This door lives on pages.dev, a different Cloudflare domain, and does ONE
   thing: hands every request to the engine over a service binding (worker-to-worker, no network). It holds
   no secret and no data; the engine sees the original request (Origin for CORS, caller address) untouched.
   The portal tries it by itself after the other two doors fail to connect and pins it per browser.
   Deploy: .github/workflows/gate-deploy.yml (wrangler pages deploy, binding from engine/gate/wrangler.toml). */
export default {
  async fetch(request, env) { return env.ENGINE.fetch(request); },
};
