import { MetricCard } from "../../components/common/Cards";
import type { NavItem, View } from "../../types/navigation";

interface DashboardViewProps {
  currentUser: string;
  availableNavItems: NavItem[];
  onNavigate: (view: View) => void;
  onOpenPos?: () => void;
}

export function DashboardView({ currentUser, availableNavItems, onNavigate, onOpenPos }: DashboardViewProps) {
  const firstName = currentUser.trim().split(" ")[0] || currentUser;

  return (
    <div className="page-layout">
      <section className="hero-card">
        <div>
          <span className="section-kicker">Panel principal</span>
          <h3>Hola, {firstName}. Aquí tienes el resumen de tu operación.</h3>
          <p>Este dashboard ya no vive pegado a un componente monstruo. Ahora orienta, explica y dirige al usuario hacia lo importante: vender, revisar inventario y mantener el negocio en orden.</p>
        </div>
        <div className="hero-actions">
          {onOpenPos ? (
            <button className="primary-button" type="button" onClick={onOpenPos}>Ir a Punto de Venta</button>
          ) : (
            <button className="primary-button" type="button" onClick={() => onNavigate("ventas")}>Ir a ventas</button>
          )}
          <button className="secondary-button" type="button" onClick={() => onNavigate("productos")}>Revisar productos</button>
        </div>
      </section>

      <section className="stats-grid">
        <MetricCard icon="💰" title="Ventas del día" value="$0.00" text="Todavía no hay ventas registradas. Cuando se conecte el módulo real, aquí verás el acumulado del día." />
        <MetricCard icon="📦" title="Productos registrados" value="0" text="Aún no hay catálogo cargado. Empieza por dar de alta tus productos principales." />
        <MetricCard icon="⚠️" title="Stock bajo" value="0" text="Las alertas aparecerán aquí para ayudarte a reabastecer antes de quedarte sin mercancía." />
        <MetricCard icon="🏦" title="Caja actual" value="Pendiente" text="Podrás visualizar si la caja está abierta, cerrada o lista para iniciar operación." />
      </section>

      <section className="content-grid content-grid-2-1">
        <div className="panel-card">
          <div className="panel-card-header">
            <div>
              <span className="section-kicker">Accesos rápidos</span>
              <h3>Acciones que el cliente entiende de inmediato</h3>
            </div>
          </div>
          <div className="quick-actions-grid">
            {availableNavItems.map((item) => (
              <button key={item.view} type="button" className="quick-action-card" onClick={() => onNavigate(item.view)}>
                <span className={`accent-box accent-${item.accent}`}>{item.icon}</span>
                <strong>{item.label}</strong>
                <p>{item.description}</p>
              </button>
            ))}
          </div>
        </div>

        <div className="panel-card panel-card-soft">
          <span className="section-kicker">Resumen del negocio</span>
          <h3>Lo importante hoy</h3>
          <ul className="insight-list">
            <li><strong>Operación:</strong> El sistema está listo para trabajar sin internet.</li>
            <li><strong>Catálogo:</strong> Aún faltan productos por registrar para iniciar ventas reales.</li>
            <li><strong>Caja:</strong> Conviene definir apertura, cierre y flujo de efectivo.</li>
            <li><strong>Configuración:</strong> Debes completar datos del negocio y ticket antes de entregar.</li>
          </ul>
        </div>
      </section>

      <section className="content-grid content-grid-1-1">
        <div className="panel-card">
          <span className="section-kicker">Qué puedes hacer aquí</span>
          <h3>Explicación simple de cada módulo</h3>
          <div className="feature-list">
            {availableNavItems.map((item) => (
              <div key={item.view} className="feature-list-item">
                <span className={`accent-box accent-${item.accent}`}>{item.icon}</span>
                <div>
                  <strong>{item.label}</strong>
                  <p>{item.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="panel-card">
          <span className="section-kicker">Siguiente paso recomendado</span>
          <h3>Cómo vender mejor esta interfaz</h3>
          <div className="step-list">
            <div className="step-item"><div className="step-number">1</div><div><strong>Carga tu catálogo base</strong><p>Da de alta productos, precios y stock mínimo para que el sistema tenga información real.</p></div></div>
            <div className="step-item"><div className="step-number">2</div><div><strong>Define la caja y el ticket</strong><p>Configura datos del negocio, impresión y reglas básicas de operación.</p></div></div>
            <div className="step-item"><div className="step-number">3</div><div><strong>Conecta ventas reales</strong><p>Cuando el flujo de venta quede vivo, el dashboard dejará de ser decorativo y empezará a aportar valor.</p></div></div>
          </div>
        </div>
      </section>
    </div>
  );
}
