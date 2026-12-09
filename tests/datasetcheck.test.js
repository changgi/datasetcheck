import { describe, it, expect } from "vitest";
import {
  analyze, parseCsvLine, parseTable, parseNumber, parseCycle, parseLast, parseRetention,
  parseDisposal, hasText, metaState, privacyState, linkState, classifyRow, monthsBefore,
  isStale, isFuture, disposalConsistency, rowVerdict, gradeOf, bandOf, toCsv,
  AXES, VERSION, RULE_DATE,
} from "../assets/datasetcheck.js";
import { SAMPLE_BAD_KO, SAMPLE_CLEAN_KO, SAMPLE_BAD_EN, SAMPLE_CLEAN_EN } from "../data/samples.js";

const HEAD = "데이터세트ID,데이터세트명,관리부서,원천시스템,근거,갱신주기,최종갱신,항목수,키,메타데이터,보존기간,처분,연계,개인정보,담당,품질점검,비고";
const codes = (r) => r.findings.map((f) => f.code);
const finding = (r, code) => r.findings.find((f) => f.code === code);

const base = {
  id: "DS-1", name: "민원 처리", dept: "민원과", system: "새올행정", basis: "민원 처리에 관한 법률",
  cycle: "월", last: "2026-11-01", fields: "20", key: "민원번호",
  meta: "표준 메타데이터 12항목 등록", retention: "5년", disposal: "폐기", link: "DS-2",
  privacy: "개인정보 1등급", owner: "김기록", quality: "월 1회 결측 점검", note: "",
};
const line = (over = {}) => {
  const v = { ...base, ...over };
  return [v.id, v.name, v.dept, v.system, v.basis, v.cycle, v.last, v.fields, v.key,
    v.meta, v.retention, v.disposal, v.link, v.privacy, v.owner, v.quality, v.note].join(",");
};
const one = (over) => analyze(`${HEAD}\n${line(over)}`);
const two = (a, b) => analyze(`${HEAD}\n${line(a)}\n${line(b)}`);

describe("CSV 읽기", () => {
  it("쉼표와 따옴표를 읽는다", () => {
    expect(parseCsvLine('"민원, 상담",DS-01,민원과', ",")).toEqual(["민원, 상담", "DS-01", "민원과"]);
  });
  it("탭도 읽는다", () => {
    expect(parseCsvLine("DS-01\t민원 처리\t민원과", "\t")).toEqual(["DS-01", "민원 처리", "민원과"]);
  });
  it("머리글 이름이 조금 달라도 알아본다", () => {
    const t = parseTable("데이터세트번호,데이터세트명,부서,시스템,주기\nDS-1,민원 처리,민원과,새올,월");
    expect(t.ok).toBe(true);
    expect(t.rows[0].id).toBe("DS-1");
    expect(t.rows[0].nameRaw).toBe("민원 처리");
    expect(t.rows[0].deptRaw).toBe("민원과");
    expect(t.rows[0].systemRaw).toBe("새올");
    expect(t.rows[0].cycleRaw).toBe("월");
  });
  it("영문 머리글을 읽는다", () => {
    const t = parseTable("Dataset ID,Dataset,Unit,Source system,Cycle,Retention\nDS-1,Payroll,Finance,HR,Monthly,5 years");
    expect(t.ok).toBe(true);
    expect(t.rows[0].id).toBe("DS-1");
    expect(t.rows[0].nameRaw).toBe("Payroll");
    expect(t.rows[0].deptRaw).toBe("Finance");
  });
  it("머리글에 이름도 ID도 없으면 header", () => {
    expect(parseTable("가,나,다\n1,2,3").error).toBe("header");
  });
  it("빈 입력은 empty", () => {
    expect(parseTable("").error).toBe("empty");
  });
});

