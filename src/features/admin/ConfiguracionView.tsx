import { SettingCard, StepItem } from "../../components/common/Cards";
import type { View } from "../../types/navigation";

interface ConfiguracionViewProps {
  onNavigate: (view: View) => void;
}

export function ConfiguracionView({ onNavigate }: ConfiguracionViewProps) {
  return (
    <div className="page-layout">
      <section className="hero-card hero-card-compact">
        <div>
          <span className="section-kicker">Personalización y control</span>
          <h3>Configuración del sistema</h3>
          <p>Esta pantalla ya no debe verse vacía. Aquí el cliente debe entender que puede adaptar el sistema a su negocio: ticket, datos comerciales, impresora y operación básica.</p>
        </div>
        <div className="hero-actions">
          <button className="primary-button" type="button" onClick={() => onNavigate("dashboard")}>Volver al dashboard</button>
        </div>
      </section>

      <section className="content-grid content-grid-1-1">
        <div className="panel-card">
          <span className="section-kicker">Qué puedes configurar aquí</span>
          <h3>Paneles principales</h3>
          <div className="setting-grid">
            <SettingCard icon="🏪" title="Datos del negocio" text="Nombre comercial, dirección, teléfono y datos que aparecerán en pantalla y ticket." status="Pendiente" />
            <SettingCard icon="🧾" title="Ticket e impresión" text="Mensaje final, formato de impresión y ajustes básicos para atención en mostrador." status="Pendiente" />
            <SettingCard icon="👥" title="Usuarios y seguridad" text="Roles, acceso inicial y buenas prácticas para no entregar el sistema con contraseñas débiles." status="Revisar" />
            <SettingCard icon="💾" title="Respaldo y mantenimiento" text="Ruta de base local, respaldo y acciones que conviene dejar claras antes de vender." status="Por definir" />
          </div>
        </div>

        <div className="panel-card panel-card-soft">
          <span className="section-kicker">Orden sugerido</span>
          <h3>Configura esto primero</h3>
          <div className="step-list">
            <StepItem number="1" title="Nombre del negocio" text="Esto hace que el sistema se sienta personalizado y menos genérico frente al cliente." />
            <StepItem number="2" title="Ticket y mensaje" text="Un ticket bien configurado mejora la percepción del producto y del negocio." />
            <StepItem number="3" title="Usuarios y contraseña" text="No entregues el sistema con el usuario inicial sin revisar seguridad. Eso es mala práctica." />
          </div>
        </div>
      </section>

      <section className="content-grid content-grid-2-1">
        <div className="panel-card">
          <span className="section-kicker">Qué puedes hacer aquí</span>
          <h3>Explicación clara para el cliente</h3>
          <div className="feature-list">
            <div className="feature-list-item"><span className="accent-box accent-green">✅</span><div><strong>Personalizar el sistema</strong><p>Ajusta el nombre del negocio, datos visibles y elementos básicos de marca.</p></div></div>
            <div className="feature-list-item"><span className="accent-box accent-blue">🖨️</span><div><strong>Preparar impresión</strong><p>Define cómo saldrá el ticket para que la operación diaria se vea profesional.</p></div></div>
            <div className="feature-list-item"><span className="accent-box accent-purple">🔐</span><div><strong>Ordenar seguridad</strong><p>Controla accesos, revisa roles y evita usar credenciales por defecto para siempre.</p></div></div>
          </div>
        </div>

        <div className="panel-card">
          <span className="section-kicker">Estado actual</span>
          <h3>Vista preparada para crecer</h3>
          <p className="panel-description">Esta configuración ya tiene estructura visual suficiente para parecer producto real. El siguiente paso es conectar formularios y persistencia, no seguir dejando paneles vacíos como si esto fuera puro boceto.</p>
        </div>
      </section>
    </div>
  );
}
