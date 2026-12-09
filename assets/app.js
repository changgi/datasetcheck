/*!
 * app.js — Datasetcheck 화면. 셈은 datasetcheck.js, 이 파일은 입력·그리기·내보내기만 한다.
 */
import { analyze, toCsv, AXES, classifyRow, rowVerdict } from "./datasetcheck.js";
import { sample } from "../data/samples.js";

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const EN = document.documentElement.lang === "en";
const NF = new Intl.NumberFormat(EN ? "en-US" : "ko-KR");

let state = null;
let filter = "all";
let codeFilter = "all";

const d1 = (v) => Number(v).toFixed(1);
const clip = (s, n) => {
  const t = String(s || "");
  return t.length > n ? t.slice(0, n) + "…" : t;
};

const T = {
  ko: {
    ready: (s) => `데이터세트 ${NF.format(s.stats.rows)}건 · 보존기간 ${NF.format(s.stats.withRetention)} · 갱신 멈춤 ${NF.format(s.stats.stale)} · 연계 끊김 ${NF.format(s.stats.dangling)} · 기준 ${s.ruleDate}`,
    empty: "행정정보 데이터세트 대장을 기다리는 중입니다.",
    noDoc: "판정할 대장이 없습니다.",
    badHeader: "머리글에서 데이터세트명(또는 데이터세트ID) 열을 찾지 못했습니다. 첫 줄에 열 이름을 적어 주세요.",
    emptyTable: "대장에 읽을 행이 없습니다.",
    scoreNote: (v) => `규칙 ${v} · 신호 8`,
    axesNote: (p) => `${p} / 8 신호`,
    sev: { high: "높음", med: "보통", low: "낮음" },
    noFindings: "지적한 자리가 없습니다. 남은 것은 이 대장으로 처분을 결정하고, 다음 분기에 같은 표로 다시 확인하는 몫입니다.",
    axes: AXES.reduce((o, s) => ({ ...o, [s.key]: s.ko }), {}),
    code: {
      id_missing: { title: (d) => `식별번호가 없는 데이터세트 ${NF.format(d.n)}건`, text: () => `식별번호가 없으면 같은 표를 두 번 세거나, 처분 뒤에 어느 표였는지 찾을 수 없습니다. 데이터세트ID를 붙이세요.` },
      name_missing: { title: (d) => `이름이 없는 행 ${NF.format(d.n)}건`, text: () => `이름 없이 ID만 있는 행은 나중에 무슨 표인지 알 수 없습니다. 업무에서 부르는 이름을 적으세요.` },
      dept_missing: { title: (d) => `관리부서가 없는 데이터세트 ${NF.format(d.n)}건`, text: (d) => `${d.sample ? `“${d.sample}” 등 ` : ""}관리부서가 비어 있습니다. 처분 심의 때 누구를 부를지 알 수 없습니다.` },
      system_missing: { title: (d) => `원천시스템이 없는 데이터세트 ${NF.format(d.n)}건`, text: () => `원천시스템이 없으면 그 표가 어디서 생산되는지, 폐기할 때 어느 시스템을 멈춰야 하는지 알 수 없습니다.` },
      basis_missing: { title: (d) => `운영 근거가 없는 데이터세트 ${NF.format(d.n)}건`, text: (d) => `${d.sample ? `“${d.sample}” 등 ` : ""}법령·지침 근거가 비어 있습니다. 근거 없이 모으는 표는 근거 없이 남습니다.` },
      owner_missing: { title: (d) => `담당이 없는 데이터세트 ${NF.format(d.n)}건`, text: () => `담당이 없으면 갱신도, 품질 점검도, 처분도 아무도 하지 않습니다.` },
      dup_id: { title: (d) => `같은 식별번호가 두 번 이상 ${NF.format(d.n)}행`, text: (d) => `“${d.sample || "—"}” ID가 여러 행에 있습니다. 같은 표를 나눠 적은 것인지, 다른 표에 같은 번호를 붙인 것인지 확인하세요.` },
      dup_name: { title: (d) => `같은 이름의 데이터세트 ${NF.format(d.n)}행`, text: (d) => `“${d.sample || "—"}” 이름이 여러 번 나옵니다. 연도별 판인지, 중복 등록인지 구분해야 합니다.` },
      meta_missing: { title: (d) => `메타데이터가 없는 데이터세트 ${NF.format(d.n)}건`, text: () => `메타데이터가 없으면 원천시스템이 바뀐 뒤에 이 표가 무엇이었는지 아무도 설명할 수 없습니다.` },
      meta_thin: { title: (d) => `메타데이터가 체크 표시뿐인 행 ${NF.format(d.n)}건`, text: (d) => `“${d.sample || "O"}”처럼 등록 여부만 적혀 있습니다. 명칭·설명·생산기관·갱신주기 가운데 무엇이 등록되었는지 항목으로 적으세요.` },
      fields_missing: { title: (d) => `항목 수가 없는 데이터세트 ${NF.format(d.n)}건`, text: () => `항목 수가 없으면 구조를 모르는 표입니다. 정의서와 대조해 필드 수를 적으세요.` },
      key_missing: { title: (d) => `키(식별자)가 없는 데이터세트 ${NF.format(d.n)}건`, text: () => `키가 없으면 한 건을 집어낼 수 없고, 중복과 누락을 확인할 수도 없습니다.` },
      retention_missing: { title: (d) => `보존기간이 없는 데이터세트 ${NF.format(d.n)}건`, text: (d) => `${d.sample ? `“${d.sample}” 등 ` : ""}보존기간이 비어 있습니다. 보존기간이 없으면 영원히 남기거나, 아무 때나 지우게 됩니다.` },
      retention_unknown: { title: (d) => `보존기간을 읽지 못했습니다`, text: (d) => `“${d.sample || "—"}” 같은 값을 알아보지 못했습니다. 1·3·5·10·30년, 영구, 준영구로 적어 주세요.` },
      retention_odd: { title: (d) => `표준에 없는 보존기간 ${NF.format(d.n)}건`, text: (d) => `“${d.sample || "—"}”은 표준 보존기간(1·3·5·10·30년, 영구, 준영구)이 아닙니다. 기관이 정한 값이라면 근거를 비고에 남기세요.` },
      disposal_missing: { title: (d) => `처분이 정해지지 않은 데이터세트 ${NF.format(d.n)}건`, text: () => `처분 칸이 비어 있습니다. 이관할지 폐기할지 정하지 않으면 선별을 하지 않은 것과 같습니다.` },
      disposal_unknown: { title: (d) => `처분을 읽지 못했습니다`, text: (d) => `“${d.sample || "—"}” 같은 값을 알아보지 못했습니다. 이관·폐기·존안으로 적어 주세요.` },
      disposal_mismatch: { title: (d) => `보존기간과 처분이 어긋난 데이터세트 ${NF.format(d.n)}건`, text: (d) => `“${d.sample || "—"}” — 영구·준영구 기록은 이관 대상입니다. 폐기로만 적혀 있으면 처분 심의 전에 바로잡아야 합니다.` },
      cycle_missing: { title: (d) => `갱신 주기가 없는 데이터세트 ${NF.format(d.n)}건`, text: () => `갱신 주기가 없으면 언제 기준으로 최신인지 판단할 수 없습니다.` },
      cycle_unknown: { title: (d) => `갱신 주기를 읽지 못했습니다`, text: (d) => `“${d.sample || "—"}” 같은 값을 알아보지 못했습니다. 실시간·일·주·월·분기·반기·연·수시로 적어 주세요.` },
      last_missing: { title: (d) => `최종 갱신일이 없는 데이터세트 ${NF.format(d.n)}건`, text: () => `최종 갱신일이 없으면 이 표가 살아 있는지 알 수 없습니다.` },
      last_unknown: { title: (d) => `최종 갱신일을 읽지 못했습니다`, text: (d) => `“${d.sample || "—"}” 같은 값을 알아보지 못했습니다. 2026-11-30, 2026-11처럼 적어 주세요.` },
      last_future: { title: (d) => `최종 갱신일이 미래인 데이터세트 ${NF.format(d.n)}건`, text: (d) => `“${d.sample || "—"}” — 기준일(2026-12-10)보다 뒤입니다. 오타이거나 예정일이 잘못 들어간 것입니다.` },
      last_stale: { title: (d) => `갱신이 멈춘 데이터세트 ${NF.format(d.n)}건`, text: (d) => `최종 갱신이 18개월을 넘었습니다(예: “${d.sample || "—"}”, ${NF.format(d.gap || 0)}개월 전). 살릴 표인지, 폐기할 표인지 정해야 합니다. 갱신이 멈춘 표는 기록이 아니라 잔여물입니다.` },
      link_missing: { title: (d) => `연계가 비어 있는 데이터세트 ${NF.format(d.n)}건`, text: () => `이 표를 쓰는 시스템이 적혀 있지 않습니다. 폐기할 때 무엇이 멈추는지 알 수 없습니다.` },
      link_orphan: { title: (d) => `다른 곳과 이어지지 않은 데이터세트 ${NF.format(d.n)}건`, text: () => `연계가 “없음·단독”으로 적혀 있습니다. 정말 홀로 쓰이는 표라면 그 사실을 비고에 남기세요.` },
      link_dangling: { title: (d) => `대장에 없는 ID를 가리키는 연계 ${NF.format(d.n)}건`, text: (d) => `“${d.sample || "—"}” — 연계 칸의 ID가 이 대장에 없습니다. 다른 대장의 표라면 함께 적고, 사라진 시스템이라면 연계를 지우세요.` },
      privacy_missing: { title: (d) => `개인정보 등급이 없는 데이터세트 ${NF.format(d.n)}건`, text: () => `개인정보 포함 여부와 등급이 비어 있습니다. 보호 조치도, 공개 판단도 할 수 없습니다.` },
      privacy_bare: { title: (d) => `등급 없이 체크만 된 데이터세트 ${NF.format(d.n)}건`, text: (d) => `“${d.sample || "—"}”처럼 포함 여부만 적혀 있습니다. 몇 등급인지, 공개인지 비공개인지 적으세요.` },
      quality_missing: { title: (d) => `품질 점검이 없는 데이터세트 ${NF.format(d.n)}건`, text: () => `품질 점검이 없으면 틀린 값이 그대로 이관되고, 이관 뒤에는 고칠 수 없습니다.` },
      quality_thin: { title: (d) => `품질 점검이 체크 표시뿐인 행 ${NF.format(d.n)}건`, text: (d) => `“${d.sample || "O"}”처럼 적혀 있습니다. 무엇을, 얼마나 자주 확인하는지 적으세요.` },
      owner_all_one: { title: () => "한 사람에게 모두 몰려 있습니다", text: (d) => `담당 “${d.sample || "—"}” 한 사람이 ${NF.format(d.n)}건을 맡았습니다. 한 사람이 쉬면 대장 전체의 갱신이 멈춥니다.` },
    },
    fixLost: (v) => `−${d1(v)}점`,
    fixEmpty: "잃은 점수가 없습니다. 남은 것은 이 대장으로 처분을 결정하고 다음 분기에 다시 확인하는 몫입니다.",
    fixNote: (n) => `${NF.format(n)}건 확인`,
    next: {
      registration: "식별번호·이름·관리부서·원천시스템·근거·담당을 행마다 채웁니다. 같은 ID와 같은 이름이 두 번 나오지 않는지 먼저 확인하세요.",
      metadata: "메타데이터 칸에 등록한 항목을 적습니다 — 명칭·설명·생산기관·갱신주기·이용조건·보존기간·보안등급. 체크 표시만으로는 나중에 아무것도 설명하지 못합니다.",
      structure: "정의서와 대조해 필드 수와 키를 적습니다. 키가 없으면 중복과 누락을 확인할 수 없습니다.",
      selection: "보존기간과 처분을 함께 정합니다. 영구·준영구는 이관, 기간 보존은 폐기나 이관입니다. 정하지 못한 표는 처분 심의에 올립니다.",
      freshness: "갱신 주기와 최종 갱신일을 적고, 18개월 넘게 갱신되지 않은 표는 살릴지 폐기할지 정합니다. 폐기한다면 원천시스템에서도 멈춥니다.",
      linkage: "이 표를 쓰는 시스템을 적고, 대장에 없는 ID를 가리키는 연계를 지웁니다. 사라진 시스템과 이어진 표는 폐기 후보입니다.",
      privacy: "개인정보 포함 여부와 등급을 적습니다. 등급이 없으면 접근 통제도 공개 판단도 할 수 없습니다.",
      quality: "무엇을 얼마나 자주 점검하는지 적습니다 — 결측·중복·표준코드·합계 대사. 이관 전에는 반드시 한 번 돌립니다.",
    },
    report: (r) => [
      `행정정보 데이터세트 ${NF.format(r.stats.rows)}건을 등록·식별, 메타데이터, 정의·구조, 선별·보존, 갱신·이력, 연계·의존, 보호·개인정보, 점검·품질의 여덟 신호에 견주었습니다(규칙 ${r.ruleDate}).`,
      `보존기간이 적힌 데이터세트는 ${NF.format(r.stats.withRetention)}건이고 그 가운데 영구·준영구는 ${NF.format(r.stats.permanent)}건입니다. 최종 갱신이 18개월을 넘은 데이터세트는 ${NF.format(r.stats.stale)}건, 개인정보 등급이 없는 데이터세트는 ${NF.format(r.stats.noPrivacy)}건, 대장에 없는 ID를 가리키는 연계는 ${NF.format(r.stats.dangling)}건입니다.`,
      `지적은 모두 ${NF.format(r.stats.findings)}가지(높음 ${NF.format(r.stats.highCount)}·보통 ${NF.format(r.stats.medCount)}·낮음 ${NF.format(r.stats.lowCount)})이며, 행 점수 평균은 ${d1(r.stats.avgRow)}점, 가장 낮은 행은 ${r.stats.worst ? `${r.stats.worst.i}번 “${r.stats.worst.title}” ${d1(r.stats.worst.score)}점` : "—"}입니다.`,
      `판정은 ${r.score.toFixed(1)} ${r.grade}입니다: ${AXES.map((s) => `${s.ko} ${d1(r.axes[s.key])}/${s.max}`).join(" · ")}.`,
      `이 도구는 대장에 적힌 글자만 셉니다. 데이터세트의 실제 내용·품질·개인정보 포함 여부를 읽지 않으며, 처분 결정을 대신하지 않습니다. 보존기간과 처분은 「공공기록물 관리에 관한 법률」과 국가기록원의 행정정보 데이터세트 기록관리 기준을 옮긴 것이고, 기관의 규정이 다른 값을 두면 그 값이 우선입니다. 이 페이지는 감사나 인사 평가가 아닙니다.`,
    ],
    copied: "복사했습니다.",
    copyFail: "복사하지 못했습니다. 문장을 골라 직접 복사해 주세요.",
    savedMd: "Markdown을 저장했습니다.",
    savedCsv: "CSV를 저장했습니다.",
    fileBig: "파일이 2MB를 넘습니다. 필요한 부분만 붙여넣어 주세요.",
    fileOk: (n) => `${NF.format(n)}행을 읽었습니다.`,
    fileError: "파일을 읽지 못했습니다.",
    mapNote: (a) => `${NF.format(a)}행`,
    identNote: (n) => `${NF.format(n)}행`,
    identEmpty: "조건에 맞는 행이 없습니다.",
    identHint: (n) => (n ? `${NF.format(n)}행을 보여 줍니다. “식별”은 ID·이름·부서·원천시스템·근거·담당이 빠진 행, “보존·처분”은 보존기간이나 처분이 없거나 어긋난 행, “갱신”은 갱신 주기·최종 갱신일이 없거나 멈춘 행, “연계·등급”은 연계가 끊겼거나 개인정보 등급이 없는 행입니다.` : "—"),
    band: {
      ready: "처분할 수 있는 대장 — 남은 것은 분기 점검",
      partial: "빈 자리가 있는 대장 — 보존기간과 처분부터",
      poor: "선별을 하지 못한 대장 — 처분 심의 전에 다시 짜야",
    },
    verdict: { identity: "식별 없음", retention: "보존기간 없음", disposal: "처분 어긋남", cycle: "갱신 없음", stale: "갱신 멈춤", privacy: "등급 없음", metadata: "메타데이터 부실", link: "연계 끊김", quality: "점검 없음", clear: "정상" },
    covCell: (a, b) => `${NF.format(b)} / ${NF.format(a)}`,
    countCell: (n) => (n ? `${NF.format(n)}건` : "0"),
    noDate: "—",
  },
  en: {
    ready: (s) => `${NF.format(s.stats.rows)} datasets · retention ${NF.format(s.stats.withRetention)} · stale ${NF.format(s.stats.stale)} · broken links ${NF.format(s.stats.dangling)} · rules ${s.ruleDate}`,
    empty: "Waiting for a dataset ledger.",
    noDoc: "No ledger to check.",
    badHeader: "No dataset name (or dataset ID) column was found in the header. Put the column names on the first line.",
    emptyTable: "The ledger has no readable row.",
    scoreNote: (v) => `rules ${v} · 8 signals`,
    axesNote: (p) => `${p} / 8 signals`,
    sev: { high: "High", med: "Medium", low: "Low" },
    noFindings: "Nothing was flagged. What remains is deciding disposition with this ledger and checking the same table again next quarter.",
    axes: AXES.reduce((o, s) => ({ ...o, [s.key]: s.en }), {}),
    code: {
      id_missing: { title: (d) => `${NF.format(d.n)} datasets have no identifier`, text: () => `Without an identifier, the same table is counted twice, and after disposition nobody can tell which table it was. Give each dataset an ID.` },
      name_missing: { title: (d) => `${NF.format(d.n)} rows have no name`, text: () => `A row with an ID and no name cannot be recognised later. Write the name the unit actually uses.` },
      dept_missing: { title: (d) => `${NF.format(d.n)} datasets name no unit`, text: (d) => `${d.sample ? `“${d.sample}” and others — ` : ""}no managing unit. At disposition review, nobody knows whom to call.` },
      system_missing: { title: (d) => `${NF.format(d.n)} datasets name no source system`, text: () => `Without the source system, nobody knows where the table is produced, or which system to stop at destruction.` },
      basis_missing: { title: (d) => `${NF.format(d.n)} datasets give no basis`, text: (d) => `${d.sample ? `“${d.sample}” and others — ` : ""}no law or guidance is named. A table collected without a basis is kept without one.` },
      owner_missing: { title: (d) => `${NF.format(d.n)} datasets name no owner`, text: () => `With no owner, nobody updates, checks quality or decides disposition.` },
      dup_id: { title: (d) => `The same identifier appears on ${NF.format(d.n)} rows`, text: (d) => `ID “${d.sample || "—"}” appears more than once. Check whether one table was split, or two tables were given the same number.` },
      dup_name: { title: (d) => `The same name appears on ${NF.format(d.n)} rows`, text: (d) => `“${d.sample || "—"}” appears more than once. Distinguish yearly versions from duplicate registration.` },
      meta_missing: { title: (d) => `${NF.format(d.n)} datasets have no metadata`, text: () => `Without metadata, once the source system changes nobody can explain what the table was.` },
      meta_thin: { title: (d) => `${NF.format(d.n)} rows record metadata as a check mark`, text: (d) => `“${d.sample || "O"}” — only registration is noted. List the items registered: name, description, producer, update cycle.` },
      fields_missing: { title: (d) => `${NF.format(d.n)} datasets give no field count`, text: () => `A table with no field count is a structure nobody knows. Compare with the definition and write the count.` },
      key_missing: { title: (d) => `${NF.format(d.n)} datasets give no key`, text: () => `Without a key, a single row cannot be pulled out, and duplicates and gaps cannot be checked.` },
      retention_missing: { title: (d) => `${NF.format(d.n)} datasets have no retention period`, text: (d) => `${d.sample ? `“${d.sample}” and others — ` : ""}retention is blank. With none, a table is kept forever or deleted at random.` },
      retention_unknown: { title: () => "Retention not understood", text: (d) => `“${d.sample || "—"}” could not be read. Write 1, 3, 5, 10, 30 years, permanent or semi-permanent.` },
      retention_odd: { title: (d) => `${NF.format(d.n)} datasets use a non-standard retention`, text: (d) => `“${d.sample || "—"}” is not one of the standard periods (1, 3, 5, 10, 30 years, permanent, semi-permanent). If the institution set it, record the reason in the note.` },
      disposal_missing: { title: (d) => `${NF.format(d.n)} datasets have no disposition`, text: () => `The disposition cell is blank. Without deciding transfer or destruction, selection has not been done.` },
      disposal_unknown: { title: () => "Disposition not understood", text: (d) => `“${d.sample || "—"}” could not be read. Write transfer, destroy or retain.` },
      disposal_mismatch: { title: (d) => `${NF.format(d.n)} datasets conflict between retention and disposition`, text: (d) => `“${d.sample || "—"}” — permanent and semi-permanent records are transferred. Marked as destruction only, it must be corrected before the disposition review.` },
      cycle_missing: { title: (d) => `${NF.format(d.n)} datasets give no update cycle`, text: () => `Without a cycle, nobody can tell how current the table is.` },
      cycle_unknown: { title: () => "Update cycle not understood", text: (d) => `“${d.sample || "—"}” could not be read. Write real time, daily, weekly, monthly, quarterly, half-year, yearly or as needed.` },
      last_missing: { title: (d) => `${NF.format(d.n)} datasets give no last update`, text: () => `Without a last update, nobody knows whether the table is alive.` },
      last_unknown: { title: () => "Last update not understood", text: (d) => `“${d.sample || "—"}” could not be read. Write 2026-11-30 or 2026-11.` },
      last_future: { title: (d) => `${NF.format(d.n)} datasets are dated in the future`, text: (d) => `“${d.sample || "—"}” is after the rule date (2026-12-10). It is a typo or a planned date entered in the wrong column.` },
      last_stale: { title: (d) => `${NF.format(d.n)} datasets have stopped updating`, text: (d) => `The last update is more than 18 months old (e.g. “${d.sample || "—"}”, ${NF.format(d.gap || 0)} months ago). Decide whether to revive or destroy it. A table that stopped updating is residue, not a record.` },
      link_missing: { title: (d) => `${NF.format(d.n)} datasets name no linked system`, text: () => `No consuming system is recorded, so nobody can tell what stops when the table is destroyed.` },
      link_orphan: { title: (d) => `${NF.format(d.n)} datasets are connected to nothing`, text: () => `The link reads “none” or “standalone”. If it truly runs alone, record that in the note.` },
      link_dangling: { title: (d) => `${NF.format(d.n)} links point outside the ledger`, text: (d) => `“${d.sample || "—"}” — the linked ID is not in this ledger. Add the other ledger's dataset, or remove the link to a system that no longer exists.` },
      privacy_missing: { title: (d) => `${NF.format(d.n)} datasets have no privacy grade`, text: () => `Whether personal data is included, and at what grade, is blank. Neither protection nor release can be judged.` },
      privacy_bare: { title: (d) => `${NF.format(d.n)} datasets are checked but not graded`, text: (d) => `“${d.sample || "—"}” records only whether data is included. Write the grade, and whether it is public or restricted.` },
      quality_missing: { title: (d) => `${NF.format(d.n)} datasets have no quality check`, text: () => `Without a quality check, wrong values are transferred as they are, and cannot be fixed afterwards.` },
      quality_thin: { title: (d) => `${NF.format(d.n)} rows record quality as a check mark`, text: (d) => `“${d.sample || "O"}” — write what is checked and how often.` },
      owner_all_one: { title: () => "Everything on one person", text: (d) => `“${d.sample || "—"}” holds ${NF.format(d.n)} datasets. If that one person is away, the whole ledger stops updating.` },
    },
    fixLost: (v) => `−${d1(v)} pts`,
    fixEmpty: "No points lost. What remains is deciding disposition with this ledger and checking again next quarter.",
    fixNote: (n) => `${NF.format(n)} to check`,
    next: {
      registration: "Fill identifier, name, unit, source system, basis and owner on every row. First check that no ID or name appears twice.",
      metadata: "Write the metadata items registered — name, description, producer, update cycle, access conditions, retention, security grade. A check mark explains nothing later.",
      structure: "Compare with the definition and write the field count and key. Without a key, duplicates and gaps cannot be checked.",
      selection: "Decide retention and disposition together. Permanent and semi-permanent records are transferred; fixed periods are destroyed or transferred. Datasets still undecided go to the disposition review.",
      freshness: "Write the update cycle and last update, and decide whether a table untouched for 18 months is revived or destroyed. If destroyed, stop it in the source system too.",
      linkage: "Record which systems consume the table and remove links to IDs that are not in the ledger. A table linked to a system that no longer exists is a destruction candidate.",
      privacy: "Write whether personal data is included and at what grade. Without a grade, neither access control nor release can be judged.",
      quality: "Write what is checked and how often — missing values, duplicates, standard codes, totals. Always run it once before transfer.",
    },
    report: (r) => [
      `${NF.format(r.stats.rows)} administrative datasets were judged on registration, metadata, definition, selection and retention, currency, linkage, protection and quality check (rules ${r.ruleDate}).`,
      `${NF.format(r.stats.withRetention)} datasets carry a retention period, ${NF.format(r.stats.permanent)} of them permanent or semi-permanent. ${NF.format(r.stats.stale)} datasets have not been updated for over 18 months, ${NF.format(r.stats.noPrivacy)} carry no privacy grade, and ${NF.format(r.stats.dangling)} links point to IDs outside the ledger.`,
      `${NF.format(r.stats.findings)} kinds of finding were raised (${NF.format(r.stats.highCount)} high, ${NF.format(r.stats.medCount)} medium, ${NF.format(r.stats.lowCount)} low); the average row scores ${d1(r.stats.avgRow)} and the weakest row is ${r.stats.worst ? `#${r.stats.worst.i} “${r.stats.worst.title}” at ${d1(r.stats.worst.score)}` : "—"}.`,
      `The verdict is ${r.score.toFixed(1)} ${r.grade}: ${AXES.map((s) => `${s.en} ${d1(r.axes[s.key])}/${s.max}`).join(" · ")}.`,
      `This tool counts what the ledger says. It does not read the datasets' contents, quality or personal data, and does not decide disposition. Retention and disposition follow the Public Records Management Act and the National Archives' dataset records guidance; where institutional rules set another value, that value prevails. This page is not an audit or a staff appraisal.`,
    ],
    copied: "Copied.",
    copyFail: "Could not copy. Select the text and copy it yourself.",
    savedMd: "Markdown saved.",
    savedCsv: "CSV saved.",
    fileBig: "The file is over 2 MB. Paste only the part you need.",
    fileOk: (n) => `Read ${NF.format(n)} rows.`,
    fileError: "Could not read the file.",
    mapNote: (a) => `${NF.format(a)} rows`,
    identNote: (n) => `${NF.format(n)} rows`,
    identEmpty: "No row matches the filter.",
    identHint: (n) => (n ? `${NF.format(n)} rows shown. “Identity” is a row missing ID, name, unit, source system, basis or owner; “Retention” a missing or conflicting retention or disposition; “Currency” a missing, stopped or unreadable update; “Link or grade” a broken link or missing privacy grade.` : "—"),
    band: {
      ready: "A ledger you can dispose from — what remains is the quarterly check",
      partial: "A ledger with blanks — start with retention and disposition",
      poor: "A ledger without selection — rebuild it before the disposition review",
    },
    verdict: { identity: "no identity", retention: "no retention", disposal: "disposition conflict", cycle: "no currency", stale: "stopped updating", privacy: "no privacy grade", metadata: "metadata thin", link: "broken link", quality: "no quality check", clear: "clear" },
    covCell: (a, b) => `${NF.format(b)} / ${NF.format(a)}`,
    countCell: (n) => (n ? `${NF.format(n)}` : "0"),
    noDate: "—",
  },
};

