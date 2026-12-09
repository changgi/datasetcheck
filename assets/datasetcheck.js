/*!
 * datasetcheck.js — 행정정보 데이터세트 등록·선별 대장의 셈.
 * 화면(app.js)은 이 파일의 analyze·toCsv·AXES 만 쓴다. 서버·외부 요청 없음.
 *
 * 근거는 다음이다.
 *  · 「공공기록물 관리에 관한 법률」은 기록물을 업무와 관련하여 생산하거나 접수한 문서·도서·
 *    대장·카드·도면·시청각물·전자문서 등 모든 형태의 기록정보 자료와 그 관리에 필요한
 *    장비·용품으로 정의하고(제3조제2호), 전자문서는 전자적 방식으로 처리하여 작성한 문서로
 *    본다(제3조제5호). 행정정보 데이터세트는 행정기관이 업무에 쓰는 표·필드·코드의 묶음으로,
 *    종이 대장과 같은 업무의 결과이면서 시스템 안에서만 존재한다.
 *  · 국가기록원의 「행정정보 데이터세트 기록관리 기준」은 데이터세트를 기록관리 대상으로
 *    등록하고, 정의(테이블·필드·키)·메타데이터·보존기간·처분·연계·보안등급을 갖추어
 *    관리하도록 한다. 이 도구는 그 기준을 대장의 열로 옮겨, 한 줄이 비어 있으면 어느
 *    기준이 비었는지 행 번호로 짚는다.
 *  · 데이터세트는 문서처럼 철·건으로 묶이지 않고 스키마가 바뀌며 갱신된다. 그래서 여덟
 *    신호에는 등록·정의뿐 아니라 갱신 주기와 최종 갱신일, 다른 시스템과의 연계, 개인정보
 *    등급, 품질 점검이 들어간다. 갱신이 멈춘 데이터세트는 기록이 아니라 잔여물이다.
 *
 * 이 도구는 대장에 적힌 글자만 센다. 데이터세트의 실제 내용·품질·개인정보 포함 여부를
 * 읽지 않는다. 낮은 점수는 "이 대장으로 처분을 결정해도 되는지 다시 보라"는 뜻이다.
 */

export const VERSION = "1.0.0";
export const RULE_DATE = "2026-12-10";

export const AXES = [
  { key: "registration", ko: "등록·식별", en: "Registration", max: 18 },
  { key: "metadata", ko: "메타데이터", en: "Metadata", max: 14 },
  { key: "structure", ko: "정의·구조", en: "Definition", max: 12 },
  { key: "selection", ko: "선별·보존", en: "Selection & retention", max: 16 },
  { key: "freshness", ko: "갱신·이력", en: "Currency", max: 12 },
  { key: "linkage", ko: "연계·의존", en: "Linkage", max: 10 },
  { key: "privacy", ko: "보호·개인정보", en: "Protection", max: 10 },
  { key: "quality", ko: "점검·품질", en: "Quality check", max: 8 },
];

const COLS = {
  id: ["데이터세트ID", "데이터세트번호", "데이터세트아이디", "관리번호", "번호", "id", "dataset id"],
  name: ["데이터세트명", "데이터세트", "명칭", "이름", "name", "dataset", "dataset name", "title"],
  dept: ["관리부서", "담당부서", "소관부서", "부서", "department", "dept", "unit", "owner unit"],
  system: ["원천시스템", "시스템", "생성시스템", "원시스템", "업무시스템", "source system", "system", "application"],
  basis: ["근거", "법적근거", "설치근거", "운영근거", "basis", "legal basis", "authority"],
  cycle: ["갱신주기", "갱신", "주기", "생산주기", "update cycle", "cycle", "frequency"],
  last: ["최종갱신", "최종수정", "최종갱신일", "기준일", "last update", "last updated", "as of"],
  fields: ["항목수", "필드수", "컬럼수", "항목", "필드", "columns", "fields", "field count"],
  key: ["키", "식별자", "기본키", "주키", "key", "primary key", "identifier"],
  meta: ["메타데이터", "메타", "등록여부", "메타등록", "metadata", "meta"],
  retention: ["보존기간", "보존", "retention", "retention period"],
  disposal: ["처분", "처분방법", "이관폐기", "이관·폐기", "disposition", "disposal"],
  link: ["연계", "연계시스템", "활용시스템", "사용시스템", "link", "linked systems", "consumers"],
  privacy: ["개인정보", "개인정보등급", "민감도", "보안등급", "등급", "privacy", "sensitivity", "classification"],
  owner: ["담당", "담당자", "책임자", "owner", "contact"],
  quality: ["품질점검", "점검", "품질", "품질관리", "quality", "quality check", "review"],
  note: ["비고", "메모", "참고", "note", "remark"],
};

