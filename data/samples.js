/* 표본 — 가상 기관(한빛시청 기록관)의 가상 행정정보 데이터세트 등록·선별 대장입니다.
   데이터세트명·담당자는 표본을 위해 지어낸 값이며 실존 기관·인물과 관계가 없습니다.
   기준일은 2026-12-10입니다. */

const BAD_KO = `데이터세트ID,데이터세트명,관리부서,원천시스템,근거,갱신주기,최종갱신,항목수,키,메타데이터,보존기간,처분,연계,개인정보,담당,품질점검,비고
DS-01,주민등록 민원처리,민원과,새올행정,민원 처리에 관한 법률,실시간,2026-11-30,42,민원번호,O,5년,폐기,DS-02,개인정보 1등급,김기록,월 1회,
DS-02,민원 상담 이력,민원과,새올행정,,,2024-03,,,없음,,폐기,없음,O,김기록,,
DS-03,인사기록,총무과,인사시스템,,월,2026-10-01,28,사번,등록,영구,폐기,DS-10,민감정보,박인사,O,,
DS-04,급여 지급,,급여시스템,지방공무원 보수규정,월,2026-12-05,18,사번,명칭·설명·갱신주기,10년,이관,DS-03,개인정보 1등급,,월 1회 대조,
DS-05,계약 관리,재무과,계약시스템,지방자치단체를 당사자로 하는 계약에 관한 법률,수시,2025-01-10,33,계약번호,O,7년,이관,DS-04,일반,최재무,,
DS-06,시설물 점검,시설과,시설관리시스템,시설물안전법,분기,,15,점검번호,Y,3년,폐기,DS-13,일반,한시설,분기 점검,
DS-07,차량 운행일지,차량과,차량관리시스템,공용차량 관리 지침,일,2026-12-09,12,차량번호,등록,3년,폐기,DS-04,일반,오차량,월 1회,
DS-07,통근버스 운행일지,차량과,차량관리시스템,,일,2026-12-09,9,차량번호,O,3년,폐기,DS-04,일반,오차량,,
DS-09,홈페이지 게시물,홍보과,홈페이지,정보공개법,수시,2026-11-20,14,게시물번호,없음,5년,이관,DS-99,,이홍보,,
DS-10,교육 이수,총무과,교육시스템,지방공무원 교육훈련법,정기,2026-13-01,11,이수번호,등록,준영구,존안,DS-03,Y,한교육,연 1회,
DS-11,,민원과,새올행정,민원 처리에 관한 법률,월,,,서식번호,O,3년,,DS-01,일반,김기록,,
DS-12,민원 서식,민원과,새올행정,민원 처리에 관한 법률,매월,2026-10-31,,,등록,3년,폐기,DS-01,일반,김기록,월 1회,
`;

