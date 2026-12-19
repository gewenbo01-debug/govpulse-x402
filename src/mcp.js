/**
 * Streamable HTTP & stdio MCP Server for GovPulse x402.
 */

import {
  CANONICAL_URL,
  PRICING,
  SERVICE_ID,
  SERVICE_NAME,
  SERVICE_VERSION,
} from "./config.js";
import {
  getSampleContractor,
  getSampleContracts,
  getSampleRules,
  runContractorLookup,
  runContractsSearch,
  runRulesSearch,
  validateContractorParams,
  validateContractsParams,
  validateRulesParams,
} from "./govEngine.js";
import { buildPaymentRequiredBody, extractPaymentHeader, verifyAndSettleX402 } from "./x402.js";

const TOOL_LIST = [
  {
    name: "search_federal_contracts",
    description:
      "Search $6T+/yr USASpending.gov v2 federal prime contracts & IDVs by keyword (>=3 chars), NAICS code, awarding agency, minAmount & days (or pass sample=true).",
    annotations: {
      title: "USASpending Federal Contracts",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        keyword: { type: "string", minLength: 3, maxLength: 100, description: "Search keyword (>=3 chars, default cybersecurity)" },
        naics: { type: "string", pattern: "^\\d{2,6}$", description: "Optional 2-6 digit NAICS code e.g. 541512" },
        agency: { type: "string", maxLength: 100, description: "Optional awarding agency e.g. Department of Defense" },
        days: { type: "integer", minimum: 1, maximum: 1095, description: "Lookback days 1..1095 (default 180)" },
        minAmount: { type: "number", minimum: 0, description: "Optional minimum award USD" },
        limit: { type: "integer", minimum: 1, maximum: 20, description: "Results 1..20 (default 5)" },
        sample: { type: "boolean", description: "Return calibrated offline sample without network calls" },
      },
    },
  },
  {
    name: "lookup_contractor_dossier",
    description:
      "Lookup US federal contractors by 12-character SAM UEI or legal company name, returning parent/child entities, total 12m awards & recent prime contracts (or pass sample=true).",
    annotations: {
      title: "SAM UEI Contractor Dossier",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        uei: { type: "string", minLength: 12, maxLength: 12, description: "Optional 12-char SAM UEI e.g. FSY4LVSBGWB7" },
        name: { type: "string", minLength: 2, maxLength: 100, description: "Contractor name e.g. palantir, anduril" },
        limit: { type: "integer", minimum: 1, maximum: 15, description: "Results 1..15 (default 5)" },
        sample: { type: "boolean", description: "Return calibrated offline sample without network calls" },
      },
    },
  },
  {
    name: "search_federal_register_rules",
    description:
      "Query Federal Register v1 Rules, Proposed Rules, Executive Orders & Notices with CFR citations and open public comment countdowns (or pass sample=true).",
    annotations: {
      title: "Federal Register Rules Radar",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        query: { type: "string", minLength: 2, maxLength: 100, description: "Topic query e.g. artificial intelligence, export control" },
        type: {
          type: "string",
          enum: ["ALL", "RULE", "PRORULE", "PRESDOCU", "NOTICE"],
          description: "Federal Register document type (default ALL)",
        },
        agency: { type: "string", maxLength: 100, description: "Optional Federal Register agency slug" },
        openComment: { type: "boolean", description: "Filter to rules currently open for public comment" },
        limit: { type: "integer", minimum: 1, maximum: 20, description: "Results 1..20 (default 5)" },
        sample: { type: "boolean", description: "Return calibrated offline sample without network calls" },
      },
    },
  },
  {
    name: "get_govpulse_health",
    description: "Check GovPulse x402 service health, upstream government APIs & pricing metadata.",
    annotations: {
      title: "GovPulse Service Health",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {},
    },
  },
  {
    name: "preview_govcon_sample",
    description: "Return deterministic offline samples for contracts, SAM UEI contractor dossier, or Federal Register rules.",
    annotations: {
      title: "GovCon Sample Preview",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        mode: { type: "string", enum: ["contracts", "contractor", "rules"], description: "Sample dataset to return" },
      },
    },
  },
  {
    name: "get_govpulse_pricing",
    description: "Return Base USDC x402 per-call pricing and $19 5-chain self-hosted GovCon Data Kit details.",
    annotations: {
      title: "GovPulse Pricing & Kit Info",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {},
    },
  },
];

export const MCP_TOOLS = TOOL_LIST;

function jsonContent(obj) {
  return { content: [{ type: "text", text: JSON.stringify(obj, null, 2) }] };
}