const norm = (s) => String(s == null ? "" : s).replace(/\s+/g, " ").trim();
const low = (s) => norm(s).toLowerCase();
const hkey = (s) => low(s).replace(/[\s·・.\-_/()[\]{}]/g, "");

const NONE = /^(없음|없|무|미기재|미정|미해당|해당\s*없음|해당없음|비해당|no|none|n|-|—|na|n\/a|not set|not applicable)$/i;
const CHECK_ONLY = /^(o|y|yes|ok|유|있음|등록|완료|예|checked|done|registered|✓|√)$/i;

function splitLines(text) {
  return String(text || "").replace(/\r\n?/g, "\n").split("\n").filter((l) => l.trim() !== "");
}

function detectDelim(line) {
  const tabs = (line.match(/\t/g) || []).length;
  const commas = (line.match(/,/g) || []).length;
  return tabs > commas ? "\t" : ",";
}

export function parseCsvLine(line, delim) {
  const out = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === delim) { out.push(cur); cur = ""; }
    else cur += ch;
  }
  out.push(cur);
  return out.map((v) => v.trim());
}

function mapHeader(header) {
  const keys = header.map(hkey);
  const map = {};
  const used = new Set();
  for (const [field, aliases] of Object.entries(COLS)) {
    const idx = keys.findIndex((h, i) => !used.has(i) && aliases.some((a) => hkey(a) === h));
    if (idx >= 0) { map[field] = idx; used.add(idx); }
  }
  return map;
}

export function parseTable(text) {
  const lines = splitLines(text);
  if (!lines.length) return { ok: false, error: "empty" };
  const delim = detectDelim(lines[0]);
  const header = parseCsvLine(lines[0], delim);
  const map = mapHeader(header);
  if (map.name === undefined && map.id === undefined) return { ok: false, error: "header" };
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const cells = parseCsvLine(lines[i], delim);
    if (cells.every((c) => c === "")) continue;
    const pick = (k) => (map[k] === undefined ? "" : norm(cells[map[k]]));
    rows.push({
      i: rows.length + 1,
      line: i + 1,
      id: pick("id"),
      nameRaw: pick("name"),
      deptRaw: pick("dept"),
      systemRaw: pick("system"),
      basisRaw: pick("basis"),
      cycleRaw: pick("cycle"),
      lastRaw: pick("last"),
      fieldsRaw: pick("fields"),
      keyRaw: pick("key"),
      metaRaw: pick("meta"),
      retentionRaw: pick("retention"),
      disposalRaw: pick("disposal"),
      linkRaw: pick("link"),
      privacyRaw: pick("privacy"),
      ownerRaw: pick("owner"),
      qualityRaw: pick("quality"),
      noteRaw: pick("note"),
    });
  }
  if (!rows.length) return { ok: false, error: "empty" };
  return { ok: true, header, map, rows, delim };
}

/* ── 값 해석 ─────────────────────────────────────────── */
export function parseNumber(raw) {
  const s = norm(raw).replace(/,/g, "");
  if (!s || NONE.test(low(s))) return null;
  const m = s.match(/-?\d+(?:\.\d+)?/);
  if (!m) return null;
  const v = Number(m[0]);
  return Number.isFinite(v) ? v : null;
}

