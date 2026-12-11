import { useState, type FormEvent } from "react";
import { Cpu, X } from "lucide-react";
import { createMeasurement } from "../api/measurements";
import { ApiError } from "../api/client";
import type { Arm, Condition, MeasurementDetail } from "../types/api";
import {
  ARM_LABELS,
  COMMON_SYMPTOMS,
  CONDITION_LABELS,
  calculateMap,
  calculatePulsePressure,
  generateEspTelemetrySample,
  toLocalDateTimeInputValue,
} from "../utils/medical";

interface NewMeasurementModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: (measurement: MeasurementDetail) => void;
}

export function NewMeasurementModal({ open, onClose, onCreated }: NewMeasurementModalProps) {
  const [sys, setSys] = useState("122");
  const [dia, setDia] = useState("78");
  const [pulse, setPulse] = useState("72");
  const [arm, setArm] = useState<Arm>("left");
  const [condition, setCondition] = useState<Condition>("rest");
  const [arrhythmiaFlag, setArrhythmiaFlag] = useState(false);
  const [symptoms, setSymptoms] = useState<string[]>([]);
  const [customSymptom, setCustomSymptom] = useState("");
  const [measuredAt, setMeasuredAt] = useState(() => toLocalDateTimeInputValue());
  const [notes, setNotes] = useState("");
  const [includeDemoTelemetry, setIncludeDemoTelemetry] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) {
    return null;
  }

  const sysNum = Number(sys);
  const diaNum = Number(dia);
  const pulseNum = Number(pulse);
  const validPreview = Number.isFinite(sysNum) && Number.isFinite(diaNum) && sysNum > diaNum;

  const toggleSymptom = (id: string) => {
    setSymptoms((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const addCustomSymptom = () => {
    const trimmed = customSymptom.trim();
    if (!trimmed) return;
    if (!symptoms.includes(trimmed)) {
      setSymptoms((prev) => [...prev, trimmed]);
    }
    setCustomSymptom("");
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!Number.isInteger(sysNum) || sysNum < 40 || sysNum > 300) {
      setError("SYS должно быть целым числом от 40 до 300.");
      return;
    }
    if (!Number.isInteger(diaNum) || diaNum < 20 || diaNum > 200) {
      setError("DIA должно быть целым числом от 20 до 200.");
      return;
    }
    if (sysNum <= diaNum) {
      setError("Систолическое (верхнее) давление должно быть выше диастолического.");
      return;
    }
    if (!Number.isInteger(pulseNum) || pulseNum < 20 || pulseNum > 250) {
      setError("Пульс должен быть целым числом от 20 до 250.");
      return;
    }

    const telemetry = includeDemoTelemetry
      ? generateEspTelemetrySample(pulseNum, arrhythmiaFlag)
      : { ppi_ms: [], oscillation_wave: [] };

    setSubmitting(true);
    try {
      const created = await createMeasurement({
        sys: sysNum,
        dia: diaNum,
        pulse: pulseNum,
        arm,
        condition,
        arrhythmia_flag: arrhythmiaFlag,
        symptoms,
        notes: notes.trim(),
        measured_at: new Date(measuredAt).toISOString(),
        ppi_ms: telemetry.ppi_ms,
        oscillation_wave: telemetry.oscillation_wave,
      });
      onCreated(created);
      onClose();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Не удалось сохранить замер.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2 className="modal-title">Новый замер давления и пульса</h2>
            <p className="card-subtitle">
              Отправка показаний в backend_IoT (ручной ввод или симуляция ESP8266)
            </p>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Закрыть">
            <X size={18} />
          </button>
        </div>

        {error && (
          <div className="alert alert-error" style={{ marginBottom: 14 }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="form-grid">
          <div className="form-field">
            <label className="form-label" htmlFor="sys-input">
              SYS — верхнее (мм рт. ст.)
            </label>
            <input
              id="sys-input"
              type="number"
              min={40}
              max={300}
              required
              className="form-input"
              value={sys}
              onChange={(e) => setSys(e.target.value)}
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="dia-input">
              DIA — нижнее (мм рт. ст.)
            </label>
            <input
              id="dia-input"
              type="number"
              min={20}
              max={200}
              required
              className="form-input"
              value={dia}
              onChange={(e) => setDia(e.target.value)}
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="pulse-input">
              Пульс (уд/мин)
            </label>
            <input
              id="pulse-input"
              type="number"
              min={20}
              max={250}
              required
              className="form-input"
              value={pulse}
              onChange={(e) => setPulse(e.target.value)}
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="measured-at-input">
              Дата и время замера
            </label>
            <input
              id="measured-at-input"
              type="datetime-local"
              required
              className="form-input"
              value={measuredAt}
              onChange={(e) => setMeasuredAt(e.target.value)}
            />
          </div>

          {validPreview && (
            <div className="form-field full">
              <div className="alert alert-info">
                <span>
                  Расчётные показатели: <strong>MAP = {calculateMap(sysNum, diaNum)} мм рт. ст.</strong>{" "}
                  · <strong>Пульсовое давление = {calculatePulsePressure(sysNum, diaNum)} мм рт. ст.</strong>
                </span>
              </div>
            </div>
          )}

          <div className="form-field">
            <label className="form-label" htmlFor="arm-select">
              Рука
            </label>
            <select
              id="arm-select"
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
            <label className="form-label" htmlFor="condition-select">
              Контекст замера
            </label>
            <select
              id="condition-select"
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
              {COMMON_SYMPTOMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`chip ${symptoms.includes(item.id) ? "selected" : ""}`}
                  onClick={() => toggleSymptom(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
              <input
                type="text"
                className="form-input"
                placeholder="Свой симптом (необязательно)"
                value={customSymptom}
                onChange={(e) => setCustomSymptom(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addCustomSymptom();
                  }
                }}
              />
              <button type="button" className="btn btn-secondary btn-sm" onClick={addCustomSymptom}>
                Добавить
              </button>
            </div>
          </div>

          <div className="form-field full">
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={arrhythmiaFlag}
                onChange={(e) => setArrhythmiaFlag(e.target.checked)}
              />
              Зафиксирована аритмия (arrhythmia_flag)
            </label>
          </div>

          <div className="form-field full">
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={includeDemoTelemetry}
                onChange={(e) => setIncludeDemoTelemetry(e.target.checked)}
              />
              <Cpu size={16} color="var(--primary)" />
              Сгенерировать сырую телеметрию ESP8266 (ppi_ms и oscillation_wave)
            </label>
          </div>

          <div className="form-field full">
            <label className="form-label" htmlFor="notes-input">
              Заметки
            </label>
            <textarea
              id="notes-input"
              rows={2}
              className="form-textarea"
              placeholder="Самочувствие, принятые препараты, обстоятельства..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <div
            className="form-field full"
            style={{ display: "flex", flexDirection: "row", justifyContent: "flex-end", gap: 10 }}
          >
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Отмена
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? "Сохранение..." : "Сохранить замер"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