const t = T[EN ? "en" : "ko"];
const signalName = (key) => t.axes[key] || key;

function renderEmpty() {
  for (const id of ["#score", "#grade"]) $(id).textContent = "—";
  $("#gate").textContent = t.noDoc;
  $("#gate").dataset.pass = "0";
  for (const id of ["#c-high", "#c-med", "#c-low", "#k-rows", "#k-stale", "#k-link"]) $(id).textContent = "0";
  for (const id of ["#k-retention"]) $(id).textContent = "—";
  for (const id of ["#axis-bars", "#findings", "#row-chart", "#fix-cards", "#fix-list", "#report-body"]) $(id).innerHTML = "";
  $("#ident-table tbody").innerHTML = "";
  $("#map-note").textContent = "—";
  $("#ident-note").textContent = "—";
  $("#ident-hint").textContent = "—";
}

function run() {
  state = analyze($("#doc-text").value);
  render();
}

function render() {
  const r = state;
  if (!r || r.ok === false) {
    if (r && r.error === "header") $("#input-status").textContent = t.badHeader;
    else if (r && r.error === "empty") $("#input-status").textContent = t.emptyTable;
    renderEmpty();
    return;
  }
  $("#input-status").textContent = t.ready(r);
  $("#score").textContent = r.score.toFixed(1);
  $("#grade").textContent = r.grade;
  $("#grade").dataset.grade = r.grade;
  $("#score-note").textContent = t.scoreNote(r.ruleDate);
  const full = AXES.filter((s) => r.axes[s.key] >= s.max * 0.9).length;
  $("#axes-note").textContent = t.axesNote(full);
  $("#gate").textContent = t.band[r.band];
  $("#gate").dataset.pass = r.band === "ready" ? "1" : "0";
  $("#c-high").textContent = String(r.stats.highCount);
  $("#c-med").textContent = String(r.stats.medCount);
  $("#c-low").textContent = String(r.stats.lowCount);

  renderAxes(r);
  renderFindings(r);
  renderRowChart(r);
  renderIdentTable(r);
  renderFixes(r);
  renderReport(r);
}

