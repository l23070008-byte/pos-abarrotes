import { ModulePage } from "../../components/common/ModulePage";
import type { View } from "../../types/navigation";

export function CajaView({ onNavigate }: { onNavigate: (view: View) => void }) {
  return (
    <ModulePage
      kicker="Efectivo del día"
      title="Control de caja"
      description="La caja necesita verse seria y simple. Aquí se registrará apertura, cierre, dinero inicial y resumen diario para no trabajar a ciegas."
      highlights={[
        "Apertura de caja con monto inicial.",
        "Cierre con resumen del día y total esperado.",
        "Visualización del estado actual para evitar dudas.",
      ]}
      checklist={[
        "Definir quién abre la caja y a qué hora.",
        "Registrar monto inicial del turno.",
        "Mostrar ventas ligadas a la caja del día.",
        "Cerrar con corte claro y fácil de revisar.",
      ]}
      helperTitle="Qué debe sentir el usuario"
      helperText="Confianza. La caja es dinero; si aquí la interfaz parece improvisada, el cliente no la toma en serio."
      nextActionLabel="Ir a configuración"
      onNextAction={() => onNavigate("configuracion")}
      emptyTitle="No hay una caja abierta"
      emptyText="La vista ya puede explicar apertura, cierre y corte. Lo correcto ahora es conectar el estado real y el historial del día."
      cards={[
        { icon: "🔓", title: "Apertura", text: "Debe quedar simple: monto inicial, usuario y hora de inicio." },
        { icon: "🔒", title: "Cierre", text: "El cierre debe resumir ventas, efectivo y diferencia si existe." },
        { icon: "📋", title: "Corte", text: "Un resumen claro ayuda al dueño a revisar rápido sin perderse." },
      ]}
    />
  );
}