export async function handleMcpRequest(rpc, { baseUrl = CANONICAL_URL, headers = {} } = {}) {
  if (!rpc || typeof rpc !== "object") {
    return { jsonrpc: "2.0", id: null, error: { code: -32600, message: "Invalid JSON-RPC request" } };
  }
  const { id, method, params } = rpc;
  if (method === "notifications/initialized" || method === "notifications/cancelled") {
    return null;
  }

  if (method === "initialize") {
    return {
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: "2025-03-26",
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: SERVICE_ID, title: SERVICE_NAME, version: SERVICE_VERSION },
      },
    };
  }

  if (method === "ping") {
    return { jsonrpc: "2.0", id, result: {} };
  }

  if (method === "tools/list") {
    return { jsonrpc: "2.0", id, result: { tools: TOOL_LIST } };
  }

  if (method === "tools/call") {
    const toolName = params?.name;
    const args = params?.arguments || {};

    if (toolName === "get_govpulse_health") {
      return {
        jsonrpc: "2.0",
        id,
        result: jsonContent({
          ok: true,
          service: SERVICE_ID,
          canonicalUrl: CANONICAL_URL,
          upstreams: ["USASpending.gov v2", "Federal Register v1"],
          tools: TOOL_LIST.length,
        }),
      };
    }

    if (toolName === "get_govpulse_pricing") {
      return {
        jsonrpc: "2.0",
        id,
        result: jsonContent({
          x402Endpoints: [
            { path: "/api/gov/contracts", usd: 0.003 },
            { path: "/api/gov/contractor", usd: 0.003 },
            { path: "/api/gov/rules", usd: 0.002 },
          ],
          selfHostedKitUsd: PRICING.kitUsd,
          checkoutUrl: `${CANONICAL_URL}/#kit`,
        }),
      };
    }

    if (toolName === "preview_govcon_sample") {
      const m = args.mode || "contracts";
      const data =
        m === "contractor" ? getSampleContractor() : m === "rules" ? getSampleRules() : getSampleContracts();
      return { jsonrpc: "2.0", id, result: jsonContent(data) };
    }

    const paymentHeader = extractPaymentHeader(headers);

    if (toolName === "search_federal_contracts") {
      const chk = validateContractsParams(args);
      if (!chk.ok) {
        return { jsonrpc: "2.0", id, isError: true, result: jsonContent({ error: chk.error }) };
      }
      if (args.sample) {
        return { jsonrpc: "2.0", id, result: jsonContent(getSampleContracts()) };
      }
      if (paymentHeader) {
        const settled = await verifyAndSettleX402({
          paymentPayload: paymentHeader,
          amountAtomic: PRICING.contractsAtomic,
          resourceUrl: `${baseUrl}/api/gov/contracts`,
          description: "USASpending.gov v2 federal contract awards search",
        });
        if (!settled.ok) {
          return {
            jsonrpc: "2.0",
            id,
            result: {
              isError: true,
              ...jsonContent({
                error: "Payment verification failed",
                reason: settled.reason,
                x402: buildPaymentRequiredBody({
                  amountAtomic: PRICING.contractsAtomic,
                  resourceUrl: `${baseUrl}/api/gov/contracts`,
                  description: "USASpending.gov v2 federal contract awards search",
                }),
              }),
            },
          };
        }
      }
      const data = await runContractsSearch(args);
      return { jsonrpc: "2.0", id, result: jsonContent(data) };
    }

    if (toolName === "lookup_contractor_dossier") {
      const chk = validateContractorParams(args);
      if (!chk.ok) {
        return { jsonrpc: "2.0", id, isError: true, result: jsonContent({ error: chk.error }) };
      }
      if (args.sample) {
        return { jsonrpc: "2.0", id, result: jsonContent(getSampleContractor()) };
      }
      if (paymentHeader) {
        const settled = await verifyAndSettleX402({
          paymentPayload: paymentHeader,
          amountAtomic: PRICING.contractorAtomic,
          resourceUrl: `${baseUrl}/api/gov/contractor`,
          description: "SAM UEI & USASpending contractor dossier",
        });
        if (!settled.ok) {
          return {
            jsonrpc: "2.0",
            id,
            result: {
              isError: true,
              ...jsonContent({ error: "Payment verification failed", reason: settled.reason }),
            },
          };
        }
      }
      const data = await runContractorLookup(args);
      return { jsonrpc: "2.0", id, result: jsonContent(data) };
    }

    if (toolName === "search_federal_register_rules") {
      const chk = validateRulesParams(args);
      if (!chk.ok) {
        return { jsonrpc: "2.0", id, isError: true, result: jsonContent({ error: chk.error }) };
      }
      if (args.sample) {
        return { jsonrpc: "2.0", id, result: jsonContent(getSampleRules()) };
      }
      if (paymentHeader) {
        const settled = await verifyAndSettleX402({
          paymentPayload: paymentHeader,
          amountAtomic: PRICING.rulesAtomic,
          resourceUrl: `${baseUrl}/api/gov/rules`,
          description: "Federal Register rules and comment countdown",
        });
        if (!settled.ok) {
          return {
            jsonrpc: "2.0",
            id,
            result: {
              isError: true,
              ...jsonContent({ error: "Payment verification failed", reason: settled.reason }),
            },
          };
        }
      }
      const data = await runRulesSearch(args);
      return { jsonrpc: "2.0", id, result: jsonContent(data) };
    }

    return { jsonrpc: "2.0", id, error: { code: -32601, message: `Unknown tool: ${toolName}` } };
  }

  return { jsonrpc: "2.0", id, error: { code: -32601, message: `Method not found: ${method}` } };
}
