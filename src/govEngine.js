/**
 * Zero-API-Key USASpending.gov v2 & Federal Register v1 Intelligence Engine.
 * Pre-billing validation prevents x402 agents from paying for invalid UEI, NAICS, or short keywords.
 */

import crypto from "node:crypto";
import {
  DEFAULT_CONTRACTOR,
  DEFAULT_KEYWORD,
  DEFAULT_RULE_QUERY,
  DEFAULT_UEI,
  FEDERAL_REGISTER_URL,
  USASPENDING_AWARDS_URL,
  USASPENDING_RECIPIENT_URL,
  USER_AGENT,
} from "./config.js";

const CACHE = new Map();
const CACHE_TTL_MS = 180_000;
const VALID_RULE_TYPES = new Set(["ALL", "RULE", "PRORULE", "PRESDOCU", "NOTICE"]);

function sha256Hex(obj) {
  return crypto.createHash("sha256").update(JSON.stringify(obj)).digest("hex");
}

function getCached(key) {
  const hit = CACHE.get(key);
  if (hit && Date.now() - hit.ts < CACHE_TTL_MS) return hit.data;
  return null;
}

function setCached(key, data) {
  CACHE.set(key, { ts: Date.now(), data });
  return data;
}

export function isValidUei(raw) {
  const s = String(raw || "").trim().toUpperCase();
  return /^[A-Z0-9]{12}$/.test(s);
}

export function validateContractsParams(params = {}) {
  const keyword = params.keyword !== undefined ? String(params.keyword).trim() : DEFAULT_KEYWORD;
  if (keyword && keyword.length < 3) {
    return { ok: false, error: "keyword must be at least 3 characters (USASpending v2 requirement)." };
  }
  const naics = params.naics !== undefined ? String(params.naics).trim() : "";
  if (naics && !/^\d{2,6}$/.test(naics)) {
    return { ok: false, error: "naics must be a 2 to 6 digit NAICS code (e.g. 541512)." };
  }
  const days = params.days !== undefined && params.days !== "" ? Number(params.days) : 180;
  if (!Number.isInteger(days) || days < 1 || days > 1095) {
    return { ok: false, error: "days must be an integer between 1 and 1095." };
  }
  const minAmount =
    params.minAmount !== undefined && params.minAmount !== "" ? Number(params.minAmount) : 0;
  if (!Number.isFinite(minAmount) || minAmount < 0) {
    return { ok: false, error: "minAmount must be a non-negative number." };
  }
  const limit = params.limit !== undefined && params.limit !== "" ? Number(params.limit) : 5;
  if (!Number.isInteger(limit) || limit < 1 || limit > 20) {
    return { ok: false, error: "limit must be an integer between 1 and 20." };
  }
  const agency = params.agency !== undefined ? String(params.agency).trim() : "";
  return {
    ok: true,
    value: {
      keyword: keyword || DEFAULT_KEYWORD,
      naics,
      agency,
      days,
      minAmount,
      limit,
      sample: Boolean(params.sample),
    },
  };
}

export function validateContractorParams(params = {}) {
  const uei = params.uei !== undefined ? String(params.uei).trim().toUpperCase() : "";
  if (uei && !isValidUei(uei)) {
    return {
      ok: false,
      error: "uei must be exactly 12 uppercase alphanumeric characters (e.g. FSY4LVSBGWB7).",
    };
  }
  const name = params.name !== undefined ? String(params.name).trim() : "";
  if (!uei && !name) {
    // Allow default fallback to DEFAULT_CONTRACTOR when neither is explicitly invalid
  } else if (!uei && name.length < 2) {
    return { ok: false, error: "name must be at least 2 characters when uei is omitted." };
  }
  const limit = params.limit !== undefined && params.limit !== "" ? Number(params.limit) : 5;
  if (!Number.isInteger(limit) || limit < 1 || limit > 15) {
    return { ok: false, error: "limit must be an integer between 1 and 15." };
  }
  return {
    ok: true,
    value: {
      uei,
      name: name || (uei ? "" : DEFAULT_CONTRACTOR),
      limit,
      sample: Boolean(params.sample),
    },
  };
}

