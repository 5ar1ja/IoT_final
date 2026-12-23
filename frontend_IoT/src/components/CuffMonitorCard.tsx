import { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Gauge, Play, Power, Square, Wifi } from "lucide-react";

type CuffStatus = "ok" | "measuring" | "loose_or_leak" | "too_tight" | "bad_position";

interface LiveDeviceState {
  recording: boolean;
  current_pressure: number;
  peak_pressure?: number;
  compression_pct?: number;
  cuff_status?: CuffStatus;
  cuff_hint?: string;
  pressure_curve?: number[];
  status?: string;
}

const DEFAULT_DEVICE_IP = "192.168.137.50";

export function CuffMonitorCard() {
  const [deviceIp, setDeviceIp] = useState(
    () => {
      const saved = localStorage.getItem("esp_device_ip");
      if (!saved || saved === "192.168.137.29") return DEFAULT_DEVICE_IP;
      return saved;
    }
  );
  const [connected, setConnected] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [demoSimActive, setDemoSimActive] = useState(false);
  const [live, setLive] = useState<LiveDeviceState>({
    recording: false,
    current_pressure: 0,
    peak_pressure: 0,
    compression_pct: 0,
    cuff_status: "ok",
    cuff_hint: "Манжета надета правильно. Ожидание замера.",
    pressure_curve: [],
  });

  useEffect(() => {
    localStorage.setItem("esp_device_ip", deviceIp);
  }, [deviceIp]);

  // Опрос ESP8266 по локальной сети (когда не включена демо-симуляция)
  useEffect(() => {
    if (demoSimActive || !deviceIp.trim()) return;
    let active = true;

    const poll = async () => {
      try {
        const res = await fetch(`http://${deviceIp.trim()}/status`, {
          signal: AbortSignal.timeout(1200),
        });
        if (!res.ok) throw new Error("HTTP error");
        const data: LiveDeviceState = await res.json();
        if (active) {
          setConnected(true);
          setLive(data);
        }
      } catch {
        if (active) setConnected(false);
      }
    };

    poll();
    const timer = setInterval(poll, 700);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [deviceIp, demoSimActive]);

  const sendDeviceCommand = async (endpoint: "/measure/start" | "/measure/stop" | "/measure/demo") => {
    try {
      const res = await fetch(`http://${deviceIp.trim()}${endpoint}`, {
        method: "POST",
        signal: AbortSignal.timeout(endpoint === "/measure/demo" ? 15000 : 3000),
      });
      if (res.ok) {
        const data: LiveDeviceState = await res.json();
        setConnected(true);
        setLive(data);
      }
    } catch {
      setConnected(false);
    }
  };

  // Демо-симуляция прогрессии сжатия для презентации без подключённой платы
  const runDemoCompression = (simulateError = false) => {
    setDemoSimActive(true);
    let step = 0;
    const curve: number[] = [];
    const timer = setInterval(() => {
      step++;
      let p = 0;
      if (simulateError) {
        p = step < 12 ? step * 3.5 : Math.max(0, 42 - (step - 12) * 5);
      } else {
        p = step <= 14 ? step * 12.5 : Math.max(30, 175 - (step - 14) * 6.5);
      }
      curve.push(Number(p.toFixed(1)));
      const pct = Math.min(100, Math.round((p / 180) * 100));
      setLive({
        recording: step < 32,
        current_pressure: Number(p.toFixed(1)),
        peak_pressure: Math.max(...curve),
        compression_pct: pct,
        cuff_status:
          step < 32
            ? "measuring"
            : simulateError
            ? "bad_position"
            : "ok",
        cuff_hint:
          step < 32
            ? "Идёт накачка и снятие пульсовой волны..."
            : simulateError
            ? "Манжета надета неправильно или слабо! Поправьте манжету на 2–3 см выше локтя и положите руку на уровень сердца."
            : "Манжета надета правильно, сила сжатия в норме.",
        pressure_curve: [...curve],
      });
      if (step >= 32) {
        clearInterval(timer);
        setTimeout(() => setDemoSimActive(false), 4000);
      }
    }, 180);
  };

  const pct = live.compression_pct ?? Math.min(100, Math.round((live.current_pressure / 180) * 100));
  const isError =
    live.cuff_status === "loose_or_leak" ||
    live.cuff_status === "too_tight" ||
    live.cuff_status === "bad_position";

  const curve = live.pressure_curve && live.pressure_curve.length > 1 ? live.pressure_curve : [0, 0];
  const maxY = Math.max(180, ...curve);
  const pointsAttr = curve
    .map((v, i) => {
      const x = (i / Math.max(1, curve.length - 1)) * 340;
      const y = 96 - (v / maxY) * 84;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <section className="card" style={{ marginBottom: 20 }}>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
          marginBottom: 14,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Gauge size={20} color="var(--sys-color)" />
          <div>
            <h3 style={{ margin: 0, fontSize: 16 }}>Сила сжатия манжеты и положение руки</h3>
            <div style={{ fontSize: 12, color: "var(--text-muted)", display: "flex", alignItems: "center", gap: 6 }}>
              <Wifi size={13} color={connected ? "#22c55e" : "#94a3b8"} />
              <span>{connected ? `ESP8266 онлайн (${deviceIp})` : "ESP8266 не в сети (можно проверить демо)"}</span>
            </div>
          </div>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
          <input
            type="text"
            value={deviceIp}
            onChange={(e) => setDeviceIp(e.target.value)}
            placeholder="IP NodeMCU"
            style={{ width: 135, padding: "6px 10px", fontSize: 13 }}
          />
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => sendDeviceCommand("/measure/start")}
          >
            <Power size={14} /> Включить тонометр (Реле)
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => sendDeviceCommand("/measure/stop")}
          >
            <Square size={14} /> Стоп
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => sendDeviceCommand("/measure/demo")}
          >
            <Wifi size={14} /> Тест сети (NodeMCU → Django + AI)
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => runDemoCompression(false)}>
            <Play size={14} /> Демо сжатия
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => runDemoCompression(true)}>
            <AlertTriangle size={14} /> Тест ошибки манжеты
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowGuide((v) => !v)}>
            {showGuide ? "Скрыть схему руки" : "Как надеть манжету"}
          </button>
        </div>
      </div>

      {/* Прогресс-бар силы сжатия */}
      <div style={{ marginBottom: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 6 }}>
          <span>
            Текущее сжатие: <b>{live.current_pressure} мм рт. ст.</b> ({pct}%)
          </span>
          <span style={{ color: "var(--text-muted)" }}>
            Пик: <b>{live.peak_pressure ?? 0} мм рт. ст.</b>
          </span>
        </div>
        <div
          style={{
            height: 12,
            borderRadius: 999,
            background: "rgba(148, 163, 184, 0.2)",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              width: `${pct}%`,
              height: "100%",
              transition: "width 0.2s ease",
              background:
                pct > 85 ? "#ef4444" : pct > 50 ? "#22c55e" : "#38bdf8",
            }}
          />
        </div>
      </div>

      {/* График прогрессии сжатия + схема положения манжеты */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: isError || showGuide ? "1.3fr 1fr" : "1fr",
          gap: 16,
          alignItems: "center",
        }}
      >
        <div
          style={{
            background: "rgba(15, 23, 42, 0.04)",
            border: "1px solid var(--border-color)",
            borderRadius: 12,
            padding: 12,
          }}
        >
          <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 6 }}>
            Прогрессия сжатия манжеты во времени (накачка → плавный спуск)
          </div>
          <svg viewBox="0 0 340 105" width="100%" height="110" style={{ display: "block" }}>
            <line x1="0" y1="96" x2="340" y2="96" stroke="#cbd5e1" strokeWidth="1" />
            <line x1="0" y1="50" x2="340" y2="50" stroke="#e2e8f0" strokeDasharray="4 4" strokeWidth="1" />
            <polyline
              fill="none"
              stroke={isError ? "#ef4444" : "#0ea5e9"}
              strokeWidth="2.5"
              points={pointsAttr}
            />
          </svg>
        </div>

        {(isError || showGuide) && (
          <div
            style={{
              border: `1px solid ${isError ? "#ef4444" : "#38bdf8"}`,
              background: isError ? "rgba(239, 68, 68, 0.08)" : "rgba(56, 189, 248, 0.08)",
              borderRadius: 12,
              padding: 12,
              display: "flex",
              gap: 12,
              alignItems: "center",
            }}
          >
            {/* SVG-подсказка правильного положения руки и манжеты */}
            <svg viewBox="0 0 120 110" width="105" height="96" style={{ flexShrink: 0 }}>
              {/* Стол */}
              <line x1="5" y1="92" x2="115" y2="92" stroke="#64748b" strokeWidth="3" />
              {/* Предплечье на столе и плечо */}
              <path d="M 28 18 L 32 76 L 96 76" fill="none" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" />
              {/* Манжета на плече */}
              <rect x="19" y="28" width="22" height="32" rx="4" fill="#0284c7" stroke="#fff" strokeWidth="1.5" />
              {/* Трубка по центру */}
              <path d="M 30 60 L 30 85" fill="none" stroke="#38bdf8" strokeWidth="2.5" />
              {/* Уровень сердца */}
              <text x="58" y="34" fill="#ef4444" fontSize="11" fontWeight="700">♥ Сердце</text>
              <line x1="42" y1="38" x2="105" y2="38" stroke="#ef4444" strokeDasharray="3 3" strokeWidth="1" />
              <text x="52" y="64" fill="#0ea5e9" fontSize="9" fontWeight="600">2–3 см выше</text>
              <text x="52" y="73" fill="#0ea5e9" fontSize="9" fontWeight="600">сгиба локтя</text>
            </svg>

            <div style={{ fontSize: 13 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 700, marginBottom: 4, color: isError ? "#dc2626" : "#0284c7" }}>
                {isError ? <AlertTriangle size={16} /> : <CheckCircle2 size={16} />}
                <span>{isError ? "Измените положение манжеты!" : "Правильное положение"}</span>
              </div>
              <p style={{ margin: 0, lineHeight: 1.4 }}>{live.cuff_hint}</p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
