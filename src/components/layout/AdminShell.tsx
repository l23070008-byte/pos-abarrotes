import { BRANDING } from "../../data/branding";
import type { NavItem, View } from "../../types/navigation";
import { getInitials, getRoleLabel } from "../../utils/auth";
import { StatusChip } from "../common/StatusChip";
import { AdminRouter } from "../../features/admin/AdminRouter";

interface AdminShellProps {
  currentUser: string;
  currentRole: string;
  mustChangePassword: boolean;
  canUsePos: boolean;
  navItems: NavItem[];
  activeView: View;
  onNavigate: (view: View) => void;
  onOpenPos: () => void;
  onLogout: () => void;
}

export function AdminShell({
  currentUser,
  currentRole,
  mustChangePassword,
  canUsePos,
  navItems,
  activeView,
  onNavigate,
  onOpenPos,
  onLogout,
}: AdminShellProps) {
  const activeAdminItem = navItems.find((item) => item.view === activeView) ?? navItems[0];

  if (!activeAdminItem && !canUsePos) {
    return (
      <div className="app-loading-screen">
        <div className="app-loading-card">
          <h1>Sin acceso disponible</h1>
          <p>Este usuario no tiene módulos asignados. Revisa roles y permisos.</p>
          <button className="login-button" onClick={onLogout}>
            Volver al acceso
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-top">
          <div className="sidebar-brand-card">
            <img src={BRANDING.logoPrimary} alt={BRANDING.appName} className="sidebar-brand-logo" />
            <div>
              <h1>{BRANDING.appName}</h1>
              <p>Sistema offline para punto de venta e inventario.</p>
            </div>
          </div>

          <div className="sidebar-section-title">Administración</div>

          <nav className="sidebar-nav" aria-label="Módulos administrativos">
            {navItems.map((item) => {
              const isActive = item.view === activeView;

              return (
                <button
                  key={item.view}
                  type="button"
                  className={`sidebar-nav-item ${isActive ? "is-active" : ""}`}
                  onClick={() => onNavigate(item.view)}
                >
                  <span className={`accent-box accent-${item.accent}`}>{item.icon}</span>
                  <span className="sidebar-nav-copy">
                    <strong>{item.label}</strong>
                    <small>{item.description}</small>
                  </span>
                </button>
              );
            })}
          </nav>

          {canUsePos ? (
            <button type="button" className="primary-button" onClick={onOpenPos}>
              Abrir Punto de Venta
            </button>
          ) : null}
        </div>

        <div className="sidebar-bottom">
          <div className="sidebar-user-card">
            <div className="sidebar-user-avatar">{getInitials(currentUser)}</div>
            <div className="sidebar-user-copy">
              <strong>{currentUser}</strong>
              <span>{getRoleLabel(currentRole)}</span>
            </div>
          </div>

          <button type="button" className="logout-button" onClick={onLogout}>
            Cerrar sesión
          </button>
        </div>
      </aside>

      <main className="workspace">
        <header className="workspace-header">
          <div>
            <div className="workspace-breadcrumb">
              {BRANDING.appName} / Administración / {activeAdminItem?.label}
            </div>
            <h2 className="workspace-title">
              {activeAdminItem?.icon} {activeAdminItem?.label}
            </h2>
            <p className="workspace-subtitle">{activeAdminItem?.description}</p>
          </div>

          <div className="workspace-header-actions">
            {mustChangePassword ? (
              <StatusChip variant="warning" title="Este usuario debe cambiar su contraseña inicial.">
                Cambiar contraseña inicial
              </StatusChip>
            ) : null}
            <StatusChip variant="light">Modo offline</StatusChip>
            <StatusChip>Rol: {getRoleLabel(currentRole)}</StatusChip>
            {canUsePos ? (
              <button type="button" className="secondary-button" onClick={onOpenPos}>
                Ir a Punto de Venta
              </button>
            ) : null}
          </div>
        </header>

        <div className="workspace-body">
          <AdminRouter
            view={activeView}
            currentUser={currentUser}
            availableNavItems={navItems}
            onNavigate={onNavigate}
            onOpenPos={canUsePos ? onOpenPos : undefined}
          />
        </div>
      </main>
    </div>
  );
}