export const CYCLES = [
  { key: "realtime", ko: "실시간", en: "Real time" },
  { key: "daily", ko: "일", en: "Daily" },
  { key: "weekly", ko: "주", en: "Weekly" },
  { key: "monthly", ko: "월", en: "Monthly" },
  { key: "quarterly", ko: "분기", en: "Quarterly" },
  { key: "half", ko: "반기", en: "Half-year" },
  { key: "yearly", ko: "연", en: "Yearly" },
  { key: "ad_hoc", ko: "수시", en: "As needed" },
];

/* 갱신 주기 — 실시간·일·주·월·분기·반기·연·수시를 읽는다. */
export function parseCycle(raw) {
  const s = norm(raw);
  if (!s || NONE.test(low(s))) return { kind: "none", text: "" };
  if (/실시간|real[\s-]*time|stream/i.test(s)) return { kind: "realtime", text: s, months: 0 };
  if (/매일|일별|일\s*단위|daily|every\s*day|^일$|^1일$/i.test(s)) return { kind: "daily", text: s, months: 0.03 };
  if (/매주|주별|주\s*단위|weekly|every\s*week|^주$|^1주$/i.test(s)) return { kind: "weekly", text: s, months: 0.23 };
  if (/매월|월별|월\s*단위|monthly|every\s*month|^월$|^1개월$|^1월$/i.test(s)) return { kind: "monthly", text: s, months: 1 };
  if (/분기|quarter|3개월/i.test(s)) return { kind: "quarterly", text: s, months: 3 };
  if (/반기|half|6개월/i.test(s)) return { kind: "half", text: s, months: 6 };
  if (/매년|연\s*1회|연간|년\s*1회|yearly|annual|every\s*year|^연$|^1년$/i.test(s)) return { kind: "yearly", text: s, months: 12 };
  if (/수시|비정기|필요\s*시|as\s*needed|ad\s*hoc/i.test(s)) return { kind: "ad_hoc", text: s, months: null };
  if (/\d+\s*(개월|달|month)/i.test(s)) {
    const m = s.match(/(\d+)\s*(?:개월|달|month)/i);
    return { kind: "months", text: s, months: Number(m[1]) };
  }
  return { kind: "unknown", text: s, months: null };
}

/* 최종 갱신일 — 2026-05-31, 2026.5.31, 2026년 5월, 2026-05, 2026.5 를 읽는다. */
export function parseLast(raw) {
  const s = norm(raw);
  if (!s || NONE.test(low(s))) return { kind: "none", text: "" };
  let m = s.match(/(\d{4})[-./년]\s*(\d{1,2})[-./월]\s*(\d{1,2})/);
  if (m) {
    const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
    if (mo >= 1 && mo <= 12 && d >= 1 && d <= 31) return { kind: "date", text: s, y, m: mo, d };
  }
  m = s.match(/(\d{4})[-./년]\s*(\d{1,2})/);
  if (m) {
    const y = Number(m[1]), mo = Number(m[2]);
    if (mo >= 1 && mo <= 12) return { kind: "month", text: s, y, m: mo, d: null };
  }
  const EN_MONTH = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
  m = s.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s*(\d{4})?/i);
  if (m) {
    const mo = EN_MONTH[m[1].toLowerCase()];
    const y = m[2] ? Number(m[2]) : null;
    return { kind: y ? "month" : "partial", text: s, y, m: mo, d: null };
  }
  return { kind: "unknown", text: s };
}

export const RETENTION_STANDARD = [1, 3, 5, 10, 30];

/* 보존기간 — 영구·준영구·N년을 읽는다. */
export function parseRetention(raw) {
  const s = norm(raw);
  if (!s || NONE.test(low(s))) return { kind: "none", text: "" };
  if (/준영구|semi[\s-]*permanent/i.test(s)) return { kind: "semi", text: s, years: null };
  if (/영구|permanent/i.test(s)) return { kind: "permanent", text: s, years: null };
  const m = s.match(/(\d+)\s*(년|year)/i);
  if (m) {
    const y = Number(m[1]);
    return { kind: "years", text: s, years: y, standard: RETENTION_STANDARD.includes(y) };
  }
  return { kind: "unknown", text: s };
}