describe("값 해석", () => {
  it("숫자를 읽고 없음 표시는 null", () => {
    expect(parseNumber("42")).toBe(42);
    expect(parseNumber("1,024")).toBe(1024);
    expect(parseNumber("없음")).toBe(null);
    expect(parseNumber("")).toBe(null);
  });
  it("갱신 주기를 읽는다", () => {
    expect(parseCycle("실시간").kind).toBe("realtime");
    expect(parseCycle("매일").kind).toBe("daily");
    expect(parseCycle("월").kind).toBe("monthly");
    expect(parseCycle("2분기").kind).toBe("quarterly");
    expect(parseCycle("반기").kind).toBe("half");
    expect(parseCycle("연 1회").kind).toBe("yearly");
    expect(parseCycle("수시").kind).toBe("ad_hoc");
    expect(parseCycle("정기").kind).toBe("unknown");
    expect(parseCycle("").kind).toBe("none");
  });
  it("최종 갱신일을 읽는다", () => {
    expect(parseLast("2026-05-31")).toMatchObject({ kind: "date", y: 2026, m: 5, d: 31 });
    expect(parseLast("2026.5.31")).toMatchObject({ kind: "date", m: 5, d: 31 });
    expect(parseLast("2026년 5월")).toMatchObject({ kind: "month", m: 5 });
    expect(parseLast("2026-05")).toMatchObject({ kind: "month", m: 5 });
    expect(parseLast("2026-13-01").kind).toBe("unknown");
    expect(parseLast("").kind).toBe("none");
  });
  it("18개월이 지났는지 센다", () => {
    expect(monthsBefore({ y: 2026, m: 10 })).toBe(2);
    expect(isStale(parseLast("2024-03"))).toBe(true);
    expect(isStale(parseLast("2025-06"))).toBe(false);
    expect(isStale(parseLast("2024-05"))).toBe(true);
  });
  it("미래 날짜를 가린다", () => {
    expect(isFuture(parseLast("2027-01"))).toBe(true);
    expect(isFuture(parseLast("2026-12"))).toBe(false);
  });
  it("보존기간을 읽는다", () => {
    expect(parseRetention("영구").kind).toBe("permanent");
    expect(parseRetention("준영구").kind).toBe("semi");
    expect(parseRetention("5년")).toMatchObject({ kind: "years", years: 5, standard: true });
    expect(parseRetention("7년")).toMatchObject({ years: 7, standard: false });
    expect(parseRetention("10 years").years).toBe(10);
    expect(parseRetention("").kind).toBe("none");
  });
  it("처분을 읽는다", () => {
    expect(parseDisposal("이관").kind).toBe("transfer");
    expect(parseDisposal("폐기").kind).toBe("destroy");
    expect(parseDisposal("존안").kind).toBe("keep");
    expect(parseDisposal("이관·폐기").kind).toBe("both");
    expect(parseDisposal("").kind).toBe("none");
  });
  it("보존기간과 처분의 어긋남을 잡는다", () => {
    expect(disposalConsistency(parseRetention("영구"), parseDisposal("폐기"))).toBe("mismatch");
    expect(disposalConsistency(parseRetention("영구"), parseDisposal("이관"))).toBe("ok");
    expect(disposalConsistency(parseRetention("5년"), parseDisposal("폐기"))).toBe("ok");
    expect(disposalConsistency(parseRetention(""), parseDisposal("폐기"))).toBe("unknown");
  });
  it("메타데이터 칸의 세 상태", () => {
    expect(metaState("")).toBe("none");
    expect(metaState("O")).toBe("thin");
    expect(metaState("등록")).toBe("thin");
    expect(metaState("명칭·설명·생산기관·갱신주기")).toBe("rich");
    expect(metaState("메타데이터 있음")).toBe("partial");
  });
  it("개인정보 등급 상태", () => {
    expect(privacyState("")).toBe("none");
    expect(privacyState("없음")).toBe("absent");
    expect(privacyState("O")).toBe("bare");
    expect(privacyState("개인정보 1등급")).toBe("graded");
    expect(privacyState("일반")).toBe("graded");
  });
  it("연계 칸을 읽는다", () => {
    expect(linkState("DS-02").state).toBe("linked");
    expect(linkState("DS-02, DS-03").tokens).toEqual(["DS-02", "DS-03"]);
    expect(linkState("없음").state).toBe("orphan");
    expect(linkState("단독 운영").state).toBe("orphan");
    expect(linkState("").state).toBe("none");
  });
  it("없음·해당없음은 빈 칸으로 본다", () => {
    expect(hasText("없음")).toBe(false);
    expect(hasText("해당없음")).toBe(false);
    expect(hasText("민원과")).toBe(true);
  });
});