function renderAxes(r) {
  const box = $("#axis-bars");
  box.innerHTML = "";
  for (const s of AXES) {
    const v = r.axes[s.key];
    const row = document.createElement("div");
    row.className = "axis";
    row.dataset.on = v >= s.max * 0.9 ? "1" : "0";
    const name = document.createElement("span");
    name.className = "axis__name";
    name.textContent = signalName(s.key);
    const track = document.createElement("span");
    track.className = "axis__track";
    const fill = document.createElement("i");
    fill.style.width = `${Math.max(0, Math.min(100, (v / s.max) * 100))}%`;
    track.appendChild(fill);
    const val = document.createElement("span");
    val.className = "axis__val";
    val.textContent = `${v.toFixed(1)} / ${s.max}`;
    row.append(name, track, val);
    box.appendChild(row);
  }
}

function findingText(f) {
  const c = t.code[f.code] || { title: () => f.code, text: () => "" };
  const data = { ...f.data, n: f.rows.length || f.data.n || 0 };
  return { title: c.title(data), text: c.text(data) };
}

function renderFindings(r) {
  const box = $("#findings");
  box.innerHTML = "";
  const list = r.findings.filter((f) => filter === "all" || f.severity === filter);
  if (!list.length) {
    const li = document.createElement("li");
    li.className = "finding--empty";
    li.textContent = t.noFindings;
    box.appendChild(li);
    return;
  }
  for (const f of list) {
    const { title, text } = findingText(f);
    const li = document.createElement("li");
    li.dataset.sev = f.severity;
    const badge = document.createElement("span");
    badge.className = "sev";
    badge.dataset.sev = f.severity;
    badge.textContent = t.sev[f.severity];
    const body = document.createElement("div");
    body.className = "finding__body";
    const head = document.createElement("div");
    head.className = "finding__head";
    const h = document.createElement("b");
    h.className = "finding__title";
    h.textContent = title;
    head.appendChild(h);
    if (f.rows.length) {
      const where = document.createElement("span");
      where.className = "finding__line";
      where.textContent = EN
        ? `row ${f.rows.slice(0, 8).join(", ")}${f.rows.length > 8 ? ` +${f.rows.length - 8}` : ""}`
        : `행 ${f.rows.slice(0, 8).join(", ")}${f.rows.length > 8 ? ` 외 ${f.rows.length - 8}` : ""}`;
      head.appendChild(where);
    }
    const p = document.createElement("p");
    p.className = "finding__text";
    p.textContent = text;
    body.append(head, p);
    li.append(badge, body);
    box.appendChild(li);
  }
}

