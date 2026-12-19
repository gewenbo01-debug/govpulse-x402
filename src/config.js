/**
 * Core configuration for GovPulse x402
 * (USASpending.gov v2 Federal Contracts & UEI Dossiers + Federal Register v1 Regulatory Radar).
 */

export const SERVICE_ID = "govpulse-x402";
export const SERVICE_NAME = "GovPulse x402";
export const SERVICE_VERSION = "1.0.0";
export const CANONICAL_URL = "https://gov.psyverse.fun";
export const GITHUB_REPO_URL = "https://github.com/gewenbo01-debug/govpulse-x402";
export const GLAMA_CONNECTOR_URL =
  "https://glama.ai/mcp/connectors/io.github.gewenbo01-debug/govpulse-x402";
export const GLAMA_BADGE_URL =
  "https://glama.ai/mcp/connectors/io.github.gewenbo01-debug/govpulse-x402/badges/score.svg";
export const HUB_URL = "https://sovereign-ai.psyverse.fun";

export const PAY_TO_ADDRESS = "0x240C74A953Fc04Fe8cD713c68b53e94d9b449F8C";
export const BASE_USDC_ADDRESS = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
export const FACILITATOR_URL = process.env.X402_FACILITATOR_URL || "https://facilitator.payai.network";
export const PAYMENT_PORTAL = "https://psyverse.fun/payment";
export const PAYPAL_URL = "https://paypal.me/gewenbo888/19";

export const LICENSE_SIGNING_SECRET =
  process.env.GOVPULSE_LICENSE_SECRET || "govpulse-x402-govcon-secret-2026";

export const PRICING = {
  contractsAtomic: "3000", // $0.003 USDC on Base
  contractorAtomic: "3000", // $0.003 USDC on Base
  rulesAtomic: "2000", // $0.002 USDC on Base
  kitUsd: 19,
  kitAtomic: 19_000_000,
};

export const USASPENDING_AWARDS_URL = "https://api.usaspending.gov/api/v2/search/spending_by_award/";
export const USASPENDING_RECIPIENT_URL = "https://api.usaspending.gov/api/v2/recipient/";
export const FEDERAL_REGISTER_URL = "https://www.federalregister.gov/api/v1/documents.json";

export const DEFAULT_KEYWORD = "cybersecurity";
export const DEFAULT_NAICS = "541512";
export const DEFAULT_CONTRACTOR = "palantir";
export const DEFAULT_UEI = "FSY4LVSBGWB7";
export const DEFAULT_RULE_QUERY = "artificial intelligence";
export const USER_AGENT = "GovPulse/1.0 (https://gov.psyverse.fun)";

export const SAMPLE_CONTRACTORS = [
  { uei: "FSY4LVSBGWB7", label: "FSY4LVSBGWB7 · Palantir Technologies Inc. ($2.3B+ Federal)" },
  { uei: "SMNWM6HN79X5", label: "SMNWM6HN79X5 · General Dynamics Information Technology" },
  { uei: "ZKQ9J9R3M6K1", label: "anduril · Anduril Industries Defense Tech" },
  { uei: "scale ai", label: "scale ai · Scale AI Federal Contracts" },
];