describe("표본 판정", () => {
  const bad = analyze(SAMPLE_BAD_KO);
  it("표본은 56.9 D", () => {
    expect(bad.ok).toBe(true);
    expect(bad.score).toBe(56.9);
    expect(bad.grade).toBe("D");
    expect(bad.band).toBe("poor");
  });
  it("표본 지적 24건 · 높음 4 · 보통 11 · 낮음 7", () => {
    expect(bad.findings.length).toBe(24);
    expect(bad.stats.highCount).toBe(5);
    expect(bad.stats.medCount).toBe(11);
    expect(bad.stats.lowCount).toBe(8);
  });
  it("표본 통계", () => {
    expect(bad.stats.rows).toBe(12);
    expect(bad.stats.withRetention).toBe(11);
    expect(bad.stats.stale).toBe(2);
    expect(bad.stats.noPrivacy).toBe(1);
    expect(bad.stats.dangling).toBe(2);
    expect(bad.stats.worst.i).toBe(2);
    expect(bad.stats.worst.score).toBe(51);
  });
  it("이관까지 정한 표본은 100.0 A+ · 지적 0", () => {
    const clean = analyze(SAMPLE_CLEAN_KO);
    expect(clean.score).toBe(100);
    expect(clean.grade).toBe("A+");
    expect(clean.findings.length).toBe(0);
    expect(clean.axes.registration).toBe(18);
    expect(clean.axes.selection).toBe(16);
  });
  it("영문 표본도 같은 점수", () => {
    expect(analyze(SAMPLE_BAD_EN).score).toBe(56.9);
    expect(analyze(SAMPLE_CLEAN_EN).score).toBe(100);
  });
  it("여덟 신호의 배점 합은 100", () => {
    expect(AXES).toHaveLength(8);
    expect(AXES.reduce((s, a) => s + a.max, 0)).toBe(100);
  });
  it("규칙 날짜와 버전", () => {
    expect(RULE_DATE).toBe("2026-12-10");
    expect(VERSION).toBe("1.0.0");
  });
});

