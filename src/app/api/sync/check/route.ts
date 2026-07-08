import { NextResponse } from "next/server";
import axios from "axios";

export async function GET() {
  const apiKey = process.env.G2B_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ apiKeySet: false, apiKeyValid: false, error: "G2B_API_KEY 미설정" });
  }

  // 실제 G2B API 호출로 키 유효성 검증
  try {
    const now = new Date();
    const end = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}2359`;
    const past = new Date(now);
    past.setDate(past.getDate() - 1);
    const start = `${past.getFullYear()}${String(past.getMonth() + 1).padStart(2, "0")}${String(past.getDate()).padStart(2, "0")}0000`;

    const res = await axios.get(
      "https://apis.data.go.kr/1230000/BidPublicInfoService/getBidPblancListInfoCnstwk",
      {
        params: {
          serviceKey: decodeURIComponent(apiKey),
          type: "json",
          numOfRows: 1,
          pageNo: 1,
          inqryDiv: "1",
          inqryBgnDt: start,
          inqryEndDt: end,
        },
        timeout: 10_000,
        validateStatus: () => true,
      }
    );

    if (res.status === 200 && res.data?.response?.header?.resultCode === "00") {
      return NextResponse.json({ apiKeySet: true, apiKeyValid: true });
    }

    const resultCode = res.data?.response?.header?.resultCode;
    const resultMsg = res.data?.response?.header?.resultMsg;
    const httpStatus = res.status;

    let error = "API 키가 유효하지 않습니다";
    if (resultCode === "30") error = "SERVICE KEY IS NOT REGISTERED (키 미등록)";
    else if (resultCode === "31") error = "DEADLINE HAS EXPIRED (키 만료)";
    else if (resultCode === "22") error = "SERVICE ACCESS DENIED (IP 차단)";
    else if (httpStatus === 500) error = `서버오류(500): API 키가 만료되었거나 등록되지 않은 키입니다 (resultMsg: ${resultMsg || "Unexpected errors"})`;
    else if (resultMsg) error = resultMsg;

    return NextResponse.json({ apiKeySet: true, apiKeyValid: false, error, httpStatus, resultCode });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ apiKeySet: true, apiKeyValid: false, error: `연결 오류: ${msg}` });
  }
}
