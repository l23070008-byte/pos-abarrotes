import { StepItem } from "./Cards";

interface ModulePageProps {
  kicker: string;
  title: string;
  description: string;
  highlights: string[];
  checklist: string[];
  helperTitle: string;
  helperText: string;
  nextActionLabel: string;
  onNextAction: () => void;
  emptyTitle: string;
  emptyText: string;
  cards: Array<{ icon: string; title: string; text: string }>;
}

export function ModulePage({
  kicker,
  title,
  description,
  highlights,
  checklist,
  helperTitle,
  helperText,
  nextActionLabel,
  onNextAction,
  emptyTitle,
  emptyText,
  cards,
}: ModulePageProps) {
  return (
    <div className="page-layout">
      <section className="hero-card hero-card-compact">
        <div>
          <span className="section-kicker">{kicker}</span>
          <h3>{title}</h3>
          <p>{description}</p>
        </div>

        <div className="hero-actions">
          <button className="secondary-button" type="button" onClick={onNextAction}>
            {nextActionLabel}
          </button>
        </div>
      </section>

      <section className="content-grid content-grid-2-1">
        <div className="panel-card">
          <span className="section-kicker">Qué hará este módulo</span>
          <h3>Funciones clave</h3>
          <div className="bullet-grid">
            {highlights.map((item) => (
              <div key={item} className="bullet-card">
                <span>•</span>
                <p>{item}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="panel-card panel-card-soft">
          <span className="section-kicker">Mensaje comercial</span>
          <h3>{helperTitle}</h3>
          <p className="panel-description">{helperText}</p>
        </div>
      </section>

      <section className="content-grid content-grid-1-1">
        <div className="panel-card">
          <span className="section-kicker">Tareas frecuentes</span>
          <h3>Lo que el usuario hará aquí</h3>
          <div className="step-list">
            {checklist.map((item, index) => (
              <StepItem
                key={item}
                number={String(index + 1)}
                title={item}
                text="Diseña esta acción para que se entienda de un vistazo y requiera pocos pasos."
              />
            ))}
          </div>
        </div>

        <div className="panel-card">
          <span className="section-kicker">Paneles de apoyo</span>
          <h3>Elementos visuales del módulo</h3>
          <div className="mini-card-grid">
            {cards.map((card) => (
              <div key={card.title} className="mini-info-card">
                <div className="mini-info-icon">{card.icon}</div>
                <strong>{card.title}</strong>
                <p>{card.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="empty-state-card">
        <div className="empty-state-icon">🧩</div>
        <div>
          <span className="section-kicker">Estado actual</span>
          <h3>{emptyTitle}</h3>
          <p>{emptyText}</p>
        </div>
      </section>
    </div>
  );
}
