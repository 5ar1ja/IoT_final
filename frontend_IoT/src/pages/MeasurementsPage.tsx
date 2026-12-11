import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Trash2 } from "lucide-react";
import { deleteMeasurement } from "../api/measurements";
import { ApiError } from "../api/client";
import { ArrhythmiaBadge, BPBadge } from "../components/BPBadge";
import type { Arm, BPCategory, Condition, MeasurementListItem } from "../types/api";
import {
  ARM_LABELS,
  BP_CATEGORIES,
  CONDITION_LABELS,
  classifyBloodPressure,
  formatDateTime,
  formatSymptomLabel,
} from "../utils/medical";

interface MeasurementsPageProps {
  measurements: MeasurementListItem[];
  loading: boolean;
  onDeleted: (id: number) => void;
  onOpenNewMeasurement: () => void;
}

export function MeasurementsPage({
  measurements,
  loading,
  onDeleted,
  onOpenNewMeasurement,
}: MeasurementsPageProps) {
  const [conditionFilter, setConditionFilter] = useState<string>("all");
  const [armFilter, setArmFilter] = useState<string>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [onlyArrhythmia, setOnlyArrhythmia] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return measurements.filter((m) => {
      if (conditionFilter !== "all" && m.condition !== conditionFilter) return false;
      if (armFilter !== "all" && m.arm !== armFilter) return false;
      if (onlyArrhythmia && !m.arrhythmia_flag) return false;
      if (categoryFilter !== "all" && classifyBloodPressure(m.sys, m.dia) !== categoryFilter) {
        return false;
      }
      return true;
    });
  }, [measurements, conditionFilter, armFilter, categoryFilter, onlyArrhythmia]);

  const handleDelete = async (id: number) => {
    if (!window.confirm(`Удалить замер #${id} и его сырую телеметрию безвозвратно?`)) {
      return;
    }
    setError(null);
    setDeletingId(id);
    try {
      await deleteMeasurement(id);
      onDeleted(id);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Не удалось удалить замер.");
    } finally {
      setDeletingId(null);
    }
  };

  if (loading) {
    return (
      <div className="card" style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <div className="spinner" />
        <span>Загрузка истории замеров...</span>
      </div>
    );
  }

  return (
    <section className="card">
      <div className="card-header">
        <div>
          <h2 className="card-title">Все измерения ({filtered.length})</h2>
          <p className="card-subtitle">
            Фильтрация по состоянию, руке, категории АД и признаку аритмии
          </p>
        </div>
        <button type="button" className="btn btn-primary btn-sm" onClick={onOpenNewMeasurement}>
          <Plus size={15} />
          Новый замер
        </button>
      </div>

      {error && (
        <div className="alert alert-error" style={{ marginBottom: 14 }}>
          {error}
        </div>
      )}

      <div className="filters-bar" style={{ marginBottom: 18 }}>
        <select
          className="form-select"
          value={conditionFilter}
          onChange={(e) => setConditionFilter(e.target.value)}
          aria-label="Фильтр по контексту"
        >
          <option value="all">Все состояния</option>
          {(Object.keys(CONDITION_LABELS) as Condition[]).map((c) => (
            <option key={c} value={c}>
              {CONDITION_LABELS[c]}
            </option>
          ))}
        </select>

        <select
          className="form-select"
          value={armFilter}
          onChange={(e) => setArmFilter(e.target.value)}
          aria-label="Фильтр по руке"
        >
          <option value="all">Любая рука</option>
          {(Object.keys(ARM_LABELS) as Arm[]).map((a) => (
            <option key={a} value={a}>
              {ARM_LABELS[a]}
            </option>
          ))}
        </select>

        <select
          className="form-select"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="Фильтр по категории АД"
        >
          <option value="all">Все категории АД</option>
          {(Object.keys(BP_CATEGORIES) as BPCategory[]).map((cat) => (
            <option key={cat} value={cat}>
              {BP_CATEGORIES[cat].label}
            </option>
          ))}
        </select>

        <label className="checkbox-row">
          <input
            type="checkbox"
            checked={onlyArrhythmia}
            onChange={(e) => setOnlyArrhythmia(e.target.checked)}
          />
          Только с аритмией
        </label>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <p>По выбранным фильтрам измерений не найдено.</p>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Дата замера</th>
                <th>SYS / DIA</th>
                <th>MAP / ПД</th>
                <th>Пульс</th>
                <th>Категория</th>
                <th>Контекст</th>
                <th>Симптомы</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {filtered.map((m) => (
                <tr key={m.id}>
                  <td>#{m.id}</td>
                  <td>{formatDateTime(m.measured_at)}</td>
                  <td>
                    <span className="bp-reading">
                      <span className="sys">{m.sys}</span> / <span className="dia">{m.dia}</span>
                    </span>
                  </td>
                  <td>
                    {m.map_pressure ?? "—"} / {m.pulse_pressure}
                  </td>
                  <td>{m.pulse} уд/мин</td>
                  <td>
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      <BPBadge sys={m.sys} dia={m.dia} short />
                      {m.arrhythmia_flag && <ArrhythmiaBadge />}
                    </div>
                  </td>
                  <td>
                    {CONDITION_LABELS[m.condition]} · {ARM_LABELS[m.arm]}
                  </td>
                  <td>
                    {m.symptoms.length
                      ? m.symptoms.map(formatSymptomLabel).join(", ")
                      : "—"}
                  </td>
                  <td>
                    <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
                      <Link to={`/measurements/${m.id}`} className="btn btn-secondary btn-sm">
                        Телеметрия и AI
                      </Link>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        disabled={deletingId === m.id}
                        onClick={() => handleDelete(m.id)}
                        aria-label={`Удалить замер #${m.id}`}
                        title="Удалить замер"
                      >
                        <Trash2 size={15} color="#dc2626" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