export function validateRulesParams(params = {}) {
  const query = params.query !== undefined ? String(params.query).trim() : DEFAULT_RULE_QUERY;
  if (query && query.length < 2) {
    return { ok: false, error: "query must be at least 2 characters." };
  }
  const type = String(params.type || "ALL").trim().toUpperCase();
  if (!VALID_RULE_TYPES.has(type)) {
    return { ok: false, error: "type must be ALL, RULE, PRORULE, PRESDOCU, or NOTICE." };
  }
  const agency = params.agency !== undefined ? String(params.agency).trim().toLowerCase() : "";
  const openComment =
    params.openComment === true || String(params.openComment || "").toLowerCase() === "true";
  const limit = params.limit !== undefined && params.limit !== "" ? Number(params.limit) : 5;
  if (!Number.isInteger(limit) || limit < 1 || limit > 20) {
    return { ok: false, error: "limit must be an integer between 1 and 20." };
  }
  return {
    ok: true,
    value: {
      query: query || DEFAULT_RULE_QUERY,
      type,
      agency,
      openComment,
      limit,
      sample: Boolean(params.sample),
    },
  };
}

async function fetchJsonWithTimeout(url, options = {}, timeoutMs = 14000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        "User-Agent": USER_AGENT,
        Accept: "application/json",
        ...(options.headers || {}),
      },
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} from upstream`);
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

function isoDateDaysAgo(days) {
  const d = new Date(Date.now() - days * 86400_000);
  return d.toISOString().slice(0, 10);
}

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function withAuditReceipt(payload) {
  return { ...payload, auditReceipt: sha256Hex(payload) };
}

export function getSampleContracts() {
  return withAuditReceipt({
    ok: true,
    source: "calibrated-sample",
    query: { keyword: DEFAULT_KEYWORD, naics: "541512", days: 180, limit: 3 },
    count: 2,
    totalObligatedUsd: 367530084.89,
    topAgencies: [{ agency: "Department of Defense", awards: 2, obligatedUsd: 367530084.89 }],
    awards: [
      {
        awardId: "W91RUS19F0174",
        recipientName: "GENERAL DYNAMICS INFORMATION TECHNOLOGY, INC.",
        recipientUei: "SMNWM6HN79X5",
        awardAmountUsd: 232311168.44,
        awardingAgency: "Department of Defense",
        startDate: "2019-07-01",
        endDate: "2026-11-30",
        description:
          "ARMY DEPARTMENT OF DEFENSE INFORMATION NETWORK (DODIN) CYBERSECURITY AND NETWORK OPERATIONS MISSION SUPPORT",
        url: "https://www.usaspending.gov/award/CONT_AWD_W91RUS19F0174_9700_47QTCK18D0003_4732",
      },
      {
        awardId: "N0001924C0057",
        recipientName: "GENERAL DYNAMICS ONE SOURCE LLC",
        recipientUei: "J8V4N7M5K2P9",
        awardAmountUsd: 135218916.45,
        awardingAgency: "Department of Defense",
        startDate: "2024-06-01",
        endDate: "2028-05-31",
        description: "NAVAL CYBERSECURITY SYSTEMS ENGINEERING AND ZERO-TRUST INTEGRATION",
        url: "https://www.usaspending.gov/award/CONT_AWD_N0001924C0057",
      },
    ],
  });
}

export function getSampleContractor() {
  return withAuditReceipt({
    ok: true,
    source: "calibrated-sample",
    query: { uei: DEFAULT_UEI, name: "palantir", limit: 3 },
    entitiesCount: 2,
    entities: [
      {
        uei: "FSY4LVSBGWB7",
        duns: "362130952",
        name: "PALANTIR TECHNOLOGIES INC.",
        recipientLevel: "P",
        total12mAmountUsd: 2328129616.01,
      },
      {
        uei: "HNN4F9JZWDY8",
        duns: "825284321",
        name: "PALANTIR USG INC",
        recipientLevel: "C",
        total12mAmountUsd: 1748956769.49,
      },
    ],
    recentPrimeAwards: [
      {
        awardId: "W911QY24C0031",
        recipientName: "PALANTIR USG INC",
        recipientUei: "HNN4F9JZWDY8",
        awardAmountUsd: 480000000,
        awardingAgency: "Department of Defense",
        startDate: "2024-05-29",
        endDate: "2029-05-28",
        description: "MAVEN SMART SYSTEM ENTERPRISE AI SOFTWARE LICENSE AND DEPLOYMENT",
      },
    ],
  });
}

export function getSampleRules() {
  return withAuditReceipt({
    ok: true,
    source: "calibrated-sample",
    query: { query: DEFAULT_RULE_QUERY, type: "PRORULE", limit: 3 },
    totalMatches: 272,
    count: 2,
    documents: [
      {
        documentNumber: "2026-12205",
        type: "Proposed Rule",
        title:
          "General Services Acquisition Regulation; Acquisition of Information and Communication Technology; Notice of Listening Sessions and Request for Comments",
        publicationDate: "2026-06-17",
        commentsCloseOn: "2026-07-17",
        openForComment: false,
        daysLeftToComment: 0,
        agencies: ["General Services Administration"],
        cfrReferences: ["48 CFR 539"],
        htmlUrl: "https://www.federalregister.gov/d/2026-12205",
      },
      {
        documentNumber: "2026-10811",
        type: "Rule",
        title: "Export Control Reform — Advanced Computing and AI Model Weight Compliance",
        publicationDate: "2026-05-22",
        commentsCloseOn: null,
        openForComment: false,
        daysLeftToComment: null,
        agencies: ["Bureau of Industry and Security", "Department of Commerce"],
        cfrReferences: ["15 CFR 742", "15 CFR 774"],
        htmlUrl: "https://www.federalregister.gov/d/2026-10811",
      },
    ],
  });
}

export async function runContractsSearch(rawParams = {}) {
  const chk = validateContractsParams(rawParams);
  if (!chk.ok) throw new Error(chk.error);
  const q = chk.value;
  if (q.sample) return getSampleContracts();

  const cacheKey = `contracts:${JSON.stringify(q)}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const filters = {
    time_period: [{ start_date: isoDateDaysAgo(q.days), end_date: todayIso() }],
    award_type_codes: ["A", "B", "C", "D"],
    keywords: [q.keyword],
  };
  if (q.naics) filters.naics_codes = [q.naics];
  if (q.agency) filters.agencies = [{ type: "awarding", tier: "toptier", name: q.agency }];
  if (q.minAmount > 0) filters.award_amounts = [{ lower_bound: q.minAmount }];

  const body = {
    fields: [
      "Award ID",
      "Recipient Name",
      "Recipient UEI",
      "Award Amount",
      "Awarding Agency",
      "Start Date",
      "End Date",
      "Description",
    ],
    filters,
    limit: q.limit,
    page: 1,
    sort: "Award Amount",
    order: "desc",
  };

  try {
    const data = await fetchJsonWithTimeout(USASPENDING_AWARDS_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    const awards = (data.results || []).map((r) => ({
      awardId: r["Award ID"] || null,
      recipientName: r["Recipient Name"] || null,
      recipientUei: r["Recipient UEI"] || null,
      awardAmountUsd: Number(r["Award Amount"] || 0),
      awardingAgency: r["Awarding Agency"] || null,
      startDate: r["Start Date"] || null,
      endDate: r["End Date"] || null,
      description: r.Description ? String(r.Description).slice(0, 260) : null,
      url: r.generated_internal_id
        ? `https://www.usaspending.gov/award/${r.generated_internal_id}`
        : null,
    }));

    const agencyMap = new Map();
    let totalObligatedUsd = 0;
    for (const a of awards) {
      totalObligatedUsd += a.awardAmountUsd;
      const ag = a.awardingAgency || "Unknown Agency";
      const prev = agencyMap.get(ag) || { agency: ag, awards: 0, obligatedUsd: 0 };
      prev.awards += 1;
      prev.obligatedUsd = Number((prev.obligatedUsd + a.awardAmountUsd).toFixed(2));
      agencyMap.set(ag, prev);
    }

    const out = withAuditReceipt({
      ok: true,
      source: "usaspending-v2-live",
      query: q,
      count: awards.length,
      totalObligatedUsd: Number(totalObligatedUsd.toFixed(2)),
      topAgencies: [...agencyMap.values()].sort((a, b) => b.obligatedUsd - a.obligatedUsd),
      awards,
    });
    return setCached(cacheKey, out);
  } catch (err) {
    const fb = getSampleContracts();
    return withAuditReceipt({
      ...fb,
      source: "calibrated-fallback",
      query: q,
      upstreamError: err?.message || "USASpending timeout",
    });
  }
}