function renderRowChart(r) {
  const box = $("#row-chart");
  box.innerHTML = "";
  $("#map-note").textContent = t.mapNote(r.stats.rows);
  for (const row of r.rowScore) {
    const el = document.createElement("div");
    el.className = "srow";
    el.dataset.status = row.score >= 90 ? "ok" : row.score >= 75 ? "watch" : "tight";
    el.title = `${row.i}. ${row.title}`;
    const name = document.createElement("span");
    name.className = "srow__name";
    name.textContent = String(row.i).padStart(2, "0");
    const track = document.createElement("span");
    track.className = "srow__track";
    const fill = document.createElement("i");
    fill.style.width = `${Math.max(0, Math.min(100, row.score))}%`;
    track.appendChild(fill);
    const mark = document.createElement("b");
    mark.className = "srow__cap";
    mark.style.left = "90%";
    track.appendChild(mark);
    const val = document.createElement("span");
    val.className = "srow__val";
    val.textContent = d1(row.score);
    el.append(name, track, val);
    box.appendChild(el);
  }
  $("#k-rows").textContent = NF.format(r.stats.rows);
  $("#k-retention").textContent = t.covCell(r.stats.rows, r.stats.withRetention);
  $("#k-stale").textContent = t.countCell(r.stats.stale);
  $("#k-link").textContent = t.countCell(r.stats.dangling);
}

