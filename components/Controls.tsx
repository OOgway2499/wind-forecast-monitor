"use client";

interface Props {
  startTime: string;
  endTime: string;
  horizon: number;
  onStartChange: (v: string) => void;
  onEndChange: (v: string) => void;
  onHorizonChange: (v: number) => void;
  onFetch: () => void;
  loading: boolean;
}

export default function Controls({
  startTime,
  endTime,
  horizon,
  onStartChange,
  onEndChange,
  onHorizonChange,
  onFetch,
  loading,
}: Props) {
  return (
    <div
      style={{
        background: "var(--bg-surface)",
        border: "1px solid var(--border)",
        borderRadius: 12,
        padding: "20px 24px",
        display: "flex",
        flexWrap: "wrap",
        gap: 20,
        alignItems: "flex-end",
      }}
    >
      {/* Start Time */}
      <FieldGroup label="START TIME">
        <DateInput value={startTime} onChange={onStartChange} />
      </FieldGroup>

      {/* Arrow */}
      <div
        style={{
          color: "var(--text-muted)",
          paddingBottom: 10,
          fontSize: 16,
          display: "flex",
          alignItems: "center",
        }}
      >
        →
      </div>

      {/* End Time */}
      <FieldGroup label="END TIME">
        <DateInput value={endTime} onChange={onEndChange} />
      </FieldGroup>

      {/* Divider */}
      <div
        style={{
          width: 1,
          background: "var(--border)",
          alignSelf: "stretch",
          marginInline: 4,
        }}
      />

      {/* Horizon Slider */}
      <FieldGroup label={`FORECAST HORIZON`}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <input
            type="range"
            min={0}
            max={48}
            step={1}
            value={horizon}
            onChange={(e) => onHorizonChange(Number(e.target.value))}
            style={{ width: 140, cursor: "pointer" }}
          />
          <span
            style={{
              fontFamily: "Space Mono, monospace",
              fontSize: 16,
              fontWeight: 700,
              color: "var(--blue)",
              minWidth: 52,
            }}
          >
            {horizon}h
          </span>
        </div>
      </FieldGroup>

      {/* Fetch Button */}
      <button
        onClick={onFetch}
        disabled={loading}
        style={{
          background: loading ? "var(--bg-elevated)" : "var(--blue)",
          color: loading ? "var(--text-muted)" : "#000",
          border: "none",
          borderRadius: 8,
          padding: "10px 22px",
          fontFamily: "Space Mono, monospace",
          fontSize: 12,
          fontWeight: 700,
          letterSpacing: "0.08em",
          cursor: loading ? "not-allowed" : "pointer",
          transition: "all 0.2s ease",
          alignSelf: "flex-end",
          whiteSpace: "nowrap",
        }}
      >
        {loading ? "LOADING..." : "FETCH DATA"}
      </button>
    </div>
  );
}

function FieldGroup({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <label
        style={{
          fontSize: 9,
          fontFamily: "Space Mono, monospace",
          color: "var(--text-muted)",
          letterSpacing: "0.12em",
        }}
      >
        {label}
      </label>
      {children}
    </div>
  );
}

function DateInput({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <input
      type="datetime-local"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      style={{
        background: "var(--bg-elevated)",
        border: "1px solid var(--border-bright)",
        borderRadius: 8,
        padding: "9px 12px",
        color: "var(--text-primary)",
        fontFamily: "Space Mono, monospace",
        fontSize: 13,
        outline: "none",
        transition: "border-color 0.2s",
        cursor: "pointer",
      }}
      onFocus={(e) =>
        (e.target.style.borderColor = "var(--blue)")
      }
      onBlur={(e) =>
        (e.target.style.borderColor = "var(--border-bright)")
      }
    />
  );
}