export async function runContractorLookup(rawParams = {}) {
  const chk = validateContractorParams(rawParams);
  if (!chk.ok) throw new Error(chk.error);
  const q = chk.value;
  if (q.sample) return getSampleContractor();

  const cacheKey = `contractor:${JSON.stringify(q)}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const lookupTerm = q.uei || q.name || DEFAULT_CONTRACTOR;

  try {
    const recData = await fetchJsonWithTimeout(USASPENDING_RECIPIENT_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ keyword: lookupTerm, limit: q.limit }),
    });

    const entities = (recData.results || []).map((e) => ({
      uei: e.uei || null,
      duns: e.duns || null,
      name: e.name || null,
      recipientLevel: e.recipient_level || null,
      total12mAmountUsd: Number(e.amount || 0),
    }));

    const searchName = entities[0]?.name || q.name || lookupTerm;
    const awardData = await fetchJsonWithTimeout(USASPENDING_AWARDS_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fields: [
          "Award ID",
          "Recipient Name",
          "Recipient UEI",
          "Award Amount",
          "Awarding Agency",
          "Start Date",
          "End Date",
          "Description",
        ],
        filters: {
          time_period: [{ start_date: isoDateDaysAgo(730), end_date: todayIso() }],
          award_type_codes: ["A", "B", "C", "D"],
          recipient_search_text: [q.uei || searchName],
        },
        limit: q.limit,
        page: 1,
        sort: "Award Amount",
        order: "desc",
      }),
    }).catch(() => ({ results: [] }));

    const recentPrimeAwards = (awardData.results || []).map((r) => ({
      awardId: r["Award ID"] || null,
      recipientName: r["Recipient Name"] || null,
      recipientUei: r["Recipient UEI"] || null,
      awardAmountUsd: Number(r["Award Amount"] || 0),
      awardingAgency: r["Awarding Agency"] || null,
      startDate: r["Start Date"] || null,
      endDate: r["End Date"] || null,
      description: r.Description ? String(r.Description).slice(0, 220) : null,
    }));

    const out = withAuditReceipt({
      ok: true,
      source: "usaspending-v2-live",
      query: q,
      entitiesCount: entities.length,
      entities,
      recentPrimeAwards,
    });
    return setCached(cacheKey, out);
  } catch (err) {
    const fb = getSampleContractor();
    return withAuditReceipt({
      ...fb,
      source: "calibrated-fallback",
      query: q,
      upstreamError: err?.message || "USASpending recipient timeout",
    });
  }
}

export async function runRulesSearch(rawParams = {}) {
  const chk = validateRulesParams(rawParams);
  if (!chk.ok) throw new Error(chk.error);
  const q = chk.value;
  if (q.sample) return getSampleRules();

  const cacheKey = `rules:${JSON.stringify(q)}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const sp = new URLSearchParams();
  sp.set("per_page", String(q.limit));
  sp.set("conditions[term]", q.query);
  if (q.type && q.type !== "ALL") sp.append("conditions[type][]", q.type);
  if (q.agency) sp.append("conditions[agencies][]", q.agency);
  if (q.openComment) sp.set("conditions[comment_date][gte]", todayIso());
  for (const field of [
    "title",
    "document_number",
    "type",
    "publication_date",
    "comments_close_on",
    "html_url",
    "agencies",
    "cfr_references",
    "abstract",
  ]) {
    sp.append("fields[]", field);
  }

  try {
    const data = await fetchJsonWithTimeout(`${FEDERAL_REGISTER_URL}?${sp.toString()}`);
    const nowMs = Date.now();
    const documents = (data.results || []).map((doc) => {
      let daysLeftToComment = null;
      let openForComment = false;
      if (doc.comments_close_on) {
        const closeMs = Date.parse(`${doc.comments_close_on}T23:59:59Z`);
        if (Number.isFinite(closeMs)) {
          const diffDays = Math.ceil((closeMs - nowMs) / 86400_000);
          daysLeftToComment = Math.max(0, diffDays);
          openForComment = closeMs >= nowMs;
        }
      }
      return {
        documentNumber: doc.document_number || null,
        type: doc.type || null,
        title: doc.title || null,
        publicationDate: doc.publication_date || null,
        commentsCloseOn: doc.comments_close_on || null,
        openForComment,
        daysLeftToComment,
        agencies: (doc.agencies || []).map((a) => a.name).filter(Boolean),
        cfrReferences: (doc.cfr_references || [])
          .map((c) => (c.title && c.part ? `${c.title} CFR ${c.part}` : null))
          .filter(Boolean),
        abstract: doc.abstract ? String(doc.abstract).slice(0, 260) : null,
        htmlUrl: doc.html_url || null,
      };
    });

    const out = withAuditReceipt({
      ok: true,
      source: "federalregister-v1-live",
      query: q,
      totalMatches: Number(data.count || documents.length),
      count: documents.length,
      documents,
    });
    return setCached(cacheKey, out);
  } catch (err) {
    const fb = getSampleRules();
    return withAuditReceipt({
      ...fb,
      source: "calibrated-fallback",
      query: q,
      upstreamError: err?.message || "Federal Register timeout",
    });
  }
}
