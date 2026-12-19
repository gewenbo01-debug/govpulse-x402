#!/usr/bin/env node
/**
 * GovPulse x402 CLI & local stdio MCP server.
 */

import readline from "node:readline";
import { CANONICAL_URL, DEFAULT_CONTRACTOR, DEFAULT_KEYWORD, DEFAULT_RULE_QUERY } from "../src/config.js";
import { handleMcpRequest } from "../src/mcp.js";
import {
  getSampleContractor,
  getSampleContracts,
  getSampleRules,
  isValidUei,
  runContractorLookup,
  runContractsSearch,
  runRulesSearch,
} from "../src/govEngine.js";

function runStdioMcp() {
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  rl.on("line", async (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    try {
      const rpc = JSON.parse(trimmed);
      const res = await handleMcpRequest(rpc, { baseUrl: CANONICAL_URL, headers: {} });
      if (res !== null) process.stdout.write(`${JSON.stringify(res)}\n`);
    } catch (err) {
      process.stdout.write(
        `${JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: err.message } })}\n`
      );
    }
  });
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes("--stdio")) {
    runStdioMcp();
    return;
  }

  if (args.includes("--sample")) {
    console.log(
      JSON.stringify(
        {
          contracts: getSampleContracts(),
          contractor: getSampleContractor(),
          rules: getSampleRules(),
        },
        null,
        2
      )
    );
    return;
  }

  const cIdx = args.indexOf("--contracts");
  if (cIdx >= 0) {
    const keyword = args[cIdx + 1] && !args[cIdx + 1].startsWith("--") ? args[cIdx + 1] : DEFAULT_KEYWORD;
    const naics = args[cIdx + 2] && !args[cIdx + 2].startsWith("--") ? args[cIdx + 2] : "";
    console.log(JSON.stringify(await runContractsSearch({ keyword, naics, limit: 3 }), null, 2));
    return;
  }

  const uIdx = args.indexOf("--contractor");
  if (uIdx >= 0) {
    const term = args[uIdx + 1] && !args[uIdx + 1].startsWith("--") ? args[uIdx + 1] : DEFAULT_CONTRACTOR;
    const payload = isValidUei(term) ? { uei: term.toUpperCase(), limit: 3 } : { name: term, limit: 3 };
    console.log(JSON.stringify(await runContractorLookup(payload), null, 2));
    return;
  }

  const rIdx = args.indexOf("--rules");
  if (rIdx >= 0) {
    const query = args[rIdx + 1] && !args[rIdx + 1].startsWith("--") ? args[rIdx + 1] : DEFAULT_RULE_QUERY;
    const type = args[rIdx + 2] && !args[rIdx + 2].startsWith("--") ? args[rIdx + 2] : "ALL";
    console.log(JSON.stringify(await runRulesSearch({ query, type, limit: 3 }), null, 2));
    return;
  }

  console.log(`GovPulse x402 CLI (${CANONICAL_URL})
Usage:
  govpulse-x402 --sample
  govpulse-x402 --contracts [keyword] [naics]
  govpulse-x402 --contractor [12-char-uei | company-name]
  govpulse-x402 --rules [query] [ALL|RULE|PRORULE|PRESDOCU|NOTICE]
  govpulse-x402 --stdio`);
}

main().catch((err) => {
  console.error(JSON.stringify({ error: err.message }));
  process.exit(1);
});
