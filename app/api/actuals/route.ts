import { NextRequest, NextResponse } from "next/server";
import { format } from "date-fns";

const BASE_URL = "https://data.elexon.co.uk/bmrs/api/v1";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const startTime = searchParams.get("startTime");
  const endTime = searchParams.get("endTime");

  if (!startTime || !endTime) {
    return NextResponse.json(
      { error: "startTime and endTime are required" },
      { status: 400 }
    );
  }

  try {
    const startDate = format(new Date(startTime), "yyyy-MM-dd");
    // Add 1 day buffer to endDate to capture last half-hour periods
    const endDateObj = new Date(endTime);
    endDateObj.setDate(endDateObj.getDate() + 1);
    const endDate = format(endDateObj, "yyyy-MM-dd");

    const url = `${BASE_URL}/datasets/FUELHH/stream?settlementDateFrom=${startDate}&settlementDateTo=${endDate}`;

    const res = await fetch(url, {
      headers: { Accept: "application/json" },
      next: { revalidate: 300 }, // cache 5 mins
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

    // Filter WIND only, within requested time range
    const filtered = raw
      .filter((item) => {
        if (item.fuelType !== "WIND") return false;
        const t = new Date(item.startTime ?? item.settlementPeriodStartTime).getTime();
        return t >= startMs && t <= endMs;
      })
      .map((item) => ({
        time: item.startTime ?? item.settlementPeriodStartTime,
        generation: item.generation ?? item.quantity ?? 0,
      }))
      .sort((a, b) => new Date(a.time).getTime() - new Date(b.time).getTime());

    return NextResponse.json(filtered);
  } catch (err: any) {
    console.error("Actuals fetch error:", err);
    return NextResponse.json(
      { error: "Failed to fetch actuals", detail: err.message },
      { status: 500 }
    );
  }
}
