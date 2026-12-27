# GovPulse x402 — US Federal Contracts, Contractor UEI & Regulatory Radar

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-gewenbo01-debug-govpulse-x402-58df9afc/badge.svg)](https://www.tensorblock.co/mcp/servers/github-gewenbo01-debug-govpulse-x402-58df9afc)

Zero-API-key US federal procurement & regulatory intelligence API powered by **USASpending.gov v2** ($6T+/yr awards & SAM UEI corporate hierarchies) and **Federal Register v1** (Rules, Proposed Rules, Executive Orders & open public comment deadlines), billed per request via **x402 Base USDC** (`$0.002–$0.003`) + Streamable HTTP & stdio **MCP**.

## Links

- **Live:** [gov.psyverse.fun](https://gov.psyverse.fun)
- **MCP Endpoint:** `https://gov.psyverse.fun/mcp`
- **GitHub:** [github.com/gewenbo01-debug/govpulse-x402](https://github.com/gewenbo01-debug/govpulse-x402)
- **Sovereign AI Hub ($59 Bundle):** [sovereign-ai.psyverse.fun](https://sovereign-ai.psyverse.fun)
- **Glama Connector:** [glama.ai/mcp/connectors/io.github.gewenbo01-debug/govpulse-x402](https://glama.ai/mcp/connectors/io.github.gewenbo01-debug/govpulse-x402)

## Paid x402 Endpoints (Base Mainnet `eip155:8453`)

- `GET/POST /api/gov/contracts` (`$0.003` USDC): Search USASpending.gov v2 federal contract awards by keyword, agency, NAICS code, min amount & date window.
- `GET/POST /api/gov/contractor` (`$0.003` USDC): Lookup SAM UEI (pre-billing 12-char alphanumeric check) or contractor name for parent/child hierarchy, total federal revenue & recent prime awards.
- `GET/POST /api/gov/rules` (`$0.002` USDC): Search Federal Register v1 Rules, Proposed Rules, Executive Orders & Notices with open public comment countdowns and CFR citations.

## Self-Hosted $19 GovCon Data Kit

Send `$19` USDC/USDT on Base, Arbitrum, Optimism, Polygon, or Ethereum to `0x240C74A953Fc04Fe8cD713c68b53e94d9b449F8C` (`gewenbo.eth`) or via [PayPal](https://paypal.me/gewenbo888/19) / [psyverse.fun/payment](https://psyverse.fun/payment) and verify via `POST /api/verify-tx` to unlock the 8-file zero-dependency `govpulse-govcon-kit-v1.0.zip`.
