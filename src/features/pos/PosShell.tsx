import "./pos.css";
import { BRANDING } from "../../data/branding";
import { StatusChip } from "../../components/common/StatusChip";
import type { Experience } from "../../types/navigation";
import { getInitials, getRoleLabel } from "../../utils/auth";
import { PuntoVentaView } from "./PuntoVentaView";

interface PosShellProps {
  currentUser: string;
  currentRole: string;
  mustChangePassword: boolean;
  canSwitchToAdmin: boolean;
  onSwitchExperience: (experience: Experience) => void;
  onLogout: () => void;
}

// Shell visual del POS.
// Se mantiene separado del contenido de venta para que el módulo crezca sin volver
// a meter toda la lógica y el layout en un solo archivo monstruo.
export function PosShell({
  currentUser,
  currentRole,
  mustChangePassword,
  canSwitchToAdmin,
  onSwitchExperience,
  onLogout,
}: PosShellProps) {
  return (
    <div className="pos-shell">
      <aside className="pos-shell__sidebar">
        <div className="pos-shell__sidebar-top">
          <div className="pos-brand-mark" title={BRANDING.appName}>
            <img
              src={BRANDING.logoPrimary}
              alt={BRANDING.appName}
              className="pos-brand-mark__logo"
            />
          </div>

          <button
            type="button"
            title="Punto de Venta"
            className="pos-rail-button is-active"
          >
            🛒
          </button>

          {canSwitchToAdmin ? (
            <button
              type="button"
              title="Ir a Administración"
              className="pos-rail-button"
              onClick={() => onSwitchExperience("admin")}
            >
              ⚙️
            </button>
          ) : null}
        </div>

        <div className="pos-shell__sidebar-bottom">
          <div className="pos-user-badge" title={currentUser}>
            {getInitials(currentUser)}
          </div>

          <button
            type="button"
            title="Cerrar sesión"
            className="pos-rail-button"
            onClick={onLogout}
          >
            🚪
          </button>
        </div>
      </aside>

      <div className="pos-shell__main">
        <header className="pos-shell__header">
          <div>
            <div className="pos-shell__eyebrow">Punto de Venta</div>
            <h2 className="pos-shell__title">Caja rápida</h2>
          </div>

          <div className="pos-shell__header-actions">
            {mustChangePassword ? (
              <StatusChip variant="warning" title="Este usuario debe cambiar su contraseña inicial.">
                Cambiar contraseña
              </StatusChip>
            ) : null}

            <StatusChip variant="light">Offline</StatusChip>
            <StatusChip>Rol: {getRoleLabel(currentRole)}</StatusChip>

            {canSwitchToAdmin ? (
              <div className="experience-switch">
                <button type="button" className="experience-switch__button is-active">
                  POS
                </button>
                <button
                  type="button"
                  className="experience-switch__button"
                  onClick={() => onSwitchExperience("admin")}
                >
                  Administración
                </button>
              </div>
            ) : null}
          </div>
        </header>

        <PuntoVentaView />
      </div>
    </div>
  );
}
