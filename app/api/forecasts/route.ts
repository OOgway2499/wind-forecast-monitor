import { NextRequest, NextResponse } from "next/server";
import { format } from "date-fns";
import { applyHorizonFilter, ForecastPoint } from "@/lib/dataProcessing";

const BASE_URL = "https://data.elexon.co.uk/bmrs/api/v1";
const JAN_2025 = new Date("2025-01-01T00:00:00Z");

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const startTime = searchParams.get("startTime");
  const endTime = searchParams.get("endTime");
  const horizon = Number(searchParams.get("horizon") ?? "4");

  if (!startTime || !endTime) {
    return NextResponse.json(
      { error: "startTime and endTime are required" },
      { status: 400 }
    );
  }

  try {
    const startDate = format(
      new Date(Math.max(new Date(startTime).getTime(), JAN_2025.getTime())),
      "yyyy-MM-dd"
    );
    // End date needs extra buffer: forecasts for targets near endTime may have
    // been published horizon hours earlier, so we only need target-time filtering.
    const endDateObj = new Date(endTime);
    endDateObj.setDate(endDateObj.getDate() + 1);
    const endDate = format(endDateObj, "yyyy-MM-dd");

    const url = `${BASE_URL}/datasets/WINDFOR/stream?settlementDateFrom=${startDate}&settlementDateTo=${endDate}`;

    const res = await fetch(url, {
      headers: { Accept: "application/json" },
      next: { revalidate: 300 },
    });

    if (!res.ok) {
      const text = await res.text();
      return NextResponse.json(
        { error: `Elexon API error: ${res.status}`, detail: text },
        { status: res.status }
      );
    }

    const raw: any[] = await res.json();

    const startMs = new Date(startTime).getTime();
    const endMs = new Date(endTime).getTime();

    // Map raw records and compute horizon in hours
    const records: ForecastPoint[] = raw
      .filter((item) => {
        const targetMs = new Date(item.startTime).getTime();
        return targetMs >= startMs && targetMs <= endMs;
      })
      .map((item) => {
        const targetMs = new Date(item.startTime).getTime();
        const publishMs = new Date(item.publishTime).getTime();
        const horizonHours = (targetMs - publishMs) / (1000 * 3600);
        return {
          time: item.startTime,
          publishTime: item.publishTime,
          generation: item.generation ?? item.quantity ?? 0,
          horizon: horizonHours,
        };
      })
      // Keep only 0–48h horizon range
      .filter((r) => r.horizon >= 0 && r.horizon <= 48);

    const result = applyHorizonFilter(records, horizon);

    return NextResponse.json(result);
  } catch (err: any) {
    console.error("Forecasts fetch error:", err);
    return NextResponse.json(
      { error: "Failed to fetch forecasts", detail: err.message },
      { status: 500 }
    );
  }
}