export const EVM_PAYMENT_CHAINS = {
  base: {
    name: "Base Mainnet",
    chainId: 8453,
    rpcUrl: "https://mainnet.base.org",
    rpcUrls: ["https://mainnet.base.org", "https://base-rpc.publicnode.com", "https://1rpc.io/base"],
    tokens: { USDC: { address: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", decimals: 6 } },
    explorer: "https://basescan.org/tx/",
  },
  arbitrum: {
    name: "Arbitrum One",
    chainId: 42161,
    rpcUrl: "https://arb1.arbitrum.io/rpc",
    rpcUrls: ["https://arb1.arbitrum.io/rpc", "https://arbitrum-one-rpc.publicnode.com", "https://1rpc.io/arb"],
    tokens: {
      USDC: { address: "0xaf88d065e77c8cC2239327C5EDb3A432268e5831", decimals: 6 },
      USDT: { address: "0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9", decimals: 6 },
    },
    explorer: "https://arbiscan.io/tx/",
  },
  optimism: {
    name: "Optimism",
    chainId: 10,
    rpcUrl: "https://mainnet.optimism.io",
    rpcUrls: ["https://mainnet.optimism.io", "https://optimism-rpc.publicnode.com", "https://1rpc.io/op"],
    tokens: {
      USDC: { address: "0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85", decimals: 6 },
      USDT: { address: "0x94b008aA00579c1307B0EF2c499aD98a8ce58e58", decimals: 6 },
    },
    explorer: "https://optimistic.etherscan.io/tx/",
  },
  polygon: {
    name: "Polygon PoS",
    chainId: 137,
    rpcUrl: "https://polygon-bor-rpc.publicnode.com",
    rpcUrls: ["https://polygon-bor-rpc.publicnode.com", "https://1rpc.io/matic", "https://polygon-rpc.com"],
    tokens: {
      USDC: { address: "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359", decimals: 6 },
      USDT: { address: "0xc2132D05D31c914a87C6611C10748AEb04B58e8F", decimals: 6 },
    },
    explorer: "https://polygonscan.com/tx/",
  },
  ethereum: {
    name: "Ethereum Mainnet",
    chainId: 1,
    rpcUrl: "https://ethereum-rpc.publicnode.com",
    rpcUrls: ["https://ethereum-rpc.publicnode.com", "https://1rpc.io/eth", "https://cloudflare-eth.com"],
    tokens: {
      USDC: { address: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48", decimals: 6 },
      USDT: { address: "0xdAC17F958D2ee523a2206206994597C13D831ec7", decimals: 6 },
    },
    explorer: "https://etherscan.io/tx/",
  },
};

export const GOV_GUIDES = [
  {
    slug: "usaspending-federal-contracts-search-api-x402",
    title: "Zero-Key USASpending.gov Federal Contracts & NAICS Award API ($0.003)",
    description:
      "Search $6T+/year in US federal prime contracts and IDVs by keyword, NAICS code, awarding agency & minimum obligation via x402 Base USDC & MCP.",
    summary:
      "Enterprise GovCon intelligence platforms like GovWin and Bloomberg Government charge $5,000-$25,000/yr to search public USASpending.gov awards. GovPulse queries USASpending.gov v2 live, normalizes obligations and NAICS codes, and returns agency concentration metrics for $0.003/call.",
    faqs: [
      {
        q: "Why does USASpending require keywords of at least 3 characters?",
        a: "USASpending.gov v2 rejects 1-2 character filter keywords with HTTP 422. GovPulse validates keyword length (>= 3 chars) before x402 billing so AI agents never pay for invalid queries.",
      },
      {
        q: "Can agents filter federal awards by NAICS code and agency?",
        a: "Yes. Pass naics (e.g. 541512 for Computer Systems Design) and agency (e.g. Department of Defense) to /api/gov/contracts or search_federal_contracts.",
      },
    ],
  },
  {
    slug: "sam-uei-contractor-dossier-api",
    title: "SAM UEI Federal Contractor Dossier & Prime Award API ($0.003)",
    description:
      "Lookup US federal contractors by 12-character SAM UEI or legal name with parent/child hierarchy, 12-month obligations & recent prime awards.",
    summary:
      "Due diligence, B2B sales, and competitive intelligence bots need verified federal revenue and parent/subsidiary hierarchies without paying SAM.gov commercial brokers. GovPulse validates 12-character UEI syntax before billing and joins recipient profiles with recent prime contracts.",
    faqs: [
      {
        q: "How does GovPulse validate SAM UEI codes before x402 settlement?",
        a: "SAM Unique Entity Identifiers (UEI) are strictly 12 uppercase alphanumeric characters (^[A-Z0-9]{12}$). Malformed UEIs fail fast with HTTP 400 prior to settlement.",
      },
      {
        q: "Can I look up a contractor by company name if I do not know its UEI?",
        a: "Yes. Pass name=palantir or name=anduril to receive matching parent/child entities, UEI/DUNS identifiers, cumulative awards, and top prime contracts.",
      },
    ],
  },
  {
    slug: "federal-register-rules-proposed-rules-api",
    title: "Federal Register Rules, Proposed Rules & Open Comment Radar API ($0.002)",
    description:
      "Monitor live US Federal Register Rules, Proposed Rules, Executive Orders & open public comment deadlines with CFR citations via x402 & MCP.",
    summary:
      "Legal, compliance, and policy AI agents miss critical regulatory comment windows when parsing raw Federal Register HTML. GovPulse normalizes Federal Register API v1 into clean JSON with daysLeftToComment, agency slugs, and CFR part citations for $0.002/call.",
    faqs: [
      {
        q: "Does /api/gov/rules calculate remaining days to submit public comments?",
        a: "Yes. Every document with a comments_close_on date includes an integer daysLeftToComment field and an openForComment boolean.",
      },
      {
        q: "Can I filter strictly for Proposed Rules or Executive Orders?",
        a: "Pass type=PRORULE for Proposed Rules, RULE for Final Rules, PRESDOCU for Presidential Documents/Executive Orders, or NOTICE.",
      },
    ],
  },
  {
    slug: "govcon-naics-opportunity-radar-mcp",
    title: "GovCon NAICS Opportunity & Agency Spend Radar via Streamable HTTP MCP",
    description:
      "Connect Claude Desktop, Cursor, or OpenClaw directly to USASpending.gov and Federal Register via remote Streamable HTTP or local stdio MCP.",
    summary:
      "BD teams and autonomous proposal agents use GovPulse's 6 read-only MCP tools to benchmark agency contract sizes, uncover incumbent prime contractors, and track upcoming FAR/DFARS rule changes.",
    faqs: [
      {
        q: "Does GovPulse support both remote Streamable HTTP and local stdio MCP?",
        a: "Yes. Connect remotely to https://gov.psyverse.fun/mcp or run npx -y github:gewenbo01-debug/govpulse-x402 --stdio locally.",
      },
      {
        q: "Are upstream USASpending or Federal Register API keys required?",
        a: "Zero API keys required. Both USASpending.gov v2 and Federal Register v1 are open US government APIs.",
      },
    ],
  },
  {
    slug: "defense-ai-cybersecurity-contract-awards-api",
    title: "Track DoD AI, Cybersecurity & Export Control Awards via x402 Micro-Payments",
    description:
      "Real-time DoD, DHS, and Commerce BIS cybersecurity awards and export-control rules delivered in normalized JSON with SHA-256 audit receipts.",
    summary:
      "Defense tech analysts and supply-chain monitors track DoD cybersecurity contracts (NAICS 541512/541715) alongside Commerce BIS export control rules in one unified API without annual enterprise contracts.",
    faqs: [
      {
        q: "What verification metadata is returned on every response?",
        a: "Every payload includes source status (live or calibrated fallback), timestamp, and a SHA-256 auditReceipt over the normalized payload.",
      },
      {
        q: "How do I self-host the entire GovPulse pipeline for unlimited runs?",
        a: "Unlock the $19 GovPulse GovCon Data Kit (8 zero-dependency Node.js files) using 5-chain USDC/USDT or PayPal via POST /api/verify-tx.",
      },
    ],
  },
];
