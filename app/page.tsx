"use client";

import { useState, useCallback, useEffect } from "react";
import Controls from "@/components/Controls";
import ForecastChart from "@/components/ForecastChart";
import { ChartPoint, mergeForChart, DataPoint } from "@/lib/dataProcessing";

function getDefaults() {
  const now = new Date();
  const end = new Date(now);
  end.setMinutes(0, 0, 0);
  const start = new Date(end);
  start.setDate(start.getDate() - 1);
  const jan2025 = new Date("2025-01-01T00:00:00Z");
  const effectiveStart = start < jan2025 ? jan2025 : start;
  const toLocal = (d: Date) => {
    const tzOffset = d.getTimezoneOffset() * 60000;
    return new Date(d.getTime() - tzOffset).toISOString().slice(0, 16);
  };
  return { start: toLocal(effectiveStart), end: toLocal(end) };
}

export default function Home() {
  const defaults = getDefaults();
  const [startTime, setStartTime] = useState(defaults.start);
  const [endTime, setEndTime] = useState(defaults.end);
  const [horizon, setHorizon] = useState(4);
  const [chartData, setChartData] = useState<ChartPoint[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastFetched, setLastFetched] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    if (!startTime || !endTime) return;
    setLoading(true);
    setError(null);
    try {
      const startISO = new Date(startTime).toISOString();
      const endISO = new Date(endTime).toISOString();
      const [actualsRes, forecastsRes] = await Promise.all([
        fetch(`/api/actuals?startTime=${encodeURIComponent(startISO)}&endTime=${encodeURIComponent(endISO)}`),
        fetch(`/api/forecasts?startTime=${encodeURIComponent(startISO)}&endTime=${encodeURIComponent(endISO)}&horizon=${horizon}`),
      ]);
      if (!actualsRes.ok || !forecastsRes.ok) {
        const errData = !actualsRes.ok ? await actualsRes.json() : await forecastsRes.json();
        throw new Error(errData.error || "Failed to fetch data");
      }
      const actuals: DataPoint[] = await actualsRes.json();
      const forecasts: DataPoint[] = await forecastsRes.json();
      const merged = mergeForChart(actuals, forecasts);
      setChartData(merged);
      setLastFetched(new Date().toLocaleTimeString("en-GB", { hour12: false }));
      if (merged.length === 0) {
        setError("No data found for this range. Note: data is available from January 2025.");
      }
    } catch (err: any) {
      setError(err.message ?? "An unexpected error occurred");
      setChartData([]);
    } finally {
      setLoading(false);
    }
  }, [startTime, endTime, horizon]);

  useEffect(() => { fetchData(); }, []); // eslint-disable-line

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-base)", padding: "0 0 40px" }}>
      <header style={{ borderBottom: "1px solid var(--border)", padding: "16px 32px", display: "flex", alignItems: "center", justifyContent: "space-between", background: "var(--bg-surface)", flexWrap: "wrap", gap: 12 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <WindIcon />
          <div>
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, letterSpacing: "-0.01em", color: "var(--text-primary)" }}>WindWatch</h1>
            <p style={{ margin: 0, fontSize: 13, fontFamily: "Space Mono, monospace", color: "var(--text-muted)", letterSpacing: "0.06em" }}>UK NATIONAL WIND POWER MONITOR</p>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
          <LegendItem color="var(--green)" label="Actual" dashed={false} />
          <LegendItem color="var(--blue)" label="Forecast" dashed={true} />
          {lastFetched && (
            <span style={{ fontSize: 12, fontFamily: "Space Mono, monospace", color: "var(--text-muted)", display: "flex", alignItems: "center", gap: 6 }}>
              <span className="live-dot" style={{ width: 8, height: 8, borderRadius: "50%", background: "var(--green)", display: "inline-block" }} />
              {lastFetched}
            </span>
          )}
        </div>
      </header>

      <main style={{ width: "100%", padding: "28px 24px", display: "flex", flexDirection: "column", gap: 24 }}>
        <Controls startTime={startTime} endTime={endTime} horizon={horizon} onStartChange={setStartTime} onEndChange={setEndTime} onHorizonChange={setHorizon} onFetch={fetchData} loading={loading} />

        {error && (
          <div style={{ background: "rgba(255, 82, 82, 0.08)", border: "1px solid rgba(255, 82, 82, 0.3)", borderRadius: 8, padding: "12px 16px", color: "#ff7070", fontSize: 13, fontFamily: "Space Mono, monospace", display: "flex", alignItems: "center", gap: 10 }}>
            <span>⚠</span><span>{error}</span>
          </div>
        )}

        <div style={{ background: "var(--bg-surface)", border: "1px solid var(--border)", borderRadius: 12, padding: "24px 24px 16px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20, flexWrap: "wrap", gap: 12 }}>
            <div>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: "var(--text-primary)" }}>Wind Power Generation</h2>
              <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--text-muted)", fontFamily: "Space Mono, monospace" }}>
                Actual vs {horizon}h-ahead forecast · MW
              </p>
            </div>
            {chartData.length > 0 && (
              <div style={{ fontSize: 13, fontFamily: "Space Mono, monospace", color: "var(--text-muted)", textAlign: "right" }}>
                <div>{chartData.filter((d) => d.actual != null).length} actual pts</div>
                <div>{chartData.filter((d) => d.forecast != null).length} forecast pts</div>
              </div>
            )}
          </div>
          <ForecastChart data={chartData} loading={loading} />
        </div>

        <div className="info-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 12 }}>
          <InfoCard title="DATA SOURCE" body="Elexon BMRS API — FUELHH (actuals) and WINDFOR (forecasts). Data from January 2025." />
          <InfoCard title="HORIZON LOGIC" body={`For each target time T, the latest forecast published ≤ T − ${horizon}h is shown. Horizons 0–48h only.`} />
          <InfoCard title="RESOLUTION" body="Settlement periods of 30 minutes. Forecasts may have variable cadence from the Elexon feed." />
        </div>
      </main>
    </div>
  );
}