const idsOf = () => new Set((state && state.rows ? state.rows : []).map((x) => String(x.id || "").trim().toUpperCase()).filter(Boolean));

function flagsOf(row) {
  const c = classifyRow(row, idsOf());
  return {
    identity: !c.hasId || !c.hasName || !c.hasDept || !c.hasSystem || !c.hasBasis || !c.hasOwner,
    retention: c.retention.kind === "none" || c.retention.kind === "unknown" || c.disposal.kind === "none" || c.consistency === "mismatch",
    cycle: c.cycle.kind === "none" || c.cycle.kind === "unknown" || c.last.kind === "none" || c.last.kind === "unknown" || c.stale,
    privacy: c.privacy === "none" || c.dangling.length > 0 || c.link.state === "none",
  };
}

function renderIdentTable(r) {
  const tb = $("#ident-table tbody");
  tb.innerHTML = "";
  const rows = r.rows.filter((row) => (codeFilter === "all" ? true : flagsOf(row)[codeFilter]));
  $("#ident-note").textContent = t.identNote(rows.length);
  $("#ident-hint").textContent = t.identHint(rows.length);
  if (!rows.length) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 5;
    td.textContent = t.identEmpty;
    tr.appendChild(td);
    tb.appendChild(tr);
    return;
  }
  for (const row of rows) {
    const verdict = rowVerdict(row, idsOf());
    const c = classifyRow(row, idsOf());
    const who = clip(row.nameRaw || row.id || "—", 24);
    const retention = row.retentionRaw ? clip(row.retentionRaw, 10) : t.noDate;
    const cycle = [row.cycleRaw, row.lastRaw].filter(Boolean).join(" · ") || t.noDate;
    const privacy = row.privacyRaw ? clip(row.privacyRaw, 12) : t.noDate;
    const cells = [
      [who, ""],
      [retention, c.retention.kind === "none" || c.retention.kind === "unknown" ? "bad" : ""],
      [cycle, c.cycle.kind === "none" || c.cycle.kind === "unknown" || c.last.kind === "none" || c.stale ? "bad" : ""],
      [privacy, c.privacy === "none" ? "bad" : ""],
      [t.verdict[verdict] || verdict, verdict === "clear" ? "ok" : "bad"],
    ];
    const tr = document.createElement("tr");
    for (const [text, cls] of cells) {
      const td = document.createElement("td");
      td.textContent = String(text);
      if (cls) td.dataset.k = cls;
      tr.appendChild(td);
    }
    tb.appendChild(tr);
  }
}