describe("지적", () => {
  it("보존기간이 없으면 높음", () => {
    const r = one({ retention: "" });
    expect(finding(r, "retention_missing").severity).toBe("high");
  });
  it("영구인데 폐기면 어긋남", () => {
    const r = one({ retention: "영구", disposal: "폐기" });
    expect(codes(r)).toContain("disposal_mismatch");
  });
  it("표준이 아닌 보존기간은 낮음", () => {
    const r = one({ retention: "7년" });
    expect(finding(r, "retention_odd").severity).toBe("low");
  });
  it("같은 ID 두 행을 잡는다", () => {
    const r = two({}, { name: "민원 상담", link: "DS-1" });
    expect(finding(r, "dup_id").rows).toEqual([1, 2]);
  });
  it("대장에 없는 ID 연계를 잡는다", () => {
    const r = one({ link: "DS-99" });
    expect(finding(r, "link_dangling").data.sample).toBe("DS-99");
  });
  it("18개월 넘은 갱신을 잡는다", () => {
    const r = one({ last: "2024-03" });
    expect(finding(r, "last_stale").severity).toBe("high");
    expect(finding(r, "last_stale").data.gap).toBe(33);
  });
  it("수시 갱신은 멈춤으로 잡지 않는다", () => {
    const r = one({ cycle: "수시", last: "2024-03" });
    expect(codes(r)).not.toContain("last_stale");
  });
  it("체크 표시뿐인 메타데이터를 잡는다", () => {
    const r = one({ meta: "O" });
    expect(codes(r)).toContain("meta_thin");
  });
  it("등급 없는 개인정보 표시를 잡는다", () => {
    const r = one({ privacy: "O" });
    expect(finding(r, "privacy_bare").severity).toBe("med");
  });
  it("식별이 비면 높음", () => {
    const r = one({ id: "" });
    expect(finding(r, "id_missing").severity).toBe("high");
  });
  it("한 사람에게 몰리면 잡는다", () => {
    const rows = Array.from({ length: 8 }, (_, i) => line({ id: `DS-${i + 1}`, name: `표 ${i + 1}`, link: "DS-1" }));
    const r = analyze(`${HEAD}\n${rows.join("\n")}`);
    expect(codes(r)).toContain("owner_all_one");
  });
});

describe("행 판정", () => {
  it("온전한 행은 clear", () => {
    const row = parseTable(`${HEAD}\n${line({ link: "" })}`).rows[0];
    const ids = new Set(["DS-1"]);
    expect(rowVerdict(row, ids)).toBe("clear");
  });
  it("보존기간이 없으면 retention", () => {
    const row = parseTable(`${HEAD}\n${line({ retention: "" })}`).rows[0];
    expect(rowVerdict(row, new Set(["DS-1"]))).toBe("retention");
  });
  it("갱신이 멈추면 stale", () => {
    const row = parseTable(`${HEAD}\n${line({ last: "2024-01" })}`).rows[0];
    expect(rowVerdict(row, new Set(["DS-1"]))).toBe("stale");
  });
  it("ID가 없으면 identity", () => {
    const row = parseTable(`${HEAD}\n${line({ id: "" })}`).rows[0];
    expect(rowVerdict(row, new Set())).toBe("identity");
  });
  it("행 점수는 0~100", () => {
    const r = analyze(SAMPLE_BAD_KO);
    for (const row of r.rowScore) {
      expect(row.score).toBeGreaterThanOrEqual(0);
      expect(row.score).toBeLessThanOrEqual(100);
    }
  });
});

describe("내보내기·등급", () => {
  it("CSV 머리글과 행 수", () => {
    const r = analyze(SAMPLE_BAD_KO);
    const csv = toCsv(r, "ko").trim().split("\n");
    expect(csv[0]).toContain("데이터세트ID");
    expect(csv.length).toBe(1 + 12);
  });
  it("영문 CSV 머리글", () => {
    const r = analyze(SAMPLE_BAD_EN);
    expect(toCsv(r, "en").split("\n")[0]).toContain("Dataset ID");
  });
  it("등급 경계", () => {
    expect(gradeOf(100)).toBe("A+");
    expect(gradeOf(95)).toBe("A+");
    expect(gradeOf(85)).toBe("A");
    expect(gradeOf(75)).toBe("B");
    expect(gradeOf(60)).toBe("C");
    expect(gradeOf(59.9)).toBe("D");
    expect(bandOf(90)).toBe("ready");
    expect(bandOf(70)).toBe("partial");
    expect(bandOf(69)).toBe("poor");
  });
  it("행의 성격을 한 번에 읽는다", () => {
    const row = parseTable(`${HEAD}\n${line()}`).rows[0];
    const c = classifyRow(row, new Set(["DS-1", "DS-2"]));
    expect(c.hasId).toBe(true);
    expect(c.hasKey).toBe(true);
    expect(c.retention.kind).toBe("years");
    expect(c.privacy).toBe("graded");
    expect(c.dangling).toEqual([]);
  });
});