function WindIcon() {
  return (
    <svg width="32" height="32" viewBox="0 0 32 32" fill="none" style={{ flexShrink: 0 }}>
      <circle cx="16" cy="16" r="16" fill="rgba(64,196,255,0.1)" />
      <path d="M8 13h10a3 3 0 000-6 3 3 0 00-3 3" stroke="var(--blue)" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M6 16h12a3 3 0 010 6 3 3 0 01-3-3" stroke="var(--green)" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M10 19h7a2 2 0 000-4H8" stroke="var(--text-muted)" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function LegendItem({ color, label, dashed }: { color: string; label: string; dashed: boolean }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
      <svg width="28" height="8">
        {dashed ? (
          <line x1="0" y1="4" x2="28" y2="4" stroke={color} strokeWidth="2.5" strokeDasharray="6 3" />
        ) : (
          <line x1="0" y1="4" x2="28" y2="4" stroke={color} strokeWidth="2.5" />
        )}
      </svg>
      <span style={{ fontSize: 14, color: "var(--text-secondary)", fontFamily: "DM Sans, sans-serif", fontWeight: 500 }}>{label}</span>
    </div>
  );
}

function InfoCard({ title, body }: { title: string; body: string }) {
  return (
    <div style={{ background: "var(--bg-surface)", border: "1px solid var(--border)", borderRadius: 8, padding: "14px 16px" }}>
      <p style={{ margin: "0 0 8px", fontSize: 11, fontFamily: "Space Mono, monospace", color: "var(--text-muted)", letterSpacing: "0.12em" }}>{title}</p>
      <p style={{ margin: 0, fontSize: 14, color: "var(--text-secondary)", lineHeight: 1.6 }}>{body}</p>
    </div>
  );
}
