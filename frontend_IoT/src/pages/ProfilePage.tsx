import { useEffect, useState, type FormEvent } from "react";
import { Save, UserCheck } from "lucide-react";
import { ApiError } from "../api/client";
import { useAuth } from "../context/AuthContext";
import type { Gender } from "../types/api";
import { GENDER_LABELS, calculateAge, calculateBmi, formatDateTime } from "../utils/medical";

export function ProfilePage() {
  const { user, updateProfile } = useAuth();

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [gender, setGender] = useState<Gender | "">("");
  const [weightKg, setWeightKg] = useState("");
  const [heightCm, setHeightCm] = useState("");
  const [hasHypertension, setHasHypertension] = useState(false);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    setFirstName(user.first_name || "");
    setLastName(user.last_name || "");
    setBirthDate(user.profile?.birth_date || "");
    setGender(user.profile?.gender || "");
    setWeightKg(user.profile?.weight_kg ? String(user.profile.weight_kg) : "");
    setHeightCm(user.profile?.height_cm ? String(user.profile.height_cm) : "");
    setHasHypertension(Boolean(user.profile?.has_hypertension));
  }, [user]);

  const age = calculateAge(birthDate || null);
  const bmi = calculateBmi(weightKg || null, heightCm || null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (weightKg) {
      const w = Number(weightKg);
      if (Number.isNaN(w) || w < 20 || w > 400) {
        setError("Вес должен быть в пределах от 20 до 400 кг.");
        return;
      }
    }
    if (heightCm) {
      const h = Number(heightCm);
      if (Number.isNaN(h) || h < 50 || h > 270) {
        setError("Рост должен быть в пределах от 50 до 270 см.");
        return;
      }
    }

    setSaving(true);
    try {
      await updateProfile({
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        profile: {
          birth_date: birthDate || null,
          gender: gender || null,
          weight_kg: weightKg ? Number(weightKg) : null,
          height_cm: heightCm ? Number(heightCm) : null,
          has_hypertension: hasHypertension,
        },
      });
      setSuccess("Профиль и биометрические параметры сохранены.");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Не удалось обновить профиль.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="two-col-grid">
      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">
              <UserCheck size={18} color="var(--primary)" />
              Данные аккаунта и биометрия
            </h2>
            <p className="card-subtitle">
              Эти параметры передаются AI-ассистенту при анализе каждого замера
            </p>
          </div>
        </div>

        {error && (
          <div className="alert alert-error" style={{ marginBottom: 14 }}>
            {error}
          </div>
        )}
        {success && (
          <div className="alert alert-success" style={{ marginBottom: 14 }}>
            {success}
          </div>
        )}

        <form onSubmit={handleSubmit} className="form-grid">
          <div className="form-field full">
            <label className="form-label" htmlFor="prof-email">
              Email
            </label>
            <input
              id="prof-email"
              type="email"
              disabled
              className="form-input"
              value={user?.email || ""}
              style={{ background: "var(--bg-surface-muted)" }}
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="prof-first-name">
              Имя
            </label>
            <input
              id="prof-first-name"
              type="text"
              required
              maxLength={50}
              className="form-input"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="prof-last-name">
              Фамилия
            </label>
            <input
              id="prof-last-name"
              type="text"
              required
              maxLength={50}
              className="form-input"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="prof-birth">
              Дата рождения
            </label>
            <input
              id="prof-birth"
              type="date"
              max={new Date().toISOString().split("T")[0]}
              className="form-input"
              value={birthDate}
              onChange={(e) => setBirthDate(e.target.value)}
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="prof-gender">
              Пол
            </label>
            <select
              id="prof-gender"
              className="form-select"
              value={gender}
              onChange={(e) => setGender(e.target.value as Gender | "")}
            >
              <option value="">Не указан</option>
              {(Object.keys(GENDER_LABELS) as Gender[]).map((g) => (
                <option key={g} value={g}>
                  {GENDER_LABELS[g]}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="prof-weight">
              Вес (кг)
            </label>
            <input
              id="prof-weight"
              type="number"
              step="0.1"
              min={20}
              max={400}
              className="form-input"
              placeholder="75.0"
              value={weightKg}
              onChange={(e) => setWeightKg(e.target.value)}
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="prof-height">
              Рост (см)
            </label>
            <input
              id="prof-height"
              type="number"
              step="0.1"
              min={50}
              max={270}
              className="form-input"
              placeholder="178"
              value={heightCm}
              onChange={(e) => setHeightCm(e.target.value)}
            />
          </div>

          <div className="form-field full">
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={hasHypertension}
                onChange={(e) => setHasHypertension(e.target.checked)}
              />
              Диагностирована гипертония (has_hypertension)
            </label>
          </div>

          <div className="form-field full" style={{ alignItems: "flex-end" }}>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              <Save size={16} />
              {saving ? "Сохранение..." : "Сохранить профиль"}
            </button>
          </div>
        </form>
      </section>

      <section className="card" style={{ alignSelf: "start" }}>
        <div className="card-header">
          <h2 className="card-title">Сводка медицинского профиля</h2>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div className="kpi-card">
            <div className="kpi-top">Возраст</div>
            <div className="kpi-value">
              <span>{age ?? "—"}</span>
              {age !== null && <span className="kpi-unit">лет</span>}
            </div>
          </div>

          <div className="kpi-card">
            <div className="kpi-top">Индекс массы тела (ИМТ)</div>
            <div className="kpi-value">
              <span>{bmi ?? "—"}</span>
              {bmi !== null && <span className="kpi-unit">кг/м²</span>}
            </div>
            <div className="kpi-meta">
              {bmi === null
                ? "Укажите вес и рост для расчёта"
                : bmi < 18.5
                  ? "Дефицит массы тела"
                  : bmi < 25
                    ? "Нормальная масса тела"
                    : bmi < 30
                      ? "Избыточная масса тела"
                      : "Ожирение"}
            </div>
          </div>

          <div className="alert alert-info">
            <div>
              <div>
                <strong>Аккаунт создан:</strong>{" "}
                {user?.created_at ? formatDateTime(user.created_at) : "—"}
              </div>
              <div style={{ marginTop: 4 }}>
                <strong>Профиль обновлён:</strong>{" "}
                {user?.profile?.updated_at ? formatDateTime(user.profile.updated_at) : "—"}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
