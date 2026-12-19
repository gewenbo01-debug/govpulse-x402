import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import http from "node:http";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { GOV_GUIDES, PAY_TO_ADDRESS } from "../src/config.js";
import {
  isValidUei,
  validateContractorParams,
  validateContractsParams,
  validateRulesParams,
} from "../src/govEngine.js";
import { routeRequest } from "../src/router.js";
import {
  buildSampleZipBuffer,
  buildZipBuffer,
  inspectStablecoinLogs,
  issueKitToken,
  verifyKitToken,
} from "../src/txVerifier.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

test("SAM UEI validation and pre-billing parameter validators handle edge cases", () => {
  assert.equal(isValidUei("FSY4LVSBGWB7"), true);
  assert.equal(isValidUei("fsy4lvsbgwb7"), true);
  assert.equal(isValidUei("12345"), false);
  assert.equal(isValidUei("FSY4LVSBGW$7"), false);

  assert.equal(validateContractsParams({ keyword: "cybersecurity", naics: "541512", days: 180, limit: 5 }).ok, true);
  assert.equal(validateContractsParams({ keyword: "ai" }).ok, false);
  assert.equal(validateContractsParams({ naics: "ABC" }).ok, false);
  assert.equal(validateContractsParams({ limit: 50 }).ok, false);

  assert.equal(validateContractorParams({ uei: "FSY4LVSBGWB7", limit: 5 }).ok, true);
  assert.equal(validateContractorParams({ uei: "BADUEI" }).ok, false);
  assert.equal(validateContractorParams({ name: "a" }).ok, false);

  assert.equal(validateRulesParams({ query: "export control", type: "PRORULE", limit: 5 }).ok, true);
  assert.equal(validateRulesParams({ type: "INVALID" }).ok, false);
  assert.equal(validateRulesParams({ limit: 99 }).ok, false);
});

test("txVerifier ZIP builders, HMAC tokens, and Arbitrum USDT verification work", () => {
  const proZip = buildZipBuffer();
  assert.equal(proZip.readUInt32LE(0), 0x04034b50);
  const sampleZip = buildSampleZipBuffer();
  assert.equal(sampleZip.readUInt32LE(0), 0x04034b50);

  const tok = issueKitToken({ payer: "0xabc", chain: "arbitrum", tokenSymbol: "USDT", txHash: "0x1", amountUsd: 19 });
  assert.equal(verifyKitToken(tok).valid, true);
  assert.equal(verifyKitToken(`${tok}x`).valid, false);

  const transferTopic = "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";
  const logs = [
    {
      address: "0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9",
      topics: [
        transferTopic,
        "0x0000000000000000000000001111111111111111111111111111111111111111",
        `0x000000000000000000000000${PAY_TO_ADDRESS.slice(2).toLowerCase()}`,
      ],
      data: "0x" + (19_000_000).toString(16).padStart(64, "0"),
    },
  ];
  const res = inspectStablecoinLogs({ chainKey: "arbitrum", logs });
  assert.equal(res.matched, true);
  assert.equal(res.tokenSymbol, "USDT");
  assert.equal(res.amountUsd, 19);
});

test("HTTP router serves HTML/discovery/402-first/MCP endpoints cleanly", async () => {
  const srv = http.createServer((req, res) => routeRequest(req, res));
  await new Promise((resolve) => srv.listen(0, "127.0.0.1", resolve));
  const { port } = srv.address();
  const base = `http://127.0.0.1:${port}`;

  try {
    const routes = [
      "/",
      "/report",
      "/report?mode=contractor",
      "/report?mode=rules",
      "/badge.svg",
      "/icon.svg",
      "/sitemap.xml",
      "/robots.txt",
      "/llms.txt",
      "/.well-known/x402.json",
      "/.well-known/mcp.json",
      "/openapi.json",
      "/api/health",
      "/api/sample/contracts",
      "/api/sample/contractor",
      "/api/sample/rules",
      "/api/kit-manifest",
      "/api/sample-kit",
      ...GOV_GUIDES.map((g) => `/guides/${g.slug}`),
    ];

    for (const p of routes) {
      const r = await fetch(`${base}${p}`);
      assert.equal(r.status, 200, `GET ${p} failed with ${r.status}`);
      const h = await fetch(`${base}${p}`, { method: "HEAD" });
      assert.equal(h.status, 200, `HEAD ${p} failed with ${h.status}`);
    }

    for (const paid of ["/api/gov/contracts", "/api/gov/contractor", "/api/gov/rules"]) {
      const r = await fetch(`${base}${paid}`);
      assert.equal(r.status, 402, `Expected 402 on ${paid}`);
      assert.ok(r.headers.get("payment-required"), `Missing PAYMENT-REQUIRED on ${paid}`);
      const body = await r.json();
      assert.equal(body.x402Version, 2);
      assert.ok(body.extensions?.bazaar?.discoverable);
    }

    const previewBad = await fetch(`${base}/api/preview`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: "contracts", keyword: "ai" }),
    });
    assert.equal(previewBad.status, 400);

    const previewSample = await fetch(`${base}/api/preview`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: "contractor", sample: true }),
    });
    assert.equal(previewSample.status, 200);
    const previewJson = await previewSample.json();
    assert.equal(previewJson.entitiesCount, 2);

    const mcpInit = await fetch(`${base}/mcp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: {} }),
    });
    assert.equal(mcpInit.status, 200);
    const mcpTools = await fetch(`${base}/mcp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list", params: {} }),
    });
    const toolsJson = await mcpTools.json();
    assert.equal(toolsJson.result.tools.length, 6);
    assert.ok(toolsJson.result.tools.every((t) => t.annotations?.readOnlyHint === true));
  } finally {
    srv.close();
  }
});

test("CLI stdio MCP and --sample work deterministically", async () => {
  const cliPath = path.resolve(__dirname, "..", "bin", "cli.mjs");
  const out = await new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [cliPath, "--stdio"], { stdio: ["pipe", "pipe", "pipe"] });
    let buf = "";
    child.stdout.on("data", (d) => {
      buf += d.toString();
      if (buf.includes("\n")) child.kill();
    });
    child.on("error", reject);
    child.on("close", () => resolve(buf));
    child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: 7, method: "tools/list", params: {} }) + "\n");
  });
  const parsed = JSON.parse(out.trim());
  assert.equal(parsed.id, 7);
  assert.equal(parsed.result.tools.length, 6);
});
