import { useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  HeartPulse,
  Plus,
  TrendingUp,
  UserCheck,
} from "lucide-react";
import { ArrhythmiaBadge, BPBadge } from "../components/BPBadge";
import { BPChart } from "../components/BPChart";
import { CuffMonitorCard } from "../components/CuffMonitorCard";
import { useAuth } from "../context/AuthContext";
import type { MeasurementListItem } from "../types/api";
import {
  ARM_LABELS,
  CONDITION_LABELS,
  formatDateTime,
  formatSymptomLabel,
} from "../utils/medical";

interface DashboardPageProps {
  measurements: MeasurementListItem[];
  loading: boolean;
  error: string | null;
  onOpenNewMeasurement: () => void;
}

export function DashboardPage({
  measurements,
  loading,
  error,
  onOpenNewMeasurement,
}: DashboardPageProps) {
  const { user } = useAuth();
  const navigate = useNavigate();

  const stats = useMemo(() => {
    if (!measurements.length) {
      return null;
    }
    const latest = measurements[0];
    const count = measurements.length;
    const avgSys = Math.round(measurements.reduce((acc, m) => acc + m.sys, 0) / count);
    const avgDia = Math.round(measurements.reduce((acc, m) => acc + m.dia, 0) / count);
    const avgPulse = Math.round(measurements.reduce((acc, m) => acc + m.pulse, 0) / count);
    const arrhythmiaCount = measurements.filter((m) => m.arrhythmia_flag).length;

    return { latest, count, avgSys, avgDia, avgPulse, arrhythmiaCount };
  }, [measurements]);

  const profileIncomplete =
    !user?.profile?.birth_date || !user?.profile?.weight_kg || !user?.profile?.height_cm;

  if (loading) {
    return (
      <div className="card" style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <div className="spinner" />
        <span>Загрузка телеметрии...</span>
      </div>
    );
  }

  return (
    <>
      {error && <div className="alert alert-error">{error}</div>}

      {profileIncomplete && (
        <div className="alert alert-info" style={{ justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <UserCheck size={18} />
            <span>
              Заполните биометрический профиль (возраст, вес, рост, гипертония) — это повысит точность AI-анализа DeepSeek.
            </span>
          </div>
          <Link to="/profile" className="btn btn-secondary btn-sm">
            Заполнить профиль
          </Link>
        </div>
      )}

      <CuffMonitorCard />

      <section className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-top">
            <span>Последний замер</span>
            <HeartPulse size={18} color="var(--sys-color)" />
          </div>
          {stats ? (
            <>
              <div className="kpi-value">
                <span>
                  {stats.latest.sys}/{stats.latest.dia}
                </span>
                <span className="kpi-unit">мм рт. ст.</span>
              </div>
              <div className="kpi-meta">
                <BPBadge sys={stats.latest.sys} dia={stats.latest.dia} />
                {stats.latest.arrhythmia_flag && <ArrhythmiaBadge />}
              </div>
            </>
          ) : (
            <div className="kpi-meta">Нет данных</div>
          )}
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span>Последний пульс</span>
            <Activity size={18} color="var(--pulse-color)" />
          </div>
          {stats ? (
            <>
              <div className="kpi-value">
                <span>{stats.latest.pulse}</span>
                <span className="kpi-unit">уд/мин</span>
              </div>
              <div className="kpi-meta">
                <span>MAP: {stats.latest.map_pressure ?? "—"}</span>
                <span>·</span>
                <span>Пульсовое: {stats.latest.pulse_pressure}</span>
              </div>
            </>
          ) : (
            <div className="kpi-meta">Нет данных</div>
          )}
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span>Среднее давление</span>
            <TrendingUp size={18} color="var(--dia-color)" />
          </div>
          {stats ? (
            <>
              <div className="kpi-value">
                <span>
                  {stats.avgSys}/{stats.avgDia}
                </span>
                <span className="kpi-unit">ср.</span>
              </div>
              <div className="kpi-meta">
                <span>Средний пульс: {stats.avgPulse} уд/мин</span>
              </div>
            </>
          ) : (
            <div className="kpi-meta">Нет данных</div>
          )}
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span>Всего замеров</span>
            <AlertTriangle size={18} color="#d97706" />
          </div>
          <div className="kpi-value">
            <span>{stats?.count ?? 0}</span>
            <span className="kpi-unit">записей</span>
          </div>
          <div className="kpi-meta">
            <span>Эпизодов аритмии: {stats?.arrhythmiaCount ?? 0}</span>
          </div>
        </div>
      </section>

      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Динамика давления и пульса</h2>
            <p className="card-subtitle">
              Последние 30 замеров · нажмите на точку для перехода к телеметрии и AI-анализу
            </p>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onOpenNewMeasurement}>
            <Plus size={15} />
            Добавить замер
          </button>
        </div>

        <BPChart
          measurements={measurements}
          onSelectMeasurement={(id) => navigate(`/measurements/${id}`)}
        />
      </section>

      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Недавние измерения</h2>
            <p className="card-subtitle">Последние 6 записей с устройства или ручного ввода</p>
          </div>
          <Link to="/measurements" className="btn btn-ghost btn-sm">
            Вся история <ArrowRight size={15} />
          </Link>
        </div>

        {measurements.length === 0 ? (
          <div className="empty-state">
            <p>У вас пока нет замеров. Создайте первый замер или отправьте данные с ESP8266.</p>
            <button type="button" className="btn btn-primary" onClick={onOpenNewMeasurement}>
              <Plus size={16} />
              Создать первый замер
            </button>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Дата и время</th>
                  <th>Давление</th>
                  <th>Пульс</th>
                  <th>Категория</th>
                  <th>Контекст</th>
                  <th>Симптомы</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {measurements.slice(0, 6).map((m) => (
                  <tr key={m.id}>
                    <td>{formatDateTime(m.measured_at)}</td>
                    <td>
                      <span className="bp-reading">
                        <span className="sys">{m.sys}</span> / <span className="dia">{m.dia}</span>
                      </span>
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
                    <td style={{ textAlign: "right" }}>
                      <Link to={`/measurements/${m.id}`} className="btn btn-secondary btn-sm">
                        Подробнее
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
