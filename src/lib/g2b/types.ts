// 나라장터 OpenAPI 응답 타입 정의

export interface G2BResponse<T> {
  response: {
    header: { resultCode: string; resultMsg: string };
    body: {
      items: { item: T | T[] } | "";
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

// ─── 낙찰결과 ───────────────────────────────────────────────
export interface G2BBidResult {
  bidNtceNo: string;          // 입찰공고번호
  bidNtceOrd: string;         // 입찰공고차수
  bidNtceNm: string;          // 입찰공고명
  ntceInsttNm: string;        // 공고기관명
  dminsttNm: string;          // 수요기관명
  sucsfbidCmpnynm?: string;   // 낙찰업체명
  sucsfbidCmpnyBizno?: string;// 낙찰업체사업자번호
  sucsfbidAmt?: string;       // 낙찰금액
  sucsfbidRt?: string;        // 낙찰률
  totbidprcCnt?: string;      // 총투찰건수
  bidprcDt?: string;          // 투찰일시
  rsltDt?: string;            // 낙찰일시
  presmptPrce?: string;       // 추정가격
  cntrctDt?: string;          // 계약일시
  opengDt?: string;           // 개찰일시
  indstrytyCdNm?: string;     // 업종코드명
}

// ─── 발주계획 ───────────────────────────────────────────────
export interface G2BProcurementPlan {
  prdctnPlnNo: string;        // 생산계획번호
  prdctnPlnNm: string;        // 생산계획명
  ntceInsttNm: string;        // 공고기관명
  ntceInsttCd: string;        // 공고기관코드
  dminsttNm?: string;         // 수요기관명
  presmptPrce?: string;       // 추정가격
  prdlnNm?: string;           // 품명
  indstrytyCdNm?: string;     // 업종코드명
  dtldBidPlcNm?: string;      // 지역
  bidNtceYmd?: string;        // 입찰공고예정일
  bidNtceDt?: string;         // 입찰공고예정일시
  rlDminsttNm?: string;       // 실수요기관
  rgstDt: string;             // 등록일시
  plnSttusNm?: string;        // 계획상태명
}

// ─── 사전규격 ───────────────────────────────────────────────
export interface G2BPreSpec {
  bfSpecRgsno: string;        // 사전규격등록번호
  bfSpecNm: string;           // 사전규격명
  ntceInsttNm: string;        // 공고기관명
  ntceInsttCd: string;        // 공고기관코드
  dminsttNm?: string;         // 수요기관명
  presmptPrce?: string;       // 추정가격
  indstrytyCdNm?: string;     // 업종코드명
  dtldBidPlcNm?: string;      // 지역
  rgstDt: string;             // 등록일시
  opninRcvDdlnDt?: string;    // 의견수렴기한
  spcfctnDscrtn?: string;     // 규격설명
  atchFileUrl?: string;       // 첨부파일URL
  bfSpecSttusNm?: string;     // 사전규격상태명
}

// ─── 계약정보 ────────────────────────────────────────────────
export interface G2BContract {
  cntrctNo: string;           // 계약번호
  cntrctNm: string;           // 계약명
  ntceInsttNm: string;        // 공고기관명
  dminsttNm?: string;         // 수요기관명
  cmpnyNm?: string;           // 계약업체명
  bizno?: string;             // 사업자번호
  cntrctAmt?: string;         // 계약금액
  cntrctDt?: string;          // 계약일시
  cntrctPerdBgnDt?: string;   // 계약기간시작
  cntrctPerdEndDt?: string;   // 계약기간종료
  cntrctMthdNm?: string;      // 계약방법명
  indstrytyCdNm?: string;     // 업종코드명
  dtldBidPlcNm?: string;      // 지역
  bidNtceNo?: string;         // 입찰공고번호
  ntceInsttCd?: string;       // 기관코드
}

// ─── 조달요청 ────────────────────────────────────────────────
export interface G2BProcurementReq {
  prcrmntReqNo: string;       // 조달요청번호
  prcrmntReqNm: string;       // 조달요청명
  dminsttNm: string;          // 수요기관명
  ntceInsttNm?: string;       // 공고기관명
  prdctClsfcNoNm?: string;    // 품목분류
  indstrytyCdNm?: string;     // 업종코드명
  prsmptAmt?: string;         // 추정금액
  prcrmntReqDt?: string;      // 조달요청일시
  dlvrDueDt?: string;         // 납품기한
  dtldBidPlcNm?: string;      // 지역
  reqSttusNm?: string;        // 요청상태명
  spcfctnDscrtn?: string;     // 규격설명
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
