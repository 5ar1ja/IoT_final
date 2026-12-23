import { useState, type ReactNode } from "react";
import { NavLink, useLocation } from "react-router-dom";
import {
  Activity,
  Bot,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  User as UserIcon,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

interface LayoutProps {
  children: ReactNode;
  onOpenNewMeasurement: () => void;
}

const ROUTE_TITLES: Record<string, string> = {
  "/": "Дашборд мониторинга",
  "/measurements": "История замеров",
  "/profile": "Профиль и биометрия",
  "/chat": "Чат с AI-ассистентом",
};

export function Layout({ children, onOpenNewMeasurement }: LayoutProps) {
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  const pageTitle = location.pathname.startsWith("/measurements/")
    ? "Детали замера и телеметрия"
    : ROUTE_TITLES[location.pathname] || "CardioPulse IoT";

  const initials =
    `${user?.first_name?.[0] || ""}${user?.last_name?.[0] || ""}`.toUpperCase() ||
    user?.email?.[0]?.toUpperCase() ||
    "U";

  return (
    <div className="app-shell">
      <div
        className={`mobile-backdrop ${sidebarOpen ? "open" : ""}`}
        onClick={() => setSidebarOpen(false)}
      />

      <aside className={`sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="brand">
          <div className="brand-icon">
            <Activity size={20} />
          </div>
          <div>
            <div className="brand-title">CardioPulse IoT</div>
            <div className="brand-subtitle">ESP8266 · DeepSeek AI</div>
          </div>
        </div>

        <nav className="nav-list">
          <NavLink
            to="/"
            end
            className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
            onClick={() => setSidebarOpen(false)}
          >
            <LayoutDashboard size={18} />
            Дашборд
          </NavLink>
          <NavLink
            to="/measurements"
            className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
            onClick={() => setSidebarOpen(false)}
          >
            <History size={18} />
            История замеров
          </NavLink>
          <NavLink
            to="/profile"
            className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
            onClick={() => setSidebarOpen(false)}
          >
            <UserIcon size={18} />
            Профиль и биометрия
          </NavLink>
          <NavLink
            to="/chat"
            className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
            onClick={() => setSidebarOpen(false)}
          >
            <Bot size={18} />
            Чат с ботом
          </NavLink>
        </nav>

        <div className="sidebar-footer">
          <div className="user-pill">
            <div className="user-avatar">{initials}</div>
            <div className="user-meta">
              <div className="user-name">
                {user ? `${user.first_name} ${user.last_name}`.trim() || user.email : "Пользователь"}
              </div>
              <div className="user-email">{user?.email}</div>
            </div>
          </div>

          <button type="button" className="btn btn-sidebar-ghost btn-sm" onClick={logout}>
            <LogOut size={15} />
            Выйти
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Открыть меню"
            >
              <Menu size={20} />
            </button>
            <h1 className="page-title">{pageTitle}</h1>
          </div>

          <button type="button" className="btn btn-primary" onClick={onOpenNewMeasurement}>
            <Plus size={17} />
            Новый замер
          </button>
        </header>

        <main className="page-content">{children}</main>
      </div>
    </div>
  );
}
