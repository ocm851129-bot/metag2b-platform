// 나라장터 OpenAPI 응답 타입 정의

export interface G2BResponse<T> {
  response: {
    header: { resultCode: string; resultMsg: string };
    body: {
      // 서비스에 따라 배열을 그대로 주거나 { item: T | T[] }로 감싸서 준다.
      items: T[] | { item: T | T[] } | "" | null;
      numOfRows: number;
      pageNo: number;
      totalCount: number;
    };
  };
}

// ─── 입찰공고 ───────────────────────────────────────────────
export interface G2BBidNotice {
  bidNtceNo: string;          // 입찰공고번호
  bidNtceOrd: string;         // 입찰공고차수
  bidNtceNm: string;          // 입찰공고명
  ntceInsttNm: string;        // 공고기관명
  ntceInsttCd: string;        // 공고기관코드
  dminsttNm: string;          // 수요기관명
  bidNtceDt: string;          // 입찰공고일시
  bidClseDt: string;          // 입찰마감일시
  opengDt?: string;           // 개찰일시
  presmptPrce?: string;       // 추정가격
  bssamt?: string;            // 기초금액
  bidMethdNm?: string;        // 입찰방식명
  cntrctCnclsMthdNm?: string; // 계약체결방법명
  ntceKindNm?: string;        // 공고종류명
  indstrytyCdNm?: string;     // 업종코드명
  dtldBidPlcNm?: string;      // 납품장소(지역)
  rgstTyNm?: string;          // 등록유형명
  linkUrl?: string;           // 나라장터 링크
  ntceInsttOfclNm?: string;   // 담당자명
  ntceInsttOfclTelNo?: string;// 담당자 전화
  bdgtAmt?: string;           // 예산금액
  rsrvtnPrceRngBgnRate?: string;
  rsrvtnPrceRngEndRate?: string;
}

// ─── 낙찰결과 (ScsbidInfoService: getScsbidListSttusXxx) ─────
export interface G2BBidResult {
  bidNtceNo: string;           // 입찰공고번호
  bidNtceOrd: string;          // 입찰공고차수
  bidNtceNm: string;           // 입찰공고명
  dminsttNm?: string;          // 수요기관명
  bidwinnrNm?: string;         // 낙찰자명
  bidwinnrBizno?: string;      // 낙찰자사업자번호
  bidwinnrCeoNm?: string;      // 낙찰자대표자명
  sucsfbidAmt?: string;        // 낙찰금액
  sucsfbidRate?: string;       // 낙찰률
  prtcptCnum?: string;         // 참가업체수
  rlOpengDt?: string;          // 실개찰일시
  rgstDt?: string;             // 등록일시
  fnlSucsfDate?: string;       // 최종낙찰일
}

// ─── 발주계획 (OrderPlanSttusService: getOrderPlanSttusListXxx) ─
export interface G2BProcurementPlan {
  orderPlanUntyNo: string;     // 발주계획통합번호
  bizNm: string;                // 사업명
  orderInsttNm: string;         // 발주기관명
  orderInsttCd?: string;        // 발주기관코드
  deptNm?: string;              // 소관기관명
  orderYear: string;             // 발주년도
  orderMnth?: string;            // 발주월
  cntrctMthdNm?: string;         // 계약방법명
  sumOrderAmt?: string;          // 총발주금액
  prdctClsfcNoNm?: string;       // 물품분류명
  cnstwkRgnNm?: string;          // 공사지역명
  nticeDt?: string;              // 게시일시
  ofclNm?: string;               // 담당자명
  telNo?: string;                // 담당자전화
}

// ─── 사전규격 (HrcspSsstndrdInfoService: getPublicPrcureThngInfoXxx) ─
export interface G2BPreSpec {
  bfSpecRgstNo: string;        // 사전규격등록번호
  prdctClsfcNoNm?: string;     // 품명
  orderInsttNm?: string;       // 발주기관명
  rlDminsttNm?: string;        // 실수요기관명
  asignBdgtAmt?: string;       // 배정예산금액
  rcptDt?: string;             // 접수일시(등록)
  opninRgstClseDt?: string;    // 의견등록마감일시
  ofclNm?: string;             // 담당자명
  ofclTelNo?: string;          // 담당자전화
  rgstDt?: string;             // 등록일시
  specDocFileUrl1?: string;    // 규격서파일URL
}

// ─── 계약정보 (CntrctInfoService: getCntrctInfoListXxx) ──────
export interface G2BContract {
  untyCntrctNo: string;        // 통합계약번호
  cntrctNm: string;             // 계약명
  cntrctInsttNm?: string;       // 계약기관명
  dminsttList?: string;         // 수요기관목록
  corpList?: string;            // 업체목록 (원문 그대로: [순번^역할^...^업체명^대표자^...])
  totCntrctAmt?: string;        // 총계약금액
  cntrctCnclsDate?: string;     // 계약체결일자
  cntrctDate?: string;          // 계약일자
  cntrctCnclsMthdNm?: string;   // 계약체결방법명
  pubPrcrmntClsfcNm?: string;   // 물품분류명
  ntceNo?: string;              // 공고번호(입찰공고번호)
  cntrctInsttCd?: string;       // 계약기관코드
}

// ─── 조달요청 (PrcrmntReqInfoService: getPrcrmntReqInfoListXxx) ─
export interface G2BProcurementReq {
  prcrmntReqNo: string;        // 조달요청번호
  prcrmntReqNm: string;        // 조달요청명
  orderInsttNm?: string;       // 발주기관명
  bsnsDivNm?: string;          // 업무구분명
  rprsntPrdctClsfcNoNm?: string; // 대표품목분류명
  rprsntAmt?: string;          // 대표금액
  bdgtAmt?: string;            // 예산금액
  rcptDt?: string;             // 접수일시
  rprsntDedtDate?: string;     // 대표납품기한
  rprsntDlvrPlce?: string;     // 대표납품장소
  inptDt?: string;             // 입력일시
}

// ─── 계약과정 통합공개 ──────────────────────────────────────
export interface G2BIntgBidInfo {
  bidNtceNo: string;
  bidNtceOrd?: string;
  bidNtceNm: string;
  ntceInsttNm: string;
  ntceInsttCd?: string;
  dminsttNm?: string;
  bidNtceDt?: string;
  bidClseDt?: string;
  opengDt?: string;
  presmptPrce?: string;
  bssamt?: string;
  bdgtAmt?: string;
  bidMethdNm?: string;
  cntrctCnclsMthdNm?: string;
  indstrytyCdNm?: string;
  dtldBidPlcNm?: string;
  ntceKindNm?: string;
}

// ─── 공통 ───────────────────────────────────────────────────
export type SyncType =
  | "BID_CONSTRUCTION"
  | "BID_SERVICE"
  | "BID_GOODS"
  | "BID_FOREIGN"
  | "BID_ETC"
  | "RESULT_CONSTRUCTION"
  | "RESULT_SERVICE"
  | "RESULT_GOODS"
  | "PLAN"
  | "PRE_SPEC_CONSTRUCTION"
  | "PRE_SPEC_SERVICE"
  | "PRE_SPEC_GOODS";

export interface SyncOptions {
  startDate?: Date;
  endDate?: Date;
  maxPages?: number;
  daysBack?: number;
}