function renderFixes(r) {
  const box = $("#fix-cards");
  box.innerHTML = "";
  const ranked = AXES.map((s) => ({ s, lost: Math.round((s.max - r.axes[s.key]) * 10) / 10 })).sort((x, y) => y.lost - x.lost);
  const top = ranked.filter((x) => x.lost > 0.05).slice(0, 3);
  if (!top.length) {
    const p = document.createElement("p");
    p.className = "hint";
    p.textContent = t.fixEmpty;
    box.appendChild(p);
  }
  top.forEach(({ s, lost }, i) => {
    const card = document.createElement("article");
    card.className = "fixcard";
    const num = document.createElement("span");
    num.className = "fixcard__num";
    num.textContent = String(i + 1).padStart(2, "0");
    const h = document.createElement("h3");
    h.textContent = signalName(s.key);
    const lostEl = document.createElement("span");
    lostEl.className = "fixcard__lost";
    lostEl.textContent = t.fixLost(lost);
    const next = document.createElement("p");
    next.className = "fixcard__next";
    const n = t.next[s.key];
    next.textContent = typeof n === "function" ? n(r) : n;
    card.append(num, h, lostEl, next);
    box.appendChild(card);
  });

  const ol = $("#fix-list");
  ol.innerHTML = "";
  for (const f of r.findings.slice(0, 12)) {
    const { title, text } = findingText(f);
    const li = document.createElement("li");
    li.textContent = `${title} — ${text}`;
    ol.appendChild(li);
  }
  $("#fix-note").textContent = t.fixNote(r.findings.length);
}

