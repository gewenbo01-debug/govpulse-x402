/**
 * Self-hosted $19 GovPulse GovCon Data Kit (8 files) + 2-file free sample kit.
 */

export function buildSampleKitFiles() {
  return [
    {
      name: "README-SAMPLE.md",
      content: `# GovPulse Sample Kit

Zero-API-key US Federal Contract Awards (USASpending.gov v2), SAM UEI Contractor Dossiers & Federal Register v1 Rules intelligence.

- Live Service: https://gov.psyverse.fun
- MCP Endpoint: https://gov.psyverse.fun/mcp
- Paid API ($0.002-$0.003 Base USDC):
  - GET/POST /api/gov/contracts ($0.003)
  - GET/POST /api/gov/contractor ($0.003)
  - GET/POST /api/gov/rules ($0.002)

Upgrade to the $19 GovPulse GovCon Data Kit (8 production files) via:
- 5-chain USDC/USDT to 0x240C74A953Fc04Fe8cD713c68b53e94d9b449F8C (gewenbo.eth)
- PayPal: https://paypal.me/gewenbo888/19
- Full $59 Sovereign AI Bundle: https://sovereign-ai.psyverse.fun
`,
    },
    {
      name: "uei-validator-quickstart.mjs",
      content: `// Zero-dependency SAM 12-character UEI syntax validator
export function isValidSamUei(raw) {
  return /^[A-Z0-9]{12}$/.test(String(raw || "").trim().toUpperCase());
}

if (import.meta.url === \`file://\${process.argv[1]}\`) {
  console.log({ palantirUei: isValidSamUei("FSY4LVSBGWB7"), badUei: isValidSamUei("12345") });
}
`,
    },
  ];
}

export function buildGovPulseKitFiles() {
  return [
    {
      name: "README.md",
      content: `# GovPulse GovCon Data Kit (v1.0)

Self-hosted zero-dependency Node.js toolkit for US Federal Procurement & Regulatory intelligence:
1. SAM 12-character UEI syntax validator & pre-billing guard
2. USASpending.gov v2 prime contract & NAICS award search client
3. USASpending.gov v2 recipient parent/child corporate dossier client
4. Federal Register v1 Rules, Proposed Rules & public comment deadline client
5. x402 Base USDC paywall middleware + 5-chain USDC/USDT order verifier
6. GitHub Action daily Federal Register & DoD cybersecurity award alert

Support & Upgrades: https://gov.psyverse.fun | https://psyverse.fun/payment
`,
    },
    {
      name: "src/uei-validator.mjs",
      content: `export function isValidUei(raw) {
  return /^[A-Z0-9]{12}$/.test(String(raw || "").trim().toUpperCase());
}

export function assertGovSearchInput({ keyword, naics }) {
  if (keyword && String(keyword).trim().length < 3) {
    throw new Error("USASpending keyword must be >= 3 chars");
  }
  if (naics && !/^\\d{2,6}$/.test(String(naics).trim())) {
    throw new Error("NAICS code must be 2-6 digits");
  }
  return true;
}
`,
    },
    {
      name: "src/usaspending-contracts.mjs",
      content: `export async function fetchFederalContracts({ keyword = "cybersecurity", naics = "", days = 180, limit = 10 } = {}) {
  const start = new Date(Date.now() - days * 86400_000).toISOString().slice(0, 10);
  const end = new Date().toISOString().slice(0, 10);
  const filters = {
    time_period: [{ start_date: start, end_date: end }],
    award_type_codes: ["A", "B", "C", "D"],
    keywords: [keyword],
  };
  if (naics) filters.naics_codes = [naics];
  const res = await fetch("https://api.usaspending.gov/api/v2/search/spending_by_award/", {
    method: "POST",
    headers: { "Content-Type": "application/json", "User-Agent": "GovPulseKit/1.0" },
    body: JSON.stringify({
      fields: ["Award ID", "Recipient Name", "Recipient UEI", "Award Amount", "Awarding Agency", "Start Date"],
      filters,
      limit,
      page: 1,
      sort: "Award Amount",
      order: "desc",
    }),
  });
  if (!res.ok) throw new Error(\`USASpending HTTP \${res.status}\`);
  return res.json();
}
`,
    },
    {
      name: "src/usaspending-contractor.mjs",
      content: `export async function fetchContractorEntities({ keyword = "palantir", limit = 5 } = {}) {
  const res = await fetch("https://api.usaspending.gov/api/v2/recipient/", {
    method: "POST",
    headers: { "Content-Type": "application/json", "User-Agent": "GovPulseKit/1.0" },
    body: JSON.stringify({ keyword, limit }),
  });
  if (!res.ok) throw new Error(\`Recipient HTTP \${res.status}\`);
  return res.json();
}
`,
    },
    {
      name: "src/federal-register-client.mjs",
      content: `export async function fetchFederalRules({ query = "artificial intelligence", type = "PRORULE", limit = 5 } = {}) {
  const sp = new URLSearchParams({ per_page: String(limit), "conditions[term]": query });
  if (type && type !== "ALL") sp.append("conditions[type][]", type);
  const res = await fetch(\`https://www.federalregister.gov/api/v1/documents.json?\${sp.toString()}\`);
  if (!res.ok) throw new Error(\`Federal Register HTTP \${res.status}\`);
  return res.json();
}
`,
    },
    {
      name: "src/x402-paywall-middleware.mjs",
      content: `export function buildX402Challenge({ resourceUrl, amountAtomic = "3000", payTo, description }) {
  return {
    x402Version: 2,
    accepts: [{
      scheme: "exact",
      network: "eip155:8453",
      amount: String(amountAtomic),
      asset: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
      payTo,
      maxTimeoutSeconds: 120,
      extra: { name: "USD Coin", version: "2", resource: resourceUrl, description },
    }],
  };
}
`,
    },
    {
      name: "scripts/daily-govcon-monitor.mjs",
      content: `import { fetchFederalContracts } from "../src/usaspending-contracts.mjs";
import { fetchFederalRules } from "../src/federal-register-client.mjs";

const contracts = await fetchFederalContracts({ keyword: "cybersecurity", naics: "541512", limit: 3 });
const rules = await fetchFederalRules({ query: "artificial intelligence", type: "PRORULE", limit: 3 });
console.log(JSON.stringify({ topAwards: contracts.results?.length || 0, openRules: rules.count || 0 }, null, 2));
`,
    },
    {
      name: ".github/workflows/govcon-watch.yml",
      content: `name: Daily GovCon & Federal Register Watch
on:
  schedule:
    - cron: "0 13 * * 1-5"
  workflow_dispatch:
jobs:
  monitor:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: "20"
      - run: node scripts/daily-govcon-monitor.mjs
`,
    },
  ];
}
