"use client";

import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
} from "recharts";
import { ChartPoint, computeMAE, computeRMSE, computeMedianError, computeP99Error } from "@/lib/dataProcessing";
import { useMemo } from "react";

interface Props {
  data: ChartPoint[];
  loading: boolean;
}

function formatTick(iso: string) {
  const d = new Date(iso);
  const day = d.toLocaleDateString("en-GB", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
  const time = d.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
    hour12: false,
  });
  return `${time}`;
}

function formatTooltipLabel(iso: string) {
  const d = new Date(iso);
  return d.toLocaleString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
    hour12: false,
  }) + " UTC";
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div
      style={{
        background: "var(--bg-elevated)",
        border: "1px solid var(--border-bright)",
        borderRadius: 8,
        padding: "12px 16px",
        fontSize: 14,
        fontFamily: "DM Sans, sans-serif",
        boxShadow: "0 8px 24px rgba(0,0,0,0.4)",
      }}
    >
      <p
        style={{
          color: "var(--text-secondary)",
          margin: "0 0 12px 0",
          fontSize: 13,
          fontFamily: "Space Mono, monospace",
          borderBottom: "1px solid var(--border)",
          paddingBottom: 8,
        }}
      >
        {formatTooltipLabel(label)}
      </p>
      {payload.map((entry: any) => (
        <div
          key={entry.name}
          style={{
            display: "flex",
            justifyContent: "space-between",
            gap: 16,
            marginBottom: 4,
          }}
        >
          <span style={{ color: entry.color, fontWeight: 500 }}>
            {entry.name === "actual" ? "⬤ Actual" : "⬤ Forecast"}
          </span>
          <span
            style={{
              color: "var(--text-primary)",
              fontFamily: "Space Mono, monospace",
              fontWeight: 700,
            }}
          >
            {entry.value != null
              ? `${(entry.value / 1000).toFixed(2)} GW`
              : "—"}
          </span>
        </div>
      ))}
      {payload.length === 2 &&
        payload[0].value != null &&
        payload[1].value != null && (
          <div
            style={{
              marginTop: 6,
              paddingTop: 6,
              borderTop: "1px solid var(--border)",
              color: "var(--text-secondary)",
              fontSize: 13,
            }}
          >
            Error:{" "}
            <span
              style={{
                fontFamily: "Space Mono, monospace",
                color:
                  Math.abs(payload[0].value - payload[1].value) > 1000
                    ? "#ff5252"
                    : "var(--amber)",
              }}
            >
              {((payload[0].value - payload[1].value) / 1000).toFixed(2)} GW
            </span>
          </div>
        )}
    </div>
  );
};

const CustomLegend = ({ payload }: any) => (
  <div
    style={{
      display: "flex",
      gap: 24,
      justifyContent: "center",
      marginTop: 8,
      fontSize: 13,
      fontFamily: "DM Sans, sans-serif",
    }}
  >
    {payload?.map((entry: any) => (
      <div
        key={entry.value}
        style={{ display: "flex", alignItems: "center", gap: 6 }}
      >
        <span
          style={{
            width: 24,
            height: 2,
            background: entry.color,
            display: "inline-block",
            borderRadius: 1,
          }}
        />
        <span style={{ color: "var(--text-secondary)", textTransform: "capitalize" }}>
          {entry.value}
        </span>
      </div>
    ))}
  </div>
);