function renderReport(r) {
  const ol = $("#report-body");
  ol.innerHTML = "";
  for (const line of t.report(r)) {
    const li = document.createElement("li");
    li.textContent = line;
    ol.appendChild(li);
  }
}

function reportText() {
  if (!state || state.ok === false) return "";
  return t.report(state).map((l, i) => `${i + 1}. ${l}`).join("\n");
}

function download(name, text, type) {
  const blob = new Blob([text], { type });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

async function copyText(text, statusEl) {
  try {
    await navigator.clipboard.writeText(text);
    statusEl.textContent = t.copied;
  } catch (e) {
    statusEl.textContent = t.copyFail;
  }
}

function useSample(kind, focus = true) {
  $("#doc-text").value = sample(kind, EN ? "en" : "ko");
  run();
  if (focus) $("#doc-text").focus({ preventScroll: true });
}

function wire() {
  $("#run-btn").addEventListener("click", run);
  $("#clear-btn").addEventListener("click", () => {
    $("#doc-text").value = "";
    state = null;
    renderEmpty();
    $("#input-status").textContent = t.empty;
    $("#doc-text").focus();
  });
  $("#sample-bad").addEventListener("click", () => useSample("bad"));
  $("#sample-bad-2").addEventListener("click", () => useSample("bad"));
  $("#sample-clean").addEventListener("click", () => useSample("clean"));

  $("#file-input").addEventListener("change", async (e) => {
    const file = (e.target.files || [])[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      $("#input-status").textContent = t.fileBig;
      return;
    }
    try {
      const text = await file.text();
      $("#doc-text").value = text;
      $("#input-status").textContent = t.fileOk(text.split(/\r?\n/).filter((l) => l.trim()).length - 1);
      run();
    } catch (err) {
      $("#input-status").textContent = t.fileError;
    }
  });

  $$(".seg").forEach((b) => {
    b.addEventListener("click", () => {
      filter = b.dataset.sev;
      $$(".seg").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      if (state && state.ok !== false) renderFindings(state);
    });
  });

  $$(".seg2[data-code]").forEach((b) => {
    b.addEventListener("click", () => {
      codeFilter = b.dataset.code;
      $$(".seg2[data-code]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      if (state && state.ok !== false) renderIdentTable(state);
    });
  });

  $("#copy-report").addEventListener("click", () => copyText(reportText(), $("#report-status")));
  $("#export-md").addEventListener("click", () => {
    if (!state || state.ok === false) return;
    const md = `# ${EN ? "Dataset ledger — Datasetcheck" : "행정정보 데이터세트 대장 — Datasetcheck"}\n\n` + t.report(state).map((l) => `- ${l}`).join("\n") + "\n";
    download("datasetcheck-report.md", md, "text/markdown;charset=utf-8");
    $("#report-status").textContent = t.savedMd;
  });
  $("#export-csv").addEventListener("click", () => {
    if (!state || state.ok === false) return;
    download("datasetcheck-ledger.csv", toCsv(state, EN ? "en" : "ko"), "text/csv;charset=utf-8");
    $("#report-status").textContent = t.savedCsv;
  });
  $("#print-report").addEventListener("click", () => window.print());
}

wire();
useSample("bad", false);