const CLEAN_KO = `데이터세트ID,데이터세트명,관리부서,원천시스템,근거,갱신주기,최종갱신,항목수,키,메타데이터,보존기간,처분,연계,개인정보,담당,품질점검,비고
DS-01,주민등록 민원처리,민원과,새올행정,민원 처리에 관한 법률,실시간,2026-12-01,42,민원번호,표준 메타데이터 12항목 등록,5년,폐기,DS-02,개인정보 1등급,김기록,월 1회 결측·중복 점검,
DS-02,민원 상담 이력,민원과,새올행정,민원 처리에 관한 법률,매일,2026-11-30,36,상담번호,표준 메타데이터 12항목 등록,5년,폐기,DS-01,개인정보 1등급,김기록,월 1회 표본 점검,
DS-03,인사기록,총무과,인사시스템,지방공무원법,월,2026-11-01,28,사번,표준 메타데이터 12항목 등록,영구,이관,DS-10,민감 2등급,박인사,분기 1회 대조,
DS-04,급여 지급,총무과,급여시스템,지방공무원 보수규정,월,2026-12-05,18,사번,표준 메타데이터 12항목 등록,10년,이관,DS-03,개인정보 1등급,박인사,월 1회 대사,
DS-05,계약 관리,재무과,계약시스템,지방자치단체 계약법,수시,2026-10-15,33,계약번호,표준 메타데이터 12항목 등록,10년,이관,DS-04,일반,최재무,분기 1회 점검,
DS-06,시설물 점검,시설과,시설관리시스템,시설물안전법,분기,2026-09-30,15,점검번호,표준 메타데이터 12항목 등록,3년,폐기,DS-13,공개,한시설,분기 점검 결과 확인,
DS-07,차량 운행일지,차량과,차량관리시스템,공용차량 관리 지침,일,2026-12-09,12,차량번호,표준 메타데이터 12항목 등록,3년,폐기,DS-04,일반,오차량,월 1회 주행거리 대조,
DS-08,통근버스 운행일지,차량과,차량관리시스템,공용차량 관리 지침,일,2026-12-09,9,차량번호,표준 메타데이터 12항목 등록,3년,폐기,DS-07,일반,오차량,월 1회 승차 인원 확인,
DS-09,홈페이지 게시물,홍보과,홈페이지,공공기관 정보공개법,수시,2026-11-20,14,게시물번호,표준 메타데이터 12항목 등록,5년,이관,DS-12,공개,이홍보,월 1회 링크 점검,
DS-10,교육 이수,총무과,교육시스템,지방공무원 교육훈련법,반기,2026-08-31,11,이수번호,표준 메타데이터 12항목 등록,30년,이관,DS-03,개인정보 3등급,한교육,반기 1회 이수율 확인,
DS-11,예산 집행,재무과,재정시스템,지방재정법,월,2026-11-30,26,지출번호,표준 메타데이터 12항목 등록,10년,이관,DS-05,일반,최재무,월 1회 집행률 대사,
DS-12,민원 서식,민원과,새올행정,민원 처리에 관한 법률,반기,2026-07-31,8,서식번호,표준 메타데이터 12항목 등록,5년,폐기,DS-01,일반,김기록,반기 1회 서식 개정 확인,
DS-13,시설 대장,시설과,시설관리시스템,공유재산법,월,2026-10-31,24,시설번호,표준 메타데이터 12항목 등록,준영구,이관,DS-06,공개,한시설,월 1회 변동 대조,
DS-14,자산 대장,재무과,재정시스템,공유재산법,월,2026-10-31,31,자산번호,표준 메타데이터 12항목 등록,준영구,이관,DS-05,일반,최재무,월 1회 실사 대조,
DS-15,문서 등록대장,기록관,기록관리시스템,공공기록물법,실시간,2026-12-08,22,등록번호,표준 메타데이터 12항목 등록,영구,이관,DS-12,일반,김기록,주 1회 등록 누락 점검,
DS-16,기록물 이관 대장,기록관,기록관리시스템,공공기록물법,수시,2026-11-15,19,이관번호,표준 메타데이터 12항목 등록,영구,이관,DS-15,일반,김기록,이관 건별 검수,
`;

const BAD_EN = `Dataset ID,Dataset,Unit,Source system,Basis,Cycle,Last update,Fields,Key,Metadata,Retention,Disposition,Link,Privacy,Owner,Quality,Note
DS-01,Resident registration service,Civil affairs,Saeol e-government,Civil Service Act,Real time,2026-11-30,42,Case no.,O,5 years,Destroy,DS-02,Personal 1,J. Kim,Monthly,
DS-02,Civil consultation history,Civil affairs,Saeol e-government,,,2024-03,,,None,,Destroy,None,O,J. Kim,,
DS-03,Personnel records,General affairs,HR system,,Monthly,2026-10-01,28,Employee no.,Registered,Permanent,Destroy,DS-10,Sensitive,H. Park,O,,
DS-04,Payroll,,Payroll system,Local Public Officials Remuneration Rules,Monthly,2026-12-05,18,Employee no.,Name and update cycle,10 years,Transfer,DS-03,Personal 1,,Monthly reconciliation,
DS-05,Contract management,Finance,Contract system,Local Contract Act,As needed,2025-01-10,33,Contract no.,O,7 years,Transfer,DS-04,General,M. Choi,,
DS-06,Facility inspection,Facilities,Facility system,Facility Safety Act,Quarterly,,15,Inspection no.,Y,3 years,Destroy,DS-13,General,S. Han,Quarterly,
DS-07,Vehicle log,Transport,Vehicle system,Official Vehicle Rules,Daily,2026-12-09,12,Vehicle no.,Registered,3 years,Destroy,DS-04,General,Y. Oh,Monthly,
DS-07,Shuttle bus log,Transport,Vehicle system,,Daily,2026-12-09,9,Vehicle no.,O,3 years,Destroy,DS-04,General,Y. Oh,,
DS-09,Website posts,Communications,Website,Information Disclosure Act,As needed,2026-11-20,14,Post no.,None,5 years,Transfer,DS-99,,S. Lee,,
DS-10,Training completion,General affairs,Training system,Civil Servant Training Act,Regular,2026-13-01,11,Course no.,Registered,Semi-permanent,Retain,DS-03,Y,E. Han,Yearly,
DS-11,,Civil affairs,Saeol e-government,Civil Service Act,Monthly,,,Form no.,O,3 years,,DS-01,General,J. Kim,,
DS-12,Civil service forms,Civil affairs,Saeol e-government,Civil Service Act,Monthly,2026-10-31,,,Registered,3 years,Destroy,DS-01,General,J. Kim,Monthly,
`;