export const DISPOSALS = ["이관", "폐기", "존안"];

export function parseDisposal(raw) {
  const s = norm(raw);
  if (!s || NONE.test(low(s))) return { kind: "none", text: "" };
  const transfer = /이관|transfer|archive/i.test(s);
  const destroy = /폐기|destroy|destruction|dispose/i.test(s);
  const keep = /존안|보존|retain/i.test(s);
  if (transfer && destroy) return { kind: "both", text: s };
  if (transfer) return { kind: "transfer", text: s };
  if (destroy) return { kind: "destroy", text: s };
  if (keep) return { kind: "keep", text: s };
  return { kind: "unknown", text: s };
}

export function hasText(raw) {
  const s = norm(raw);
  return !!s && !NONE.test(low(s));
}

const RICH_META = /(명칭|설명|정의|생산기관|관리기관|갱신|주기|항목|필드|컬럼|이용|조건|품질|보존|보안|등급|연계|표준|메타데이터|name|description|owner|update|field|quality|retention|security|link|standard)/i;
const BARE_CHECK = /^(o|y|yes|ok|유|있음|등록|완료|예|checked|done|registered|✓|√)$/i;

/* 메타데이터 칸 — 비었는가, 체크 표시뿐인가, 항목이 적혔는가. */
export function metaState(raw) {
  const s = norm(raw);
  if (!s || NONE.test(low(s))) return "none";
  if (BARE_CHECK.test(s) || CHECK_ONLY.test(s)) return "thin";
  if (s.length >= 12 && RICH_META.test(s)) return "rich";
  if (s.length >= 6) return "partial";
  return "thin";
}

/* 개인정보·보안 등급 — 포함 여부와 등급이 함께 적혔는가. */
export function privacyState(raw) {
  const s = norm(raw);
  if (!s) return "none";
  if (/없음|무|비해당|미해당|non[\s-]*personal|no personal/i.test(s)) return "absent";
  if (NONE.test(low(s))) return "none";
  const grade = /(1|2|3|1등급|2등급|3등급|민감|비공개|공개|일반|대외비|기밀|confidential|restricted|public|internal|general|personal|sensitive|grade|class)/i;
  if (grade.test(s)) return "graded";
  return "bare";
}

export function linkState(raw) {
  const s = norm(raw);
  if (!s) return { state: "none", tokens: [] };
  if (NONE.test(low(s)) || /단독|연계\s*없|독립|standalone|none|no link/i.test(s)) return { state: "orphan", tokens: [] };
  const tokens = (s.match(/[A-Z]{1,4}-\d{1,3}/g) || []).map((t) => t.toUpperCase());
  return { state: "linked", tokens };
}

/* ── 행의 성격 ───────────────────────────────────────── */
export function classifyRow(row, ledger = null) {
  const cycle = parseCycle(row.cycleRaw);
  const last = parseLast(row.lastRaw);
  const retention = parseRetention(row.retentionRaw);
  const disposal = parseDisposal(row.disposalRaw);
  const meta = metaState(row.metaRaw);
  const privacy = privacyState(row.privacyRaw);
  const link = linkState(row.linkRaw);
  const fields = parseNumber(row.fieldsRaw);
  const ids = ledger || new Set();
  const dangling = link.state === "linked" ? link.tokens.filter((t) => !ids.has(t)) : [];
  const stale = isStale(last);
  const future = isFuture(last);
  const consistency = disposalConsistency(retention, disposal);
  return {
    cycle, last, retention, disposal, meta, privacy, link, fields, dangling, stale, future, consistency,
    hasId: hasText(row.id),
    hasName: hasText(row.nameRaw),
    hasDept: hasText(row.deptRaw),
    hasSystem: hasText(row.systemRaw),
    hasBasis: hasText(row.basisRaw),
    hasOwner: hasText(row.ownerRaw),
    hasKey: hasText(row.keyRaw),
    hasFields: fields !== null && fields > 0,
    hasQuality: hasText(row.qualityRaw),
    qualityThin: hasText(row.qualityRaw) && BARE_CHECK.test(norm(row.qualityRaw)),
  };
}

