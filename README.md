# L2P · Layer to Privacy

Static site plus one Vercel function. No build step, no dependencies, no environment variables required.

## Deploy (Vercel)
1. Put this folder in a GitHub repo (root = this folder).
2. Import the repo in Vercel and press Deploy. Framework preset: Other. Node 22.
3. After the first deploy, change `og:image` in `index.html` and `docs.html` to the absolute URL
   (`https://<your-domain>/assets/img/og.jpg`) so X shows the card.

Optional environment variables:
- `L2P_RPC` – your own Solana RPC URL(s), comma separated, tried before the public ones.
- `ONECLICK_JWT` – a NEAR Intents 1Click key, if you have one (quotes work without it).

## What is where
- `index.html` – the ten layers. `docs.html` – how every layer works (served at `/docs`).
- `api/l2p.js` – the only function: live chain data (prices, Zcash/Monero blocks via Blockchair, Solana slot and TPS),
  NEAR Intents 1Click quotes/status, a Solana RPC relay with a nine-method allowlist, wallet trace and two-wallet link
  check, PumpPortal and Jupiter relays, coin metadata and coin images (`api/_png.js`).
- `assets/js/` – `app.js` (page + tools: trace, link check, ghosts, hops, ring game, launch card, trades, earn,
  Solana Pay receive, wallet chip), `sol.js` (base58, Ed25519 signing, raw Solana transactions), `connect.js`
  (Wallet Standard), `stack.js` (the 3D layer stack and its per-layer scenes), `graph.js` (the trace graph),
  `field.js` (the background), `docs.js`. `vendor/qrcode.mjs` is qrcode-generator 1.4.4 (MIT) for payment codes.
- `vercel.json` – CSP (`connect-src 'self'`), headers, function duration.

## Local checks (optional)
The `dev/` folder (a local server with stand-ins for every upstream, and the Playwright checks at 1440 and 390) ships
in the site zip, not in this repo, so nothing in it can be served.

## Not live yet
- `$L2P` contract address: set `CONFIG.ca` at the top of `assets/js/app.js` when the coin exists (it then shows with
  Copy, pump.fun and Solscan). The keeper is not built.
- Monero route: no keyless XMR route exists on NEAR Intents (checked 24 Dec 2026).
- Real-money paths (1Click deposits, PumpPortal create, Jupiter swaps) were tested against stand-ins only;
  run one small hop, one 0.01 SOL trade and one launch after deploy.
