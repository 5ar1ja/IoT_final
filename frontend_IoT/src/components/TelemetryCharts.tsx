import { useState } from "react";
import { summarizePpi } from "../utils/medical";

interface OscillationWaveChartProps {
  wave: number[];
}

export function OscillationWaveChart({ wave }: OscillationWaveChartProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  if (!wave.length) {
    return (
      <div className="empty-state">
        <p>Сырая осциллометрическая волна (oscillation_wave) не передана с устройства.</p>
      </div>
    );
  }

  const width = 620;
  const height = 210;
  const pad = { top: 16, right: 16, bottom: 28, left: 42 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const minVal = Math.min(...wave);
  const maxVal = Math.max(...wave);
  const span = Math.max(1, maxVal - minVal);

  const getX = (i: number) =>
    wave.length === 1 ? pad.left + plotW / 2 : pad.left + (i / (wave.length - 1)) * plotW;
  const getY = (v: number) => pad.top + ((maxVal - v) / span) * plotH;

  const path = wave
    .map((v, i) => `${i === 0 ? "M" : "L"} ${getX(i).toFixed(1)} ${getY(v).toFixed(1)}`)
    .join(" ");

  const zeroY = minVal < 0 && maxVal > 0 ? getY(0) : null;

  return (
    <div className="chart-container">
      <div className="kpi-meta" style={{ marginBottom: 10 }}>
        <span>Отсчётов: <strong>{wave.length}</strong></span>
        <span>Мин: <strong>{minVal.toFixed(2)}</strong></span>
        <span>Макс: <strong>{maxVal.toFixed(2)}</strong></span>
        {hoverIdx !== null && (
          <span>
            Точка #{hoverIdx + 1}: <strong>{wave[hoverIdx]}</strong>
          </span>
        )}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        style={{ width: "100%", height: "auto", display: "block" }}
        onMouseLeave={() => setHoverIdx(null)}
      >
        {zeroY !== null && (
          <line
            x1={pad.left}
            x2={width - pad.right}
            y1={zeroY}
            y2={zeroY}
            stroke="#cbd5e1"
            strokeDasharray="4 4"
          />
        )}

        <text x={pad.left - 6} y={pad.top + 8} textAnchor="end" fontSize="10.5" fill="#64748b">
          {maxVal.toFixed(1)}
        </text>
        <text x={pad.left - 6} y={height - pad.bottom} textAnchor="end" fontSize="10.5" fill="#64748b">
          {minVal.toFixed(1)}
        </text>

        <path d={path} fill="none" stroke="var(--wave-color)" strokeWidth="2" />

        {hoverIdx !== null && (
          <circle
            cx={getX(hoverIdx)}
            cy={getY(wave[hoverIdx])}
            r={4}
            fill="var(--wave-color)"
            stroke="#fff"
            strokeWidth="1.5"
          />
        )}

        {wave.map((_, i) => (
          <rect
            key={i}
            x={getX(i) - plotW / Math.max(wave.length * 2, 1)}
            y={pad.top}
            width={Math.max(4, plotW / wave.length)}
            height={plotH}
            fill="transparent"
            onMouseEnter={() => setHoverIdx(i)}
          />
        ))}
      </svg>
    </div>
  );
}

interface PpiChartProps {
  ppiMs: number[];
}

export function PpiChart({ ppiMs }: PpiChartProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const summary = summarizePpi(ppiMs);

  if (!summary) {
    return (
      <div className="empty-state">
        <p>Интервалы пульса (ppi_ms) отсутствуют для этого замера.</p>
      </div>
    );
  }

  const width = 620;
  const height = 210;
  const pad = { top: 16, right: 16, bottom: 28, left: 46 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const minY = Math.max(100, summary.minMs - 40);
  const maxY = summary.maxMs + 40;
  const span = Math.max(50, maxY - minY);

  const barW = Math.max(4, Math.min(24, plotW / ppiMs.length - 4));
  const getX = (i: number) => pad.left + ((i + 0.5) / ppiMs.length) * plotW;
  const getY = (v: number) => pad.top + ((maxY - v) / span) * plotH;

  return (
    <div className="chart-container">
      <div className="kpi-meta" style={{ marginBottom: 10 }}>
        <span>Ударов: <strong>{summary.beatsCount}</strong></span>
        <span>Мин/Макс: <strong>{summary.minMs}–{summary.maxMs} мс</strong></span>
        <span>Среднее: <strong>{summary.avgMs} мс</strong></span>
        <span>Разброс: <strong>{summary.spreadMs} мс</strong></span>
        {hoverIdx !== null && (
          <span>
            Удар #{hoverIdx + 1}: <strong>{ppiMs[hoverIdx]} мс</strong>
          </span>
        )}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        style={{ width: "100%", height: "auto", display: "block" }}
        onMouseLeave={() => setHoverIdx(null)}
      >
        {/* Средняя линия */}
        <line
          x1={pad.left}
          x2={width - pad.right}
          y1={getY(summary.avgMs)}
          y2={getY(summary.avgMs)}
          stroke="#0d9488"
          strokeDasharray="4 4"
        />

        <text x={pad.left - 6} y={pad.top + 8} textAnchor="end" fontSize="10.5" fill="#64748b">
          {maxY}
        </text>
        <text x={pad.left - 6} y={height - pad.bottom} textAnchor="end" fontSize="10.5" fill="#64748b">
          {minY}
        </text>

        {ppiMs.map((val, i) => {
          const x = getX(i) - barW / 2;
          const y = getY(val);
          const barH = Math.max(2, pad.top + plotH - y);
          const isOutlier = Math.abs(val - summary.avgMs) > 120;
          return (
            <rect
              key={i}
              x={x}
              y={y}
              width={barW}
              height={barH}
              rx={3}
              fill={
                hoverIdx === i
                  ? "#0284c7"
                  : isOutlier
                    ? "#e11d48"
                    : "#38bdf8"
              }
              onMouseEnter={() => setHoverIdx(i)}
            />
          );
        })}
      </svg>
    </div>
  );
}
