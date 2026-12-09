#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""index.html 의 한국어 문자열과 영어판을 맞춰 data/i18n-pairs.json 과 i18n.js 를 만든다.

사용법: python3 _mk_i18n.py          (누락 키를 보고)
        python3 _mk_i18n.py --write  (파일 두 개를 쓴다)
"""
from __future__ import annotations

import json
import pathlib
import re
import sys
from html.parser import HTMLParser

ROOT = pathlib.Path(__file__).resolve().parent
HTML = (ROOT / "index.html").read_text(encoding="utf-8")

K = {
"Datasetcheck — 그 데이터세트, 기록으로 남길 것을 골랐는가": "Datasetcheck — did you choose what to keep as a record?",
"데이터세트 대장 넣기로 바로 가기": "Skip to the dataset ledger",
"Datasetcheck 홈": "Datasetcheck home",
"행정정보 데이터세트 점검": "Administrative dataset check",
"주요 섹션": "Main sections",
"대장": "Ledger",
"판정": "Verdict",
"데이터세트별": "By dataset",
"할 일": "To do",
"보고서": "Report",
"기준": "Rules",
"그 데이터세트,": "That dataset —",
"기록으로 남길 것을 골랐는가": "did you choose what to keep?",
"행정정보 데이터세트 대장을 여덟 신호와 견줍니다. 등록번호와 원천시스템, 정의와 키, 메타데이터, 보존기간과 처분, 갱신 주기와 최종 갱신일, 다른 시스템과의 연계, 개인정보 등급, 품질 점검 가운데 비어 있는 자리를 행 번호로 먼저 짚습니다. 종이 대장은 철과 건으로 묶이지만 데이터세트는 스키마가 바뀌고 갱신이 멈추면 조용히 사라집니다. 처분을 결정하기 전에, 또는 이관 목록을 만들기 전에 한 번 돌려 보세요. 대장은 저장되지도 전송되지도 않습니다.":
  "Datasetcheck compares an administrative dataset ledger against eight signals. It first points, row by row, to what is blank — identifier and source system, definition and key, metadata, retention and disposition, update cycle and last update, links to other systems, privacy grade, quality check. A paper ledger sits in a file and an item; a dataset changes schema, and when its updates stop it disappears quietly. Run it before deciding disposition, or before building a transfer list. The ledger is neither stored nor sent.",
"바로 판정하기": "Try the sample",
"내 대장 넣기": "Check my own ledger",
"판정 기준": "How it judges",
"표본 데이터세트": "sample datasets",
"판정 신호": "signals",
"표준 보존기간": "standard periods",
"전송": "sent",
"표본 행정정보 데이터세트 대장 판정 요약": "Sample administrative dataset ledger, verdict summary",
"표본 · 한빛시청 2026년 데이터세트 대장": "Sample · Hanbit City Hall, 2026 dataset ledger",
"12행 · 17열": "12 rows · 17 columns",
"지적 24건": "24 findings",
"보존기간 분포 — 영구 1 · 준영구 1 · 기간 9 · 미정 1": "Retention distribution — 1 permanent, 1 semi-permanent, 9 fixed, 1 undecided",
"영구": "Permanent",
"준영구": "Semi-permanent",
"기간": "Fixed",
"미정": "Undecided",
"데이터세트": "Dataset",
"보존": "Retention",
"민원 상담 이력": "Civil consultation history",
"보존기간 없음": "No retention",
"인사기록": "Personnel records",
"처분 어긋남": "Disposition conflict",
"홈페이지 게시물": "Website posts",
"5년": "5 years",
"연계 끊김": "Broken link",
"갱신 멈춤": "Updates stopped",
"등급 없음": "No grade",
"처분 없음": "No disposition",
"01 — 대장": "01 — Ledger",
"데이터세트마다 한 줄이면 됩니다": "One line per dataset is enough",
"머리글 한 줄과 데이터세트 한 건당 한 줄입니다. 쉼표와 탭을 모두 받고, 엑셀에서 복사한 표를 붙여넣어도 됩니다. 갱신 주기는":
  "One header line and one line per dataset. Commas and tabs are both read, and a table copied from a spreadsheet can be pasted in. Write the update cycle as",
"실시간": "real time",
"일": "daily",
"월": "monthly",
"분기": "quarterly",
"연": "yearly",
"수시": "as needed",
", 보존기간은": ", retention as",
"1년": "1 year",
"3년": "3 years",
"10년": "10 years",
"30년": "30 years",
", 처분은": ", disposition as",
"이관": "transfer",
"폐기": "destroy",
"존안": "retain",
"으로 적으세요. 연계 칸에 다른 데이터세트의 ID를 적으면":
  ". If a dataset ID is written in the link column, ",
"대장에 없는 ID": "IDs outside the ledger",
"를 따로 잡아 줍니다. 대장은 브라우저 안에서만 읽습니다.": " are flagged separately. The ledger is read only inside the browser.",
"행정정보 데이터세트 등록·선별 대장": "Administrative dataset registration and selection ledger",
"대장 파일 고르기": "Choose a ledger file",
"표본 — 처분을 정하지 못한 대장": "Sample — a ledger without dispositions",
"표본 — 이관까지 정한 대장": "Sample — a ledger decided through transfer",
"판정하기": "Judge",
"비우기": "Clear",
"머리글 예 — 데이터세트ID, 데이터세트명, 관리부서, 원천시스템, 근거, 갱신주기, 최종갱신, 항목수, 키, 메타데이터, 보존기간, 처분, 연계, 개인정보, 담당, 품질점검, 비고. 열 이름이 조금 달라도 알아보고, 없는 열은 건너뜁니다.":
  "Header example — Dataset ID, Dataset, Unit, Source system, Basis, Cycle, Last update, Fields, Key, Metadata, Retention, Disposition, Link, Privacy, Owner, Quality, Note. Column names may differ, and missing columns are skipped.",
"02 — 판정": "02 — Verdict",
"이 표를 기록으로 처분할 수 있는가": "Can this table be disposed of as a record?",
"여덟 신호는 각각 다른 질문을 합니다. 등록·식별은 누가 어느 시스템에서 만드는 표인지 아는가, 메타데이터는 나중에 다른 사람이 이 표를 이해할 수 있는가, 정의·구조는 필드와 키를 아는가, 선별·보존은 남길 것과 버릴 것을 정했는가, 갱신·이력은 아직 살아 있는 표인가, 연계·의존은 이 표를 쓰는 곳과 끊긴 곳이 있는가, 보호·개인정보는 등급이 있는가, 점검·품질은 틀린 값이 들어오는 것을 막고 있는가입니다. 각 신호는 그 신호에 걸린 행의 비율만큼 점수를 잃습니다.":
  "Each of the eight signals asks a different question. Registration: do we know who produces the table, and in which system? Metadata: can someone else understand it later? Definition: do we know its fields and key? Selection and retention: have we decided what to keep and what to destroy? Currency: is it still alive? Linkage: who consumes it, and which link is broken? Protection: does it carry a privacy grade? Quality: is something stopping wrong values from entering? Each signal loses points in proportion to the rows it catches.",
"대장 점수": "Ledger score",
"높음": "High",
"보통": "Medium",
"낮음": "Low",
"여덟 신호": "Eight signals",
"발견한 것": "What was found",
"심각도 필터": "Severity filter",
"전체": "All",
"03 — 데이터세트별": "03 — By dataset",
"어느 표부터 처분을 정할까": "Which table gets a disposition first",
"막대 하나가 데이터세트 한 건이고, 길이는 그 행에 등록·정의·메타데이터·보존기간·갱신·연계·등급·품질이 얼마나 붙었는지입니다. 점수가 낮은 행은 “아직 기록으로 처분할 수 없는 표”입니다. 보존기간과 처분이 비어 있는 행부터 채우면 이관 목록을 만들 수 있습니다.":
  "Each bar is one dataset, and its length is how much registration, definition, metadata, retention, currency, linkage, grade and quality that row carries. A low row is a table that cannot yet be disposed of as a record. Fill the rows whose retention and disposition are blank first, and a transfer list becomes possible.",
"행별 완성도": "Row completeness",
"90점 이상": "90 or above",
"75–90점": "75–90",
"75점 미만": "Below 75",
"보존기간 있음": "With retention",
"데이터세트·보존·갱신·등급": "Dataset, retention, update, grade",
"문제 유형 필터": "Issue filter",
"식별": "Identity",
"보존·처분": "Retention",
"갱신": "Currency",
"연계·등급": "Link or grade",
"보존기간": "Retention period",
"등급": "Grade",
"04 — 할 일": "04 — To do",
"이번에 바꿀 세 가지": "Three things to change",
"점수를 가장 많이 잃은 신호부터 정합니다. 보존기간과 처분이 빈 행은 처분 심의에 올리고, 갱신이 멈춘 행은 살릴지 폐기할지 정하며, 연계가 끊긴 행은 그 표를 쓰는 시스템을 확인하세요. 고친 뒤 같은 대장을 다시 넣어 점수와 지적 수가 어떻게 움직이는지 남기면, 다음 분기 점검에서 같은 자리를 반복하지 않습니다.":
  "Start with the signal that lost the most. Send rows without retention or disposition to the disposition review, decide whether a stopped table is revived or destroyed, and check which system consumes a table whose link is broken. After fixing, run the same ledger again and record how the score and the count of findings moved, so the next quarterly check does not repeat the same gap.",
"확인 목록": "Checklist",
"05 — 보고서": "05 — Report",
"숫자에 조건을 붙여": "Numbers with their conditions",
"몇 건 가운데 몇 건인지, 어떤 기준으로 보았는지를 함께 적습니다. 이 보고서는 담당자의 업무를 평가하지 않고, 이관·폐기·공개를 결정하기 전에 다시 볼 자리를 정리할 뿐입니다.":
  "Write how many out of how many, and against what rules. This report does not appraise the staff; it lists what to look at again before deciding transfer, destruction or release.",
"문장 복사": "Copy sentences",
"Markdown 저장": "Save Markdown",
"CSV 저장": "Save CSV",
"인쇄 · PDF": "Print · PDF",
"06 — 기준": "06 — Rules",
"무엇을 세고, 무엇은 세지 않는가": "What is counted, what is not",
"데이터세트를 기록으로 보는 이유": "Why a dataset is a record",
"「공공기록물 관리에 관한 법률」은 기록물을 업무와 관련하여 생산하거나 접수한 모든 형태의 기록정보 자료로 정의하고(제3조제2호), 전자문서를 전자적 방식으로 작성한 문서로 봅니다(제3조제5호). 행정정보 데이터세트는 종이 대장과 같은 업무의 결과이면서 시스템 안에서만 존재합니다. 국가기록원의 「행정정보 데이터세트 기록관리 기준」이 요구하는 등록·정의·메타데이터·보존기간·처분·연계·보안등급을 이 도구는 대장의 열로 옮겼습니다.":
  "The Public Records Management Act defines a record as any form of record information produced or received in the course of work (art. 3(2)), and an electronic document as one written in an electronic way (art. 3(5)). An administrative dataset is the result of the same work a paper ledger holds, yet it exists only inside a system. The registration, definition, metadata, retention, disposition, linkage and security grade that the National Archives' dataset records guidance requires are the columns of this ledger.",
"보존기간과 처분을 어떻게 읽는가": "How retention and disposition are read",
"보존기간은 1·3·5·10·30년과 영구·준영구를 표준으로 보고, 그 밖의 값(7년 등)은 기관이 정한 값일 수 있으므로 낮음으로만 표시합니다. 영구·준영구인데 처분이 폐기로만 적혀 있으면 어긋남으로 잡습니다. 처분이 비어 있으면 선별을 하지 않은 것으로 봅니다. 실제 처분은 기록물평가심의회 등 기관 절차를 거쳐야 하며, 이 도구는 그 판단을 대신하지 않습니다.":
  "Retention is read against the standard periods of 1, 3, 5, 10 and 30 years, permanent and semi-permanent. Any other value (7 years, say) may be an institutional decision, so it is marked low only. A permanent or semi-permanent record whose disposition reads destruction only is flagged as a conflict. A blank disposition counts as selection not done. Actual disposition must go through the institution's own procedure, such as the records appraisal committee; this tool does not replace that judgment.",
"갱신·연계·등급·품질": "Currency, linkage, grade, quality",
"최종 갱신일이 기준일(2026-12-10)에서 18개월을 넘으면 갱신이 멈춘 것으로 봅니다(수시 갱신 제외). 연계 칸의 데이터세트 ID가 대장에 없으면 끊긴 연계로, 연계가 비어 있으면 쓰는 곳을 모르는 표로 남깁니다. 개인정보 칸이 체크 표시뿐이고 등급이 없으면 등급 없음으로, 품질 점검이 비어 있으면 점검 없음으로 남깁니다. 이 도구는 대장의 글자만 세며, 데이터세트의 실제 내용·품질·개인정보 포함 여부를 읽지 않습니다.":
  "A last update more than 18 months before the rule date (2026-12-10) counts as stopped, except for as-needed updates. A dataset ID in the link column that is not in the ledger is a broken link; a blank link is a table nobody is known to use. A privacy cell that is only a check mark, with no grade, is marked as no grade; a blank quality check as no check. The tool counts what the ledger says and does not read the datasets' contents, quality or personal data.",
"낮은 점수는 “이 대장으로 처분을 결정해도 되는지 다시 보라”는 뜻입니다. 기관마다 데이터세트를 관리하는 방식과 원천시스템이 달라 해당하지 않는 열이 있을 수 있습니다. 그때는 그 열을 빼고 기관의 기준으로 다시 보아야 합니다. 이 페이지는 감사나 인사 평가가 아닙니다.":
  "A low score means “look again at whether this ledger can carry a disposition decision”. Institutions manage datasets and source systems differently, so some columns may not apply; drop those and judge by the institution's own rules. This page is not an audit or a staff appraisal.",
"행정정보 데이터세트 등록·선별 대장을 여덟 신호와 견주어, 등록·정의·메타데이터·보존기간·처분·갱신·연계·등급·품질의 빈 자리를 행 번호로 짚는 정적 페이지입니다. 대장을 저장하거나 어디로 보내지 않습니다.":
  "A static page that compares an administrative dataset ledger against eight signals and points, row by row, to blanks in registration, definition, metadata, retention, disposition, currency, linkage, grade and quality. The ledger is neither stored nor sent anywhere.",
"바닥글 링크": "Footer links",
"GitHub 저장소": "GitHub repository",
"사용 안내": "Guide",
"MIT 라이선스": "MIT licence",
"만든 사람": "Made by",
"© 2026 송창기 · MIT License · 개인정보 처리 없음": "© 2026 Song Chang-gi · MIT License · no personal data",
"버전": "Version",
"· 외부 CDN 0 · 정적 페이지": "· zero external CDN · static page",
}

TITLE_EN = "Datasetcheck — did you choose what to keep as a record?"
META_EN = {
    "og:locale": "en_US",
    "og:title": "Did you choose what to keep as a record?",
    "og:description": "Registration, definition, retention, disposition, currency, links, grade, quality. A dataset ledger's blanks, row by row. Never sent.",
    "twitter:title": "Datasetcheck — did you choose what to keep as a record?",
    "twitter:description": "Tables that stopped updating, with no retention, with broken links. Judge the ledger that manages datasets as records.",
    "og:image:alt": "Datasetcheck screen — eight signals on an administrative dataset ledger",
}


class P(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.skip = 0
        self.nodes: list[str] = []

    def handle_starttag(self, tag, attrs):
        if tag in ("script", "style", "noscript"):
            self.skip += 1
        for k, v in attrs:
            if k in ("aria-label", "title", "alt", "placeholder") and v and re.search(r"[\uac00-\ud7af]", v):
                self.nodes.append(re.sub(r"\s+", " ", v).strip())

    def handle_endtag(self, tag):
        if tag in ("script", "style", "noscript") and self.skip:
            self.skip -= 1

    def handle_data(self, d):
        if self.skip:
            return
        s = re.sub(r"\s+", " ", d).strip()
        if s and re.search(r"[\uac00-\ud7af]", s):
            self.nodes.append(s)


def main() -> int:
    p = P()
    p.feed(HTML)
    nodes = list(dict.fromkeys(p.nodes))
    missing = [n for n in nodes if n not in K]
    if missing:
        print(f"누락 {len(missing)}개")
        for n in missing:
            print("  -", n)
        return 1

    pairs = {n: K[n] for n in nodes}
    if "--write" not in sys.argv:
        print(f"OK — {len(pairs)} 키")
        return 0

    (ROOT / "data/i18n-pairs.json").write_text(
        json.dumps({"title": TITLE_EN, "meta": META_EN, "dict": pairs}, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )

    body = json.dumps(pairs, ensure_ascii=False, indent=0).replace("\n", "\n")
    runtime_src = pathlib.Path("/workspace/_azgroup/yearplan/i18n.js").read_text(encoding="utf-8")
    tail = runtime_src.split('  var SITE_CSS = "";', 1)[1]
    head = """/*!
 * i18n.js — KO/EN bilingual overlay, zero network requests. (i18n.template v2.1 런타임)
 *
 * Dictionary keys are Korean strings exactly as rendered; values are the English edition.
 * Language resolution: ?lang=ko|en → localStorage i18n-lang → timezone/language.
 */
(function () {
  'use strict';

  var DICT = """ + body + """;
  var RULES = [];
  var TITLE_EN = """ + json.dumps(TITLE_EN, ensure_ascii=False) + """;
  var META_EN = """ + json.dumps(META_EN, ensure_ascii=False) + """;
  var SITE_CSS = "";""" + tail
    (ROOT / "i18n.js").write_text(head, encoding="utf-8")
    print(f"wrote i18n.js ({len(pairs)} keys) and data/i18n-pairs.json")
    return 0


if __name__ == "__main__":
    sys.exit(main())