const RULE_Y = 2026;
const RULE_M = 12;
export function monthsBefore(last) {
  if (!last || !last.y || !last.m) return null;
  return (RULE_Y - last.y) * 12 + (RULE_M - last.m);
}

export function isStale(last) {
  const gap = monthsBefore(last);
  return gap !== null && gap > 18;
}

export function isFuture(last) {
  const gap = monthsBefore(last);
  return gap !== null && gap < 0;
}

/* 처분이 보존기간과 어긋나는가 — 영구·준영구는 이관, 기간 보존은 폐기나 이관. */
export function disposalConsistency(retention, disposal) {
  if (retention.kind === "none" || disposal.kind === "none") return "unknown";
  if (retention.kind === "permanent" || retention.kind === "semi") {
    if (disposal.kind === "transfer" || disposal.kind === "both" || disposal.kind === "keep") return "ok";
    if (disposal.kind === "destroy") return "mismatch";
  }
  if (retention.kind === "years") {
    if (disposal.kind === "destroy" || disposal.kind === "transfer" || disposal.kind === "both") return "ok";
  }
  return "ok";
}

/* ── 점수 ─────────────────────────────────────────────── */
const round1 = (v) => Math.round(v * 10) / 10;

export function gradeOf(score) {
  if (score >= 95) return "A+";
  if (score >= 85) return "A";
  if (score >= 75) return "B";
  if (score >= 60) return "C";
  return "D";
}

export function bandOf(score) {
  if (score >= 90) return "ready";
  if (score >= 70) return "partial";
  return "poor";
}