const CLEAN_EN = `Dataset ID,Dataset,Unit,Source system,Basis,Cycle,Last update,Fields,Key,Metadata,Retention,Disposition,Link,Privacy,Owner,Quality,Note
DS-01,Resident registration service,Civil affairs,Saeol e-government,Civil Service Act,Real time,2026-12-01,42,Case no.,Standard metadata 12 items,5 years,Destroy,DS-02,Personal 1,J. Kim,Monthly missing and duplicate check,
DS-02,Civil consultation history,Civil affairs,Saeol e-government,Civil Service Act,Daily,2026-11-30,36,Case no.,Standard metadata 12 items,5 years,Destroy,DS-01,Personal 1,J. Kim,Monthly sample check,
DS-03,Personnel records,General affairs,HR system,Local Public Officials Act,Monthly,2026-11-01,28,Employee no.,Standard metadata 12 items,Permanent,Transfer,DS-10,Sensitive 2,H. Park,Quarterly reconciliation,
DS-04,Payroll,General affairs,Payroll system,Local Public Officials Remuneration Rules,Monthly,2026-12-05,18,Employee no.,Standard metadata 12 items,10 years,Transfer,DS-03,Personal 1,H. Park,Monthly reconciliation,
DS-05,Contract management,Finance,Contract system,Local Contract Act,As needed,2026-10-15,33,Contract no.,Standard metadata 12 items,10 years,Transfer,DS-04,General,M. Choi,Quarterly check,
DS-06,Facility inspection,Facilities,Facility system,Facility Safety Act,Quarterly,2026-09-30,15,Inspection no.,Standard metadata 12 items,3 years,Destroy,DS-13,Public,S. Han,Quarterly result check,
DS-07,Vehicle log,Transport,Vehicle system,Official Vehicle Rules,Daily,2026-12-09,12,Vehicle no.,Standard metadata 12 items,3 years,Destroy,DS-04,General,Y. Oh,Monthly mileage reconciliation,
DS-08,Shuttle bus log,Transport,Vehicle system,Official Vehicle Rules,Daily,2026-12-09,9,Vehicle no.,Standard metadata 12 items,3 years,Destroy,DS-07,General,Y. Oh,Monthly passenger count check,
DS-09,Website posts,Communications,Website,Information Disclosure Act,As needed,2026-11-20,14,Post no.,Standard metadata 12 items,5 years,Transfer,DS-12,Public,S. Lee,Monthly link check,
DS-10,Training completion,General affairs,Training system,Civil Servant Training Act,Half-year,2026-08-31,11,Course no.,Standard metadata 12 items,30 years,Transfer,DS-03,Personal 3,E. Han,Half-year completion check,
DS-11,Budget execution,Finance,Finance system,Local Finance Act,Monthly,2026-11-30,26,Expenditure no.,Standard metadata 12 items,10 years,Transfer,DS-05,General,M. Choi,Monthly execution reconciliation,
DS-12,Civil service forms,Civil affairs,Saeol e-government,Civil Service Act,Half-year,2026-07-31,8,Form no.,Standard metadata 12 items,5 years,Destroy,DS-01,General,J. Kim,Half-year form revision check,
DS-13,Facility register,Facilities,Facility system,Public Property Act,Monthly,2026-10-31,24,Facility no.,Standard metadata 12 items,Semi-permanent,Transfer,DS-06,Public,S. Han,Monthly change reconciliation,
DS-14,Asset register,Finance,Finance system,Public Property Act,Monthly,2026-10-31,31,Asset no.,Standard metadata 12 items,Semi-permanent,Transfer,DS-05,General,M. Choi,Monthly stock reconciliation,
DS-15,Document register,Archives,Records system,Public Records Act,Real time,2026-12-08,22,Register no.,Standard metadata 12 items,Permanent,Transfer,DS-12,General,J. Kim,Weekly registration check,
DS-16,Transfer register,Archives,Records system,Public Records Act,As needed,2026-11-15,19,Transfer no.,Standard metadata 12 items,Permanent,Transfer,DS-15,General,J. Kim,Item-by-item inspection,
`;

export const SAMPLE_BAD_KO = BAD_KO;
export const SAMPLE_CLEAN_KO = CLEAN_KO;
export const SAMPLE_BAD_EN = BAD_EN;
export const SAMPLE_CLEAN_EN = CLEAN_EN;

export function sample(kind, lang = "ko") {
  const en = lang === "en";
  if (kind === "clean") return en ? CLEAN_EN : CLEAN_KO;
  return en ? BAD_EN : BAD_KO;
}
