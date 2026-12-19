/**
 * Discovery descriptors for GovPulse x402:
 * /.well-known/x402.json, /.well-known/mcp.json, /openapi.json, /llms.txt
 */

import {
  BASE_USDC_ADDRESS,
  CANONICAL_URL,
  DEFAULT_CONTRACTOR,
  DEFAULT_KEYWORD,
  DEFAULT_NAICS,
  DEFAULT_RULE_QUERY,
  DEFAULT_UEI,
  GITHUB_REPO_URL,
  HUB_URL,
  PAYMENT_PORTAL,
  PAY_TO_ADDRESS,
  PRICING,
  SAMPLE_CONTRACTORS,
  SERVICE_ID,
  SERVICE_NAME,
  SERVICE_VERSION,
} from "./config.js";
import { getSampleContractor, getSampleContracts, getSampleRules } from "./govEngine.js";

function buildAccept(amountAtomic, description, resourceUrl) {
  return [
    {
      scheme: "exact",
      network: "eip155:8453",
      amount: String(amountAtomic),
      asset: BASE_USDC_ADDRESS,
      payTo: PAY_TO_ADDRESS,
      maxTimeoutSeconds: 120,
      extra: {
        name: "USD Coin",
        version: "2",
        resource: resourceUrl,
        description,
      },
    },
  ];
}

export function buildX402Catalog(baseUrl = CANONICAL_URL) {
  const endpoints = [
    {
      method: "GET",
      url: `${baseUrl}/api/gov/contracts`,
      pricing: "$0.003 USDC (Base)",
      description:
        "Zero-key USASpending.gov v2 federal contract awards search by keyword, NAICS code, agency & min amount ($0.003 Base USDC)",
      accepts: buildAccept(
        PRICING.contractsAtomic,
        "USASpending.gov v2 federal contract & NAICS award intelligence ($0.003 Base USDC)",
        `${baseUrl}/api/gov/contracts`
      ),
    },
    {
      method: "GET",
      url: `${baseUrl}/api/gov/contractor`,
      pricing: "$0.003 USDC (Base)",
      description:
        "SAM 12-char UEI & USASpending.gov v2 federal contractor dossier with parent/child hierarchy & prime awards ($0.003 Base USDC)",
      accepts: buildAccept(
        PRICING.contractorAtomic,
        "SAM UEI federal contractor dossier & recent prime awards ($0.003 Base USDC)",
        `${baseUrl}/api/gov/contractor`
      ),
    },
    {
      method: "GET",
      url: `${baseUrl}/api/gov/rules`,
      pricing: "$0.002 USDC (Base)",
      description:
        "Federal Register v1 live Rules, Proposed Rules, Executive Orders & open public comment deadlines ($0.002 Base USDC)",
      accepts: buildAccept(
        PRICING.rulesAtomic,
        "Federal Register v1 rules, proposed rules & comment countdown ($0.002 Base USDC)",
        `${baseUrl}/api/gov/rules`
      ),
    },
  ];

  return {
    version: "x402/2",
    x402Version: 2,
    service: `${SERVICE_NAME} — USASpending.gov Federal Contracts, SAM UEI Dossiers & Federal Register Radar`,
    payTo: PAY_TO_ADDRESS,
    network: "eip155:8453",
    sampleUrl: `${baseUrl}/api/sample/contracts`,
    resources: [
      `${baseUrl}/api/gov/contracts`,
      `${baseUrl}/api/gov/contractor`,
      `${baseUrl}/api/gov/rules`,
    ],
    accepts: endpoints[0].accepts,
    endpoints,
    discovery: {
      mcp: `${baseUrl}/mcp`,
      mcpManifest: `${baseUrl}/.well-known/mcp.json`,
      openapi: `${baseUrl}/openapi.json`,
      llms: `${baseUrl}/llms.txt`,
    },
    hub: HUB_URL,
  };
}

export function buildMcpManifest(baseUrl = CANONICAL_URL) {
  return {
    name: SERVICE_ID,
    displayName: SERVICE_NAME,
    version: SERVICE_VERSION,
    description:
      "Zero-API-key USASpending.gov v2 federal contracts, SAM UEI contractor dossiers & Federal Register v1 regulatory radar.",
    url: baseUrl,
    remotes: [{ type: "streamable-http", url: `${baseUrl}/mcp` }],
    x402: {
      network: "eip155:8453",
      asset: BASE_USDC_ADDRESS,
      payTo: PAY_TO_ADDRESS,
      endpoints: [
        { path: "/api/gov/contracts", method: "GET", priceUsd: "0.003", amountAtomic: PRICING.contractsAtomic },
        { path: "/api/gov/contractor", method: "GET", priceUsd: "0.003", amountAtomic: PRICING.contractorAtomic },
        { path: "/api/gov/rules", method: "GET", priceUsd: "0.002", amountAtomic: PRICING.rulesAtomic },
      ],
    },
    repository: GITHUB_REPO_URL,
  };
}