export function analyze(text) {
  const table = parseTable(text);
  if (!table.ok) return { ok: false, error: table.error };
  const rows = table.rows;
  const idSet = new Set(rows.map((r) => norm(r.id).toUpperCase()).filter(Boolean));
  const findings = [];
  const add = (code, severity, row, data = {}) => {
    let f = findings.find((x) => x.code === code);
    if (!f) {
      f = { code, severity, rows: [], data: {} };
      findings.push(f);
    }
    if (row != null && !f.rows.includes(row)) f.rows.push(row);
    for (const [k, v] of Object.entries(data)) {
      if (Array.isArray(v)) f.data[k] = [...new Set([...(f.data[k] || []), ...v])];
      else if (typeof v === "number") f.data[k] = Math.max(v, f.data[k] || 0);
      else if (f.data[k] === undefined) f.data[k] = v;
    }
    const rank = { high: 3, med: 2, low: 1 };
    if (rank[severity] > rank[f.severity]) f.severity = severity;
  };

  const flags = Object.fromEntries(AXES.map((a) => [a.key, new Set()]));
  const flag = (axis, row) => flags[axis].add(row);

  /* 대장 수준 — 같은 ID·같은 이름이 두 번 */
  const idCount = new Map();
  const nameCount = new Map();
  for (const r of rows) {
    const id = norm(r.id).toUpperCase();
    if (id) idCount.set(id, (idCount.get(id) || 0) + 1);
    const name = low(r.nameRaw);
    if (name) nameCount.set(name, (nameCount.get(name) || 0) + 1);
  }

  for (const r of rows) {
    const c = classifyRow(r, idSet);

    /* 1 — 등록·식별 */
    if (!c.hasId) { flag("registration", r.i); add("id_missing", "high", r.i, { sample: r.nameRaw || `#${r.i}` }); }
    if (!c.hasName) { flag("registration", r.i); add("name_missing", "high", r.i, { sample: r.id || `#${r.i}` }); }
    if (!c.hasDept) { flag("registration", r.i); add("dept_missing", "med", r.i, { sample: r.nameRaw }); }
    if (!c.hasSystem) { flag("registration", r.i); add("system_missing", "med", r.i, { sample: r.nameRaw }); }
    if (!c.hasBasis) { flag("registration", r.i); add("basis_missing", "low", r.i, { sample: r.nameRaw }); }
    if (!c.hasOwner) { flag("registration", r.i); add("owner_missing", "med", r.i, { sample: r.nameRaw }); }
    if (c.hasId && idCount.get(norm(r.id).toUpperCase()) > 1) {
      flag("registration", r.i);
      add("dup_id", "high", r.i, { sample: r.id });
    }
    if (c.hasName && nameCount.get(low(r.nameRaw)) > 1) {
      flag("registration", r.i);
      add("dup_name", "med", r.i, { sample: r.nameRaw });
    }

    /* 2 — 메타데이터 */
    if (c.meta === "none") { flag("metadata", r.i); add("meta_missing", "med", r.i, { sample: r.nameRaw }); }
    else if (c.meta === "thin") { flag("metadata", r.i); add("meta_thin", "low", r.i, { sample: r.metaRaw }); }

    /* 3 — 정의·구조 */
    if (!c.hasFields) { flag("structure", r.i); add("fields_missing", "med", r.i, { sample: r.nameRaw }); }
    if (!c.hasKey) { flag("structure", r.i); add("key_missing", "med", r.i, { sample: r.nameRaw }); }

    /* 4 — 선별·보존 */
    if (c.retention.kind === "none") { flag("selection", r.i); add("retention_missing", "high", r.i, { sample: r.nameRaw }); }
    else if (c.retention.kind === "unknown") { flag("selection", r.i); add("retention_unknown", "med", r.i, { sample: r.retentionRaw }); }
    else if (c.retention.kind === "years" && c.retention.standard === false) { flag("selection", r.i); add("retention_odd", "low", r.i, { sample: r.retentionRaw }); }
    if (c.disposal.kind === "none") { flag("selection", r.i); add("disposal_missing", "med", r.i, { sample: r.nameRaw }); }
    else if (c.disposal.kind === "unknown") { flag("selection", r.i); add("disposal_unknown", "low", r.i, { sample: r.disposalRaw }); }
    if (c.consistency === "mismatch") { flag("selection", r.i); add("disposal_mismatch", "med", r.i, { sample: `${c.retention.text} / ${c.disposal.text}` }); }

    /* 5 — 갱신·이력 */
    if (c.cycle.kind === "none") { flag("freshness", r.i); add("cycle_missing", "med", r.i, { sample: r.nameRaw }); }
    else if (c.cycle.kind === "unknown") { flag("freshness", r.i); add("cycle_unknown", "low", r.i, { sample: r.cycleRaw }); }
    if (c.last.kind === "none") { flag("freshness", r.i); add("last_missing", "med", r.i, { sample: r.nameRaw }); }
    else if (c.last.kind === "unknown" || c.last.kind === "partial") { flag("freshness", r.i); add("last_unknown", "low", r.i, { sample: r.lastRaw }); }
    else if (c.future) { flag("freshness", r.i); add("last_future", "med", r.i, { sample: r.lastRaw }); }
    else if (c.stale && c.cycle.kind !== "ad_hoc") { flag("freshness", r.i); add("last_stale", "high", r.i, { sample: r.lastRaw, gap: monthsBefore(c.last) }); }

    /* 6 — 연계·의존 */
    if (c.link.state === "none") { flag("linkage", r.i); add("link_missing", "low", r.i, { sample: r.nameRaw }); }
    else if (c.link.state === "orphan") { flag("linkage", r.i); add("link_orphan", "low", r.i, { sample: r.linkRaw }); }
    else if (c.dangling.length) { flag("linkage", r.i); add("link_dangling", "med", r.i, { sample: c.dangling.join(", "), tokens: c.dangling }); }

    /* 7 — 보호·개인정보 */
    if (c.privacy === "none") { flag("privacy", r.i); add("privacy_missing", "high", r.i, { sample: r.nameRaw }); }
    else if (c.privacy === "bare") { flag("privacy", r.i); add("privacy_bare", "med", r.i, { sample: r.privacyRaw }); }

    /* 8 — 점검·품질 */
    if (!c.hasQuality) { flag("quality", r.i); add("quality_missing", "low", r.i, { sample: r.nameRaw }); }
    else if (c.qualityThin) { flag("quality", r.i); add("quality_thin", "low", r.i, { sample: r.qualityRaw }); }
  }

  /* 대장 수준 집계 — 담당 한 사람 몰림, 같은 원천시스템 몰림 */
  const owners = new Map();
  for (const r of rows) {
    if (!hasText(r.ownerRaw)) continue;
    const k = low(r.ownerRaw);
    owners.set(k, (owners.get(k) || 0) + 1);
  }
  const ownerMax = Math.max(0, ...[...owners.values()]);
  if (rows.length >= 8 && owners.size && ownerMax / rows.length >= 0.85) {
    for (const r of rows) if (hasText(r.ownerRaw) && low(r.ownerRaw) === [...owners.entries()].sort((a, b) => b[1] - a[1])[0][0]) flag("registration", r.i);
    add("owner_all_one", "med", null, { sample: [...owners.entries()].sort((a, b) => b[1] - a[1])[0][0], n: ownerMax });
  }

  const noPrivacy = rows.filter((r) => classifyRow(r, idSet).privacy === "none").length;

  /* 축 점수 — 그 신호에 걸린 행의 비율만큼 잃는다. */
  const axes = {};
  for (const a of AXES) {
    const den = rows.length;
    const ratio = den > 0 ? Math.min(1, flags[a.key].size / den) : 0;
    axes[a.key] = round1(a.max * (1 - ratio));
  }
  const score = round1(AXES.reduce((s, a) => s + axes[a.key], 0));

  /* 행별 점수 — 그 행이 잃은 자리 */
  const rowScore = [];
  for (const r of rows) {
    const c = classifyRow(r, idSet);
    let lost = 0;
    if (!c.hasId) lost += 8;
    if (!c.hasName) lost += 8;
    if (!c.hasDept) lost += 4;
    if (!c.hasSystem) lost += 4;
    if (!c.hasBasis) lost += 3;
    if (!c.hasOwner) lost += 5;
    if (c.hasId && idCount.get(norm(r.id).toUpperCase()) > 1) lost += 8;
    if (c.hasName && nameCount.get(low(r.nameRaw)) > 1) lost += 4;
    if (c.meta === "none") lost += 7;
    else if (c.meta === "thin") lost += 3;
    if (!c.hasFields) lost += 6;
    if (!c.hasKey) lost += 5;
    if (c.retention.kind === "none" || c.retention.kind === "unknown") lost += 8;
    else if (c.retention.kind === "years" && !c.retention.standard) lost += 3;
    if (c.disposal.kind === "none" || c.disposal.kind === "unknown") lost += 6;
    if (c.consistency === "mismatch") lost += 4;
    if (c.cycle.kind === "none" || c.cycle.kind === "unknown") lost += 4;
    if (c.last.kind === "none" || c.last.kind === "unknown" || c.last.kind === "partial") lost += 4;
    if (c.stale && c.cycle.kind !== "ad_hoc") lost += 6;
    if (c.link.state === "none" || c.link.state === "orphan") lost += 3;
    if (c.dangling.length) lost += 4;
    if (c.privacy === "none") lost += 5;
    else if (c.privacy === "bare") lost += 3;
    if (!c.hasQuality || c.qualityThin) lost += 4;
    if (flags.registration.has(r.i) && c.hasId && c.hasName && c.hasDept && c.hasSystem && c.hasBasis && c.hasOwner) lost += 2;
    rowScore.push({
      i: r.i,
      title: r.nameRaw || r.id || `#${r.i}`,
      score: Math.max(0, round1(100 - lost)),
      lost: round1(lost),
      retention: c.retention.kind,
      stale: c.stale,
      privacy: c.privacy,
    });
  }

  const counts = { high: 0, med: 0, low: 0 };
  for (const f of findings) counts[f.severity]++;

  const stats = {
    rows: rows.length,
    withId: rows.filter((r) => hasText(r.id)).length,
    withRetention: rows.filter((r) => classifyRow(r, idSet).retention.kind !== "none").length,
    permanent: rows.filter((r) => ["permanent", "semi"].includes(classifyRow(r, idSet).retention.kind)).length,
    stale: rows.filter((r) => classifyRow(r, idSet).stale).length,
    noPrivacy: noPrivacy,
    graded: rows.filter((r) => classifyRow(r, idSet).privacy === "graded").length,
    dangling: rows.reduce((s, r) => s + classifyRow(r, idSet).dangling.length, 0),
    findings: findings.length,
    highCount: counts.high,
    medCount: counts.med,
    lowCount: counts.low,
    worst: rowScore.slice().sort((x, y) => x.score - y.score)[0] || null,
    avgRow: round1(rowScore.reduce((s, x) => s + x.score, 0) / Math.max(1, rowScore.length)),
    owners: owners.size,
  };

  const order = { high: 0, med: 1, low: 2 };
  findings.sort((a, b) => order[a.severity] - order[b.severity]);

  return {
    ok: true, score, grade: gradeOf(score), band: bandOf(score), axes, findings,
    rows, rowScore, stats, ruleDate: RULE_DATE, version: VERSION,
  };
}

