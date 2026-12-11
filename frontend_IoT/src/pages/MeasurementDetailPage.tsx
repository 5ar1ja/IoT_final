import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  Brain,
  Cpu,
  RefreshCw,
  Save,
  Trash2,
} from "lucide-react";
import { getMeasurementAIAnalysis, runMeasurementAIAnalysis } from "../api/ai";
import { ApiError } from "../api/client";
import {
  deleteMeasurement,
  getMeasurement,
  updateMeasurement,
} from "../api/measurements";
import { ArrhythmiaBadge, BPBadge } from "../components/BPBadge";
import { OscillationWaveChart, PpiChart } from "../components/TelemetryCharts";
import type { AIAnalysis, Arm, Condition, MeasurementDetail } from "../types/api";
import {
  ARM_LABELS,
  COMMON_SYMPTOMS,
  CONDITION_LABELS,
  formatDateTime,
} from "../utils/medical";

interface MeasurementDetailPageProps {
  onUpdated: (item: MeasurementDetail) => void;
  onDeleted: (id: number) => void;
}

export function MeasurementDetailPage({ onUpdated, onDeleted }: MeasurementDetailPageProps) {
  const { id } = useParams();
  const navigate = useNavigate();
  const measurementId = Number(id);

  const [measurement, setMeasurement] = useState<MeasurementDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Редактирование метаданных замера
  const [arm, setArm] = useState<Arm>("left");
  const [condition, setCondition] = useState<Condition>("rest");
  const [arrhythmiaFlag, setArrhythmiaFlag] = useState(false);
  const [symptoms, setSymptoms] = useState<string[]>([]);
  const [notes, setNotes] = useState("");
  const [savingMeta, setSavingMeta] = useState(false);
  const [metaSavedMsg, setMetaSavedMsg] = useState<string | null>(null);

  // AI-анализ DeepSeek
  const [analysis, setAnalysis] = useState<AIAnalysis | null>(null);
  const [aiLoading, setAiLoading] = useState(true);
  const [aiRunning, setAiRunning] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  useEffect(() => {
    if (!Number.isInteger(measurementId) || measurementId <= 0) {
      setError("Некорректный идентификатор замера.");
      setLoading(false);
      setAiLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setAiLoading(true);
    setError(null);
    setAiError(null);

    getMeasurement(measurementId)
      .then((data) => {
        if (!active) return;
        setMeasurement(data);
        setArm(data.arm);
        setCondition(data.condition);
        setArrhythmiaFlag(data.arrhythmia_flag);
        setSymptoms(data.symptoms || []);
        setNotes(data.notes || "");
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof ApiError ? err.message : "Замер не найден.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    getMeasurementAIAnalysis(measurementId)
      .then((data) => {
        if (active) setAnalysis(data);
      })
      .catch((err) => {
        if (!active) return;
        // 404 означает, что анализ для этого замера ещё не запускался
        if (err instanceof ApiError && err.status === 404) {
          setAnalysis(null);
        } else {
          setAiError(err instanceof ApiError ? err.message : "Ошибка загрузки AI-анализа.");
        }
      })
      .finally(() => {
        if (active) setAiLoading(false);
      });

    return () => {
      active = false;
    };
  }, [measurementId]);

  const toggleSymptom = (sym: string) => {
    setSymptoms((prev) =>
      prev.includes(sym) ? prev.filter((item) => item !== sym) : [...prev, sym],
    );
  };

  const handleSaveMeta = async (e: FormEvent) => {
    e.preventDefault();
    if (!measurement) return;
    setSavingMeta(true);
    setMetaSavedMsg(null);
    setError(null);
    try {
      const updated = await updateMeasurement(measurement.id, {
        arm,
        condition,
        arrhythmia_flag: arrhythmiaFlag,
        symptoms,
        notes: notes.trim(),
      });
      setMeasurement(updated);
      onUpdated(updated);
      setMetaSavedMsg("Данные замера обновлены.");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Не удалось обновить замер.");
    } finally {
      setSavingMeta(false);
    }
  };

  const handleRunAI = async () => {
    if (!measurement) return;
    setAiRunning(true);
    setAiError(null);
    try {
      const result = await runMeasurementAIAnalysis(measurement.id);
      setAnalysis(result);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.data && typeof err.data === "object" && "status" in err.data) {
          setAnalysis(err.data as AIAnalysis);
        }
        setAiError(
          err.status === 502
            ? "Сервер вернул 502: не удалось получить ответ от DeepSeek API (проверьте DEEPSEEK_API_KEY на бэкенде)."
            : err.message,
        );
      } else {
        setAiError("Ошибка запуска AI-анализа.");
      }
    } finally {
      setAiRunning(false);
    }
  };

  const handleDelete = async () => {
    if (!measurement) return;
    if (!window.confirm(`Удалить замер #${measurement.id}?`)) return;
    try {
      await deleteMeasurement(measurement.id);
      onDeleted(measurement.id);
      navigate("/measurements");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Не удалось удалить замер.");
    }
  };

  if (loading) {
    return (
      <div className="card" style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <div className="spinner" />
        <span>Загрузка деталей замера...</span>
      </div>
    );
  }

  if (!measurement) {
    return (
      <div className="card">
        <div className="alert alert-error" style={{ marginBottom: 14 }}>
          {error || "Замер не найден."}
        </div>
        <Link to="/measurements" className="btn btn-secondary btn-sm">
          <ArrowLeft size={15} /> К истории замеров
        </Link>
      </div>
    );
  }

  return (
    <>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <Link to="/measurements" className="btn btn-secondary btn-sm">
          <ArrowLeft size={15} /> Назад к истории
        </Link>
        <button type="button" className="btn btn-danger btn-sm" onClick={handleDelete}>
          <Trash2 size={15} /> Удалить замер #{measurement.id}
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <section className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-top">Артериальное давление</div>
          <div className="kpi-value">
            <span style={{ color: "var(--sys-color)" }}>{measurement.sys}</span>
            <span>/</span>
            <span style={{ color: "var(--dia-color)" }}>{measurement.dia}</span>
            <span className="kpi-unit">мм рт. ст.</span>
          </div>
          <div className="kpi-meta">
            <BPBadge sys={measurement.sys} dia={measurement.dia} />
            {measurement.arrhythmia_flag && <ArrhythmiaBadge />}
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">Пульс</div>
          <div className="kpi-value">
            <span style={{ color: "var(--pulse-color)" }}>{measurement.pulse}</span>
            <span className="kpi-unit">уд/мин</span>
          </div>
          <div className="kpi-meta">Замер #{measurement.id}</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">MAP и пульсовое давление</div>
          <div className="kpi-value">
            <span>{measurement.map_pressure ?? "—"}</span>
            <span className="kpi-unit">MAP</span>
          </div>
          <div className="kpi-meta">
            Пульсовое давление (SYS−DIA): <strong>{measurement.pulse_pressure} мм рт. ст.</strong>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">Время измерения</div>
          <div style={{ fontSize: 18, fontWeight: 700 }}>
            {formatDateTime(measurement.measured_at)}
          </div>
          <div className="kpi-meta">
            Сохранено: {formatDateTime(measurement.created_at)}
          </div>
        </div>
      </section>

      <div className="detail-grid">
        {/* Блок AI-анализа */}
        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">
                <Brain size={18} color="var(--primary)" />
                Кардиологический AI-анализ (DeepSeek)
              </h2>
              <p className="card-subtitle">
                Оценка замера с учётом биометрии, симптомов и последних 5 измерений
              </p>
            </div>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={aiRunning}
              onClick={handleRunAI}
            >
              <RefreshCw size={15} className={aiRunning ? "spin" : ""} />
              {aiRunning
                ? "Анализ..."
                : analysis
                  ? "Перезапустить анализ"
                  : "Запустить AI-анализ"}
            </button>
          </div>

          {aiError && (
            <div className="alert alert-error" style={{ marginBottom: 14 }}>
              {aiError}
            </div>
          )}

          {aiLoading ? (
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div className="spinner" />
              <span>Проверка готового анализа...</span>
            </div>
          ) : analysis ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                <BPBadge category={analysis.bp_category} />
                <span className="badge badge-neutral">Статус: {analysis.status}</span>
                {analysis.trend_alert && (
                  <span className="badge badge-danger">
                    <AlertTriangle size={13} />
                    Тренд-алерт: резкое изменение или криз
                  </span>
                )}
              </div>

              {analysis.ai_summary ? (
                <div className="ai-summary-box">{analysis.ai_summary}</div>
              ) : (
                <div className="alert alert-warning">
                  Текстовое заключение отсутствует (статус: {analysis.status}).
                </div>
              )}

              <div className="form-hint">
                Обновлено: {formatDateTime(analysis.updated_at)}
              </div>
            </div>
          ) : (
            <div className="empty-state">
              <p>AI-анализ для этого замера ещё не выполнялся.</p>
              <button
                type="button"
                className="btn btn-primary"
                disabled={aiRunning}
                onClick={handleRunAI}
              >
                <Brain size={16} />
                {aiRunning ? "Выполняется запрос к DeepSeek..." : "Запустить AI-анализ"}
              </button>
            </div>
          )}
        </section>

        {/* Редактирование контекста и заметок */}
        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Контекст и заметки</h2>
              <p className="card-subtitle">PATCH /api/measurements/{measurement.id}/</p>
            </div>
          </div>

          {metaSavedMsg && (
            <div className="alert alert-success" style={{ marginBottom: 12 }}>
              {metaSavedMsg}
            </div>
          )}

          <form onSubmit={handleSaveMeta} className="form-grid">
            <div className="form-field">
              <label className="form-label" htmlFor="edit-arm">
                Рука
              </label>
              <select
                id="edit-arm"
                className="form-select"
                value={arm}
                onChange={(e) => setArm(e.target.value as Arm)}
              >
                {(Object.keys(ARM_LABELS) as Arm[]).map((key) => (
                  <option key={key} value={key}>
                    {ARM_LABELS[key]}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="edit-condition">
                Контекст
              </label>
              <select
                id="edit-condition"
                className="form-select"
                value={condition}
                onChange={(e) => setCondition(e.target.value as Condition)}
              >
                {(Object.keys(CONDITION_LABELS) as Condition[]).map((key) => (
                  <option key={key} value={key}>
                    {CONDITION_LABELS[key]}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field full">
              <span className="form-label">Симптомы</span>
              <div className="chips-wrap">
                {COMMON_SYMPTOMS.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    className={`chip ${symptoms.includes(s.id) ? "selected" : ""}`}
                    onClick={() => toggleSymptom(s.id)}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="form-field full">
              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={arrhythmiaFlag}
                  onChange={(e) => setArrhythmiaFlag(e.target.checked)}
                />
                Признак аритмии
              </label>
            </div>

            <div className="form-field full">
              <label className="form-label" htmlFor="edit-notes">
                Заметки
              </label>
              <textarea
                id="edit-notes"
                rows={3}
                className="form-textarea"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Добавьте комментарий к замеру..."
              />
            </div>

            <div className="form-field full" style={{ alignItems: "flex-end" }}>
              <button type="submit" className="btn btn-primary btn-sm" disabled={savingMeta}>
                <Save size={15} />
                {savingMeta ? "Сохранение..." : "Сохранить изменения"}
              </button>
            </div>
          </form>
        </section>
      </div>

      {/* Сырые графики телеметрии ESP8266 */}
      <div className="two-col-grid">
        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">
                <Cpu size={18} color="var(--primary)" />
                Осциллометрическая волна (oscillation_wave)
              </h2>
              <p className="card-subtitle">Сырой сигнал манжеты с датчика ESP8266</p>
            </div>
          </div>
          <OscillationWaveChart wave={measurement.oscillation_wave || []} />
        </section>

        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">
                <Cpu size={18} color="var(--pulse-color)" />
                Интервалы пульса PPI (ppi_ms)
              </h2>
              <p className="card-subtitle">Длительность межпульсовых интервалов в миллисекундах</p>
            </div>
          </div>
          <PpiChart ppiMs={measurement.ppi_ms || []} />
        </section>
      </div>
    </>
  );
}
