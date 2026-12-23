import { useCallback, useEffect, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { listMeasurements } from "./api/measurements";
import { ApiError } from "./api/client";
import { Layout } from "./components/Layout";
import { NewMeasurementModal } from "./components/NewMeasurementModal";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { DashboardPage } from "./pages/DashboardPage";
import { LoginPage } from "./pages/LoginPage";
import { MeasurementDetailPage } from "./pages/MeasurementDetailPage";
import { MeasurementsPage } from "./pages/MeasurementsPage";
import { ProfilePage } from "./pages/ProfilePage";
import { RegisterPage } from "./pages/RegisterPage";
import { ChatPage } from "./pages/ChatPage";
import type { MeasurementDetail, MeasurementListItem } from "./types/api";

function ProtectedApp() {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [measurements, setMeasurements] = useState<MeasurementListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const loadMeasurements = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await listMeasurements();
      setMeasurements(data);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Не удалось загрузить замеры с backend_IoT.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      void loadMeasurements();
    } else {
      setMeasurements([]);
      setLoading(false);
    }
  }, [isAuthenticated, loadMeasurements]);

  if (authLoading) {
    return (
      <div className="loading-screen">
        <div className="spinner" />
        <span>Проверка сессии...</span>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  const handleCreated = (created: MeasurementDetail) => {
    setMeasurements((prev) =>
      [created, ...prev].sort(
        (a, b) => new Date(b.measured_at).getTime() - new Date(a.measured_at).getTime(),
      ),
    );
  };

  const handleUpdated = (updated: MeasurementDetail) => {
    setMeasurements((prev) =>
      prev.map((item) => (item.id === updated.id ? { ...item, ...updated } : item)),
    );
  };

  const handleDeleted = (id: number) => {
    setMeasurements((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <Layout onOpenNewMeasurement={() => setModalOpen(true)}>
      <Routes>
        <Route
          path="/"
          element={
            <DashboardPage
              measurements={measurements}
              loading={loading}
              error={error}
              onOpenNewMeasurement={() => setModalOpen(true)}
            />
          }
        />
        <Route
          path="/measurements"
          element={
            <MeasurementsPage
              measurements={measurements}
              loading={loading}
              onDeleted={handleDeleted}
              onOpenNewMeasurement={() => setModalOpen(true)}
            />
          }
        />
        <Route
          path="/measurements/:id"
          element={
            <MeasurementDetailPage
              onUpdated={handleUpdated}
              onDeleted={handleDeleted}
            />
          }
        />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/chat" element={<ChatPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      <NewMeasurementModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onCreated={handleCreated}
      />
    </Layout>
  );
}

function PublicOnlyRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, loading } = useAuth();
  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner" />
      </div>
    );
  }
  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
}

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route
            path="/login"
            element={
              <PublicOnlyRoute>
                <LoginPage />
              </PublicOnlyRoute>
            }
          />
          <Route
            path="/register"
            element={
              <PublicOnlyRoute>
                <RegisterPage />
              </PublicOnlyRoute>
            }
          />
          <Route path="/*" element={<ProtectedApp />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