export function rowVerdict(row, ledger = null) {
  const c = classifyRow(row, ledger);
  if (!c.hasId || !c.hasName) return "identity";
  if (c.retention.kind === "none" || c.retention.kind === "unknown") return "retention";
  if (c.consistency === "mismatch") return "disposal";
  if (c.last.kind === "none" || c.last.kind === "unknown" || c.last.kind === "partial") return "cycle";
  if (c.stale) return "stale";
  if (c.privacy === "none") return "privacy";
  if (c.meta === "none" || c.meta === "thin") return "metadata";
  if (c.dangling.length) return "link";
  if (!c.hasQuality) return "quality";
  return "clear";
}

export function toCsv(r, lang = "ko") {
  const en = lang === "en";
  const head = en
    ? ["Row", "Dataset ID", "Dataset", "Unit", "Source system", "Basis", "Cycle", "Last update", "Fields", "Key", "Metadata", "Retention", "Disposition", "Link", "Privacy", "Owner", "Quality", "Note", "Verdict", "Row score"]
    : ["행", "데이터세트ID", "데이터세트", "관리부서", "원천시스템", "근거", "갱신주기", "최종갱신", "항목수", "키", "메타데이터", "보존기간", "처분", "연계", "개인정보", "담당", "품질점검", "비고", "판정", "행 점수"];
  const vmap = en
    ? { identity: "no identity", retention: "no retention", disposal: "disposition conflict", cycle: "no currency", stale: "stale", privacy: "no privacy grade", metadata: "metadata thin", link: "broken link", quality: "no quality check", clear: "clear" }
    : { identity: "식별 없음", retention: "보존기간 없음", disposal: "처분 어긋남", cycle: "갱신 없음", stale: "갱신 멈춤", privacy: "등급 없음", metadata: "메타데이터 부실", link: "연계 끊김", quality: "점검 없음", clear: "정상" };
  const ids = new Set(r.rows.map((x) => norm(x.id).toUpperCase()).filter(Boolean));
  const lines = [head.join(",")];
  for (const row of r.rows) {
    const rs = r.rowScore.find((x) => x.i === row.i) || { score: 0 };
    const cells = [
      String(row.i), row.id, row.nameRaw, row.deptRaw, row.systemRaw, row.basisRaw, row.cycleRaw, row.lastRaw,
      row.fieldsRaw, row.keyRaw, row.metaRaw, row.retentionRaw, row.disposalRaw, row.linkRaw, row.privacyRaw,
      row.ownerRaw, row.qualityRaw, row.noteRaw, vmap[rowVerdict(row, ids)] || "", rs.score.toFixed(1),
    ];
    lines.push(cells.map((c) => (/[",\n]/.test(String(c)) ? `"${String(c).replace(/"/g, '""')}"` : String(c))).join(","));
  }
  return lines.join("\n") + "\n";
}
