import { useMemo, useState } from "react";
import { BRANDING } from "../../data/branding";
import { InventarioView } from "../../features/inventory/InventarioView";
import { PuntoVentaView } from "../../features/pos/PuntoVentaView";
import { ProductosView } from "../../features/products/ProductosView";
import type { AuthSession } from "../../types/auth";

interface AuthenticatedShellProps {
  session: AuthSession;
  onLogout: () => void;
}

type Experience = "pos" | "admin" | "products" | "inventory";

export function AuthenticatedShell({
  session,
  onLogout,
}: AuthenticatedShellProps) {
  const user = session.user;
  const isAdmin = user.role === "admin";

  const [experience, setExperience] = useState<Experience>(
    isAdmin ? "admin" : "pos",
  );

  const branding = BRANDING as Record<string, string | undefined>;

  const appName = branding.appName ?? "Inventra POS";
  const appTagline =
    branding.appTagline ?? branding.tagline ?? "Operación comercial de escritorio";
  const appLogoIcon =
    branding.appLogoIcon ?? branding.logoIcon ?? "./inventra-icono.png";

  const clientName = branding.clientName ?? "La Morenita del Tepeyac";
  const clientCaption = branding.clientCaption ?? "Cliente activo";
  const clientLogo =
    branding.clientLogo ?? branding.logoClient ?? "./cliente-logo.png";

  const roleLabel = useMemo(() => {
    if (user.role === "admin") return "Administrador";
    if (user.role === "cashier") return "Cajero";
    return user.role;
  }, [user.role]);

  const workspaceTitle =
    experience === "pos"
      ? "Punto de Venta"
      : experience === "products"
        ? "Productos"
        : experience === "inventory"
          ? "Inventario"
          : "Administración";

  const workspaceSubtitle =
    experience === "products"
      ? "Catálogo real con alta, edición y control de estado dentro de la base actual."
      : experience === "inventory"
        ? "Control de existencias, alertas de stock mínimo, entradas, salidas, ajustes e historial."
        : experience === "pos"
          ? `Base estable con identidad visual de ${appName} y cliente activo ${clientName}.`
          : "Panel principal con acceso directo a inventario, catálogo de productos y punto de venta.";

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-top">
          <div className="sidebar-brand-card">
            <div className="sidebar-brand-icon-box">
              <img
                src={appLogoIcon}
                alt={`${appName} icono`}
                className="sidebar-brand-icon"
              />
            </div>

            <div className="sidebar-brand-copy">
              <div className="sidebar-overline">Sistema</div>
              <h1>{appName}</h1>
              <p>{appTagline}</p>
            </div>
          </div>

          <div className="sidebar-client-card">
            <div className="sidebar-client-caption">{clientCaption}</div>

            <div className="sidebar-client-logo-wrap">
              <img
                src={clientLogo}
                alt={clientName}
                className="sidebar-client-logo"
              />
            </div>

            <strong>{clientName}</strong>
            <span>Configuración activa en este equipo</span>
          </div>

          <div className="sidebar-user-card">
            <strong>{user.fullName}</strong>
            <span>{roleLabel}</span>
          </div>

          <div className="sidebar-actions">
            {isAdmin ? (
              <>
                <button
                  type="button"
                  className={
                    experience === "admin"
                      ? "nav-button is-active"
                      : "nav-button"
                  }
                  onClick={() => setExperience("admin")}
                >
                  Administración
                </button>

                <button
                  type="button"
                  className={
                    experience === "products"
                      ? "nav-button is-active"
                      : "nav-button"
                  }
                  onClick={() => setExperience("products")}
                >
                  Productos
                </button>

                <button
                  type="button"
                  className={
                    experience === "inventory"
                      ? "nav-button is-active"
                      : "nav-button"
                  }
                  onClick={() => setExperience("inventory")}
                >
                  Inventario
                </button>

                <button
                  type="button"
                  className={
                    experience === "pos"
                      ? "nav-button is-active"
                      : "nav-button"
                  }
                  onClick={() => setExperience("pos")}
                >
                  Punto de venta
                </button>
              </>
            ) : (
              <button type="button" className="nav-button is-active">
                Punto de venta
              </button>
            )}

            <button
              type="button"
              className="secondary-button"
              onClick={onLogout}
            >
              Cerrar sesión
            </button>
          </div>
        </div>
      </aside>

      <main className="workspace">
        <header className="workspace-header">
          <div>
            <div className="workspace-kicker">Sesión activa</div>
            <h2 className="workspace-title">{workspaceTitle}</h2>
            <p className="workspace-subtitle">{workspaceSubtitle}</p>
          </div>

          {user.mustChangePassword ? (
            <span className="warning-badge">
              Debe cambiar contraseña inicial
            </span>
          ) : null}
        </header>

        {experience === "pos" ? (
          <section className="workspace-body workspace-body--pos">
            <PuntoVentaView sessionId={session.sessionId} />
          </section>
        ) : null}

        {experience === "products" ? (
          <section className="workspace-body workspace-body--products">
            <ProductosView sessionId={session.sessionId} />
          </section>
        ) : null}

        {experience === "inventory" ? (
          <section className="workspace-body workspace-body--inventory">
            <InventarioView sessionId={session.sessionId} />
          </section>
        ) : null}

        {experience === "admin" ? (
          <section className="workspace-body">
            <div className="panel-grid">
              <article className="panel-card">
                <h3>Control de inventario</h3>
                <p>
                  Consulta existencias, alertas de stock bajo, valor total del
                  inventario, entradas, salidas, ajustes e historial de
                  movimientos.
                </p>
                <div style={{ marginTop: 14 }}>
                  <button
                    type="button"
                    className="primary-button"
                    onClick={() => setExperience("inventory")}
                  >
                    Abrir inventario
                  </button>
                </div>
              </article>

              <article className="panel-card">
                <h3>Productos y Punto de venta</h3>
                <p>
                  Da de alta productos, edita precios o entra directo a cobrar en
                  mostrador con actualización automática de stock.
                </p>
                <div style={{ marginTop: 14, display: "flex", gap: 10, flexWrap: "wrap" }}>
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => setExperience("products")}
                  >
                    Ir a productos
                  </button>
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => setExperience("pos")}
                  >
                    Ir a Punto de venta
                  </button>
                </div>
              </article>
            </div>
          </section>
        ) : null}
      </main>
    </div>
  );
}