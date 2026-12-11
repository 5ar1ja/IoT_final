import { useMemo, useState } from "react";
import type { MeasurementListItem } from "../types/api";
import { BP_CATEGORIES, classifyBloodPressure, formatShortDateTime } from "../utils/medical";

interface BPChartProps {
  measurements: MeasurementListItem[];
  onSelectMeasurement?: (id: number) => void;
}

export function BPChart({ measurements, onSelectMeasurement }: BPChartProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const ordered = useMemo(
    () =>
      [...measurements]
        .sort((a, b) => new Date(a.measured_at).getTime() - new Date(b.measured_at).getTime())
        .slice(-30),
    [measurements],
  );

  if (ordered.length === 0) {
    return (
      <div className="empty-state">
        <p>Добавьте хотя бы один замер, чтобы увидеть график динамики давления и пульса.</p>
      </div>
    );
  }

  const width = 760;
  const height = 270;
  const pad = { top: 20, right: 20, bottom: 38, left: 42 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const allValues = ordered.flatMap((m) => [m.sys, m.dia, m.pulse]);
  const minVal = Math.max(30, Math.floor((Math.min(...allValues) - 10) / 10) * 10);
  const maxVal = Math.min(260, Math.ceil((Math.max(...allValues, 140) + 10) / 10) * 10);
  const range = Math.max(40, maxVal - minVal);

  const getX = (idx: number) =>
    ordered.length === 1 ? pad.left + plotW / 2 : pad.left + (idx / (ordered.length - 1)) * plotW;

  const getY = (val: number) => pad.top + ((maxVal - val) / range) * plotH;

  const buildPath = (getter: (m: MeasurementListItem) => number) =>
    ordered
      .map((m, i) => `${i === 0 ? "M" : "L"} ${getX(i).toFixed(1)} ${getY(getter(m)).toFixed(1)}`)
      .join(" ");

  const sysPath = buildPath((m) => m.sys);
  const diaPath = buildPath((m) => m.dia);
  const pulsePath = buildPath((m) => m.pulse);

  const yTicks: number[] = [];
  const step = range > 120 ? 30 : 20;
  for (let v = Math.ceil(minVal / step) * step; v <= maxVal; v += step) {
    yTicks.push(v);
  }

  const hovered = hoveredIndex !== null ? ordered[hoveredIndex] : null;
  const hoveredLeftPct =
    hoveredIndex !== null ? Math.min(78, Math.max(4, (getX(hoveredIndex) / width) * 100)) : 0;

  return (
    <div className="chart-container">
      <div className="chart-legend" style={{ marginBottom: 10 }}>
        <span className="legend-item">
          <span className="legend-dot" style={{ background: "var(--sys-color)" }} />
          SYS (верхнее)
        </span>
        <span className="legend-item">
          <span className="legend-dot" style={{ background: "var(--dia-color)" }} />
          DIA (нижнее)
        </span>
        <span className="legend-item">
          <span className="legend-dot" style={{ background: "var(--pulse-color)" }} />
          Пульс (уд/мин)
        </span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        style={{ width: "100%", height: "auto", display: "block", overflow: "visible" }}
        onMouseLeave={() => setHoveredIndex(null)}
      >
        {/* Полоса ориентира повышенного давления (120-140) */}
        {140 >= minVal && 120 <= maxVal && (
          <rect
            x={pad.left}
            y={getY(Math.min(maxVal, 140))}
            width={plotW}
            height={Math.max(0, getY(Math.max(minVal, 120)) - getY(Math.min(maxVal, 140)))}
            fill="rgba(234, 179, 8, 0.08)"
          />
        )}

        {/* Сетка Y */}
        {yTicks.map((tick) => {
          const y = getY(tick);
          return (
            <g key={tick}>
              <line
                x1={pad.left}
                x2={width - pad.right}
                y1={y}
                y2={y}
                stroke="#e2e8f0"
                strokeDasharray="3 3"
              />
              <text
                x={pad.left - 8}
                y={y + 4}
                textAnchor="end"
                fontSize="11"
                fill="#64748b"
              >
                {tick}
              </text>
            </g>
          );
        })}

        {/* Вертикальные соединительные линии SYS-DIA */}
        {ordered.map((m, i) => (
          <line
            key={`bar-${m.id}`}
            x1={getX(i)}
            x2={getX(i)}
            y1={getY(m.sys)}
            y2={getY(m.dia)}
            stroke={hoveredIndex === i ? "#94a3b8" : "#cbd5e1"}
            strokeWidth={hoveredIndex === i ? 3 : 2}
          />
        ))}

        {/* Линии */}
        {ordered.length > 1 && (
          <>
            <path d={pulsePath} fill="none" stroke="var(--pulse-color)" strokeWidth="2" strokeDasharray="5 4" />
            <path d={diaPath} fill="none" stroke="var(--dia-color)" strokeWidth="2.5" />
            <path d={sysPath} fill="none" stroke="var(--sys-color)" strokeWidth="2.5" />
          </>
        )}

        {/* Точки и метки времени */}
        {ordered.map((m, i) => {
          const x = getX(i);
          const showXLabel =
            ordered.length <= 7 || i === 0 || i === ordered.length - 1 || i % Math.ceil(ordered.length / 6) === 0;
          return (
            <g key={m.id}>
              {showXLabel && (
                <text
                  x={x}
                  y={height - 10}
                  textAnchor="middle"
                  fontSize="10.5"
                  fill="#64748b"
                >
                  {formatShortDateTime(m.measured_at)}
                </text>
              )}

              <circle cx={x} cy={getY(m.pulse)} r={3.5} fill="var(--pulse-color)" />
              <circle cx={x} cy={getY(m.dia)} r={4.5} fill="var(--dia-color)" stroke="#fff" strokeWidth="1.5" />
              <circle cx={x} cy={getY(m.sys)} r={4.5} fill="var(--sys-color)" stroke="#fff" strokeWidth="1.5" />

              {/* Невидимая широкая зона наведения/клика */}
              <rect
                x={x - 14}
                y={pad.top}
                width={28}
                height={plotH}
                fill="transparent"
                style={{ cursor: onSelectMeasurement ? "pointer" : "default" }}
                onMouseEnter={() => setHoveredIndex(i)}
                onClick={() => onSelectMeasurement?.(m.id)}
              />
            </g>
          );
        })}
      </svg>

      {hovered && (
        <div className="chart-tooltip" style={{ left: `${hoveredLeftPct}%`, top: 32 }}>
          <div style={{ fontWeight: 700, marginBottom: 4 }}>
            {formatShortDateTime(hovered.measured_at)}
          </div>
          <div>
            Давление: <strong>{hovered.sys}/{hovered.dia}</strong> мм рт. ст.
          </div>
          <div>
            Пульс: <strong>{hovered.pulse}</strong> уд/мин
          </div>
          <div style={{ color: "#94a3b8", marginTop: 2 }}>
            {BP_CATEGORIES[classifyBloodPressure(hovered.sys, hovered.dia)].label}
          </div>
        </div>
      )}
    </div>
  );
}