export default function ForecastChart({ data, loading }: Props) {
  const mae = useMemo(() => computeMAE(data), [data]);
  const rmse = useMemo(() => computeRMSE(data), [data]);
  const medianErr = useMemo(() => computeMedianError(data), [data]);
  const p99Err = useMemo(() => computeP99Error(data), [data]);

  const hasData = data.length > 0;

  // Downsample ticks if too many data points
  const tickInterval = Math.max(1, Math.floor(data.length / 12)) - 1;

  if (loading) {
    return (
      <div
        style={{
          height: 400,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexDirection: "column",
          gap: 12,
          color: "var(--text-muted)",
        }}
      >
        <div
          style={{
            width: 36,
            height: 36,
            border: "2px solid var(--border-bright)",
            borderTopColor: "var(--blue)",
            borderRadius: "50%",
            animation: "spin 0.8s linear infinite",
          }}
        />
        <span style={{ fontFamily: "Space Mono, monospace", fontSize: 12 }}>
          FETCHING DATA...
        </span>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  if (!hasData) {
    return (
      <div
        style={{
          height: 400,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexDirection: "column",
          gap: 8,
          color: "var(--text-muted)",
        }}
      >
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M3 3l18 18M9.5 9.5C8.57 10.42 8 11.65 8 13a4 4 0 008 0 4 4 0 00-1.17-2.83"/>
          <path d="M14.5 9.5A4 4 0 008.5 15.5"/>
          <path d="M12 3v1M12 20v1M3 12h1M20 12h1"/>
        </svg>
        <p style={{ fontFamily: "Space Mono, monospace", fontSize: 12 }}>
          NO DATA FOR SELECTED RANGE
        </p>
        <p style={{ fontSize: 13, color: "var(--text-muted)" }}>
          Try adjusting the date range or horizon slider
        </p>
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      {/* Stats bar */}
      {(mae != null || rmse != null) && (
        <div
          style={{
            display: "flex",
            gap: 16,
            flexWrap: "wrap",
            marginBottom: 20,
            padding: "10px 16px",
            background: "var(--bg-elevated)",
            border: "1px solid var(--border)",
            borderRadius: 8,
          }}
        >
          <StatPill label="DATA POINTS" value={`${data.filter((d) => d.actual != null && d.forecast != null).length}`} color="var(--text-secondary)" />
          {mae != null && (
            <StatPill label="MAE" value={`${(mae / 1000).toFixed(2)} GW`} color="var(--amber)" />
          )}
          {rmse != null && (
            <StatPill label="RMSE" value={`${(rmse / 1000).toFixed(2)} GW`} color="#ff7043" />
          )}
          {medianErr != null && (
            <StatPill label="MEDIAN" value={`${(medianErr / 1000).toFixed(2)} GW`} color="#ab47bc" />
          )}
          {p99Err != null && (
            <StatPill label="P99" value={`${(p99Err / 1000).toFixed(2)} GW`} color="#ef5350" />
          )}
        </div>
      )}

      {/* Chart */}
      <ResponsiveContainer width="100%" height={600}>
        <LineChart
          data={data}
          margin={{ top: 8, right: 16, left: 16, bottom: 0 }}
        >
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="rgba(255, 255, 255, 0.1)"
            vertical={true}
            horizontal={true}
          />
          <XAxis
            dataKey="time"
            tickFormatter={formatTick}
            interval={tickInterval}
            tick={{
              fill: "var(--text-muted)",
              fontSize: 11,
              fontFamily: "Space Mono, monospace",
            }}
            axisLine={{ stroke: "var(--border)" }}
            tickLine={false}
          />
          <YAxis
            tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`}
            tick={{
              fill: "var(--text-muted)",
              fontSize: 13,
              fontFamily: "Space Mono, monospace",
            }}
            axisLine={false}
            tickLine={false}
            width={64}
            label={{ value: 'Generation (GW)', angle: -90, position: 'insideLeft', fill: 'var(--text-secondary)', fontSize: 13, dx: -24, fontFamily: 'DM Sans, sans-serif', fontWeight: 600, letterSpacing: '0.05em' }}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend content={<CustomLegend />} />
          <Line
            type="monotone"
            dataKey="actual"
            stroke="var(--green)"
            strokeWidth={3}
            dot={false}
            activeDot={{ r: 5, fill: "var(--green)", strokeWidth: 0 }}
            connectNulls={false}
          />
          <Line
            type="monotone"
            dataKey="forecast"
            stroke="var(--blue)"
            strokeWidth={2.5}
            strokeDasharray="6 3"
            dot={false}
            activeDot={{ r: 4, fill: "var(--blue)", strokeWidth: 0 }}
            connectNulls={false}
          />
        </LineChart>
      </ResponsiveContainer>

      <p
        style={{
          textAlign: "center",
          fontSize: 11,
          color: "var(--text-muted)",
          marginTop: 4,
          fontFamily: "Space Mono, monospace",
          letterSpacing: "0.05em",
        }}
      >
        TARGET TIME (UTC)
      </p>
    </div>
  );
}

function StatPill({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div style={{
      background: `linear-gradient(90deg, transparent, ${color}10)`,
      border: `1px solid ${color}30`,
      borderRadius: 12,
      padding: "6px 12px",
      display: "flex",
      alignItems: "center",
      gap: 12,
    }}>
      <span style={{ fontSize: 13, fontFamily: "Space Mono, monospace", color: "var(--text-muted)", letterSpacing: "0.05em", fontWeight: 700 }}>
        {label}
      </span>
      <span style={{ fontSize: 16, fontFamily: "Space Mono, monospace", color: "var(--text-primary)", fontWeight: 700 }}>
        {value}
      </span>
    </div>
  );
}