export function buildOpenApiSpec(baseUrl = CANONICAL_URL) {
  const sampleContracts = getSampleContracts();
  const sampleContractor = getSampleContractor();
  const sampleRules = getSampleRules();
  return {
    openapi: "3.1.0",
    info: {
      title: SERVICE_NAME,
      version: SERVICE_VERSION,
      description:
        "Zero-API-key USASpending.gov v2 federal contract awards, SAM UEI contractor dossiers & Federal Register v1 regulatory radar API.",
      contact: {
        name: "Psyverse",
        url: PAYMENT_PORTAL,
      },
      "x-guidance":
        `1. Test FREE /api/health, /api/sample/contracts, /api/sample/contractor, /api/sample/rules, or /mcp first. 2. Paid x402 routes require EIP-3009 USDC on Base (eip155:8453) to ${PAY_TO_ADDRESS} via PAYMENT-SIGNATURE ($0.002-$0.003). 3. Unlock the $19 GovPulse GovCon Data Kit ZIP via POST /api/verify-tx.`,
    },
    servers: [{ url: baseUrl }],
    paths: {
      "/api/health": {
        get: {
          operationId: "getHealth",
          summary: "Service health and endpoint pricing",
          security: [],
          responses: { "200": { description: "Healthy service status JSON" } },
        },
      },
      "/api/sample/contracts": {
        get: {
          operationId: "getSampleContracts",
          summary: "Free calibrated USASpending.gov federal contract awards sample",
          security: [],
          responses: { "200": { description: "Sample federal contract awards JSON" } },
        },
      },
      "/api/sample/contractor": {
        get: {
          operationId: "getSampleContractor",
          summary: "Free calibrated SAM UEI contractor dossier sample",
          security: [],
          responses: { "200": { description: "Sample contractor dossier JSON" } },
        },
      },
      "/api/sample/rules": {
        get: {
          operationId: "getSampleRules",
          summary: "Free calibrated Federal Register rule & comment countdown sample",
          security: [],
          responses: { "200": { description: "Sample Federal Register rules JSON" } },
        },
      },
      "/api/gov/contracts": {
        get: {
          operationId: "searchFederalContracts",
          summary: "Paid USASpending.gov v2 federal contracts & NAICS award search ($0.003 Base USDC)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: "0.003", currency: "USD" },
          },
          parameters: [
            { name: "keyword", in: "query", schema: { type: "string", default: DEFAULT_KEYWORD } },
            { name: "naics", in: "query", schema: { type: "string", default: DEFAULT_NAICS } },
            { name: "agency", in: "query", schema: { type: "string" } },
            { name: "days", in: "query", schema: { type: "integer", default: 180 } },
            { name: "limit", in: "query", schema: { type: "integer", default: 5 } },
          ],
          responses: {
            "200": { description: "Normalized federal contract awards", content: { "application/json": { example: sampleContracts } } },
            "402": { description: "x402 Payment Required" },
          },
        },
      },
      "/api/gov/contractor": {
        get: {
          operationId: "lookupContractorDossier",
          summary: "Paid SAM UEI & USASpending.gov contractor dossier ($0.003 Base USDC)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: "0.003", currency: "USD" },
          },
          parameters: [
            { name: "uei", in: "query", schema: { type: "string", default: DEFAULT_UEI } },
            { name: "name", in: "query", schema: { type: "string", default: DEFAULT_CONTRACTOR } },
            { name: "limit", in: "query", schema: { type: "integer", default: 5 } },
          ],
          responses: {
            "200": { description: "Contractor parent/child entities and prime awards", content: { "application/json": { example: sampleContractor } } },
            "402": { description: "x402 Payment Required" },
          },
        },
      },
      "/api/gov/rules": {
        get: {
          operationId: "searchFederalRegisterRules",
          summary: "Paid Federal Register v1 rules, proposed rules & comment deadlines ($0.002 Base USDC)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: "0.002", currency: "USD" },
          },
          parameters: [
            { name: "query", in: "query", schema: { type: "string", default: DEFAULT_RULE_QUERY } },
            { name: "type", in: "query", schema: { type: "string", default: "ALL" } },
            { name: "openComment", in: "query", schema: { type: "string", default: "false" } },
            { name: "limit", in: "query", schema: { type: "integer", default: 5 } },
          ],
          responses: {
            "200": { description: "Federal Register rules and comment countdown", content: { "application/json": { example: sampleRules } } },
            "402": { description: "x402 Payment Required" },
          },
        },
      },
      "/mcp": {
        post: {
          operationId: "callMcp",
          summary: "Streamable HTTP MCP endpoint",
          security: [],
          responses: { "200": { description: "JSON-RPC 2.0 MCP response" } },
        },
      },
    },
  };
}

export function buildLlmsTxt(baseUrl = CANONICAL_URL) {
  return `# ${SERVICE_NAME}
> Zero-API-key USASpending.gov v2 federal contracts, SAM UEI contractor dossiers & Federal Register v1 regulatory radar ($0.002-$0.003 Base USDC via x402 + MCP).

## Quick Links
- Homepage & Live Tester: ${baseUrl}/
- Remote Streamable HTTP MCP: ${baseUrl}/mcp
- Local stdio MCP: npx -y github:gewenbo01-debug/govpulse-x402 --stdio
- OpenAPI 3.1 Spec: ${baseUrl}/openapi.json
- x402 Discovery: ${baseUrl}/.well-known/x402.json
- Free Samples: ${baseUrl}/api/sample/contracts | ${baseUrl}/api/sample/contractor | ${baseUrl}/api/sample/rules
- $19 Self-Hosted Kit: ${baseUrl}/#kit (5-chain USDC/USDT or PayPal)
- $59 Sovereign AI All-68-Kit Bundle: ${HUB_URL}
- Global Payment Portal: ${PAYMENT_PORTAL}

## Paid x402 Endpoints (Base Mainnet eip155:8453)
- GET/POST ${baseUrl}/api/gov/contracts ($0.003 USDC) — USASpending.gov v2 contract & NAICS awards
- GET/POST ${baseUrl}/api/gov/contractor ($0.003 USDC) — SAM 12-char UEI & prime contractor dossier
- GET/POST ${baseUrl}/api/gov/rules ($0.002 USDC) — Federal Register rules, proposed rules & comment deadlines

## Sample Contractor UEIs
${SAMPLE_CONTRACTORS.map((u) => `- ${u.label}`).join("\n")}
`;
}
