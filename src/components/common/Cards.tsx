interface FeatureMiniCardProps {
  icon: string;
  title: string;
  text: string;
}

export function FeatureMiniCard({ icon, title, text }: FeatureMiniCardProps) {
  return (
    <div className="feature-mini-card">
      <span className="feature-mini-icon">{icon}</span>
      <strong>{title}</strong>
      <p>{text}</p>
    </div>
  );
}

interface MetricCardProps {
  icon: string;
  title: string;
  value: string;
  text: string;
}

export function MetricCard({ icon, title, value, text }: MetricCardProps) {
  return (
    <article className="metric-card">
      <div className="metric-card-top">
        <span className="metric-card-icon">{icon}</span>
        <span className="metric-card-title">{title}</span>
      </div>
      <strong className="metric-card-value">{value}</strong>
      <p className="metric-card-text">{text}</p>
    </article>
  );
}

interface SettingCardProps {
  icon: string;
  title: string;
  text: string;
  status: string;
}

export function SettingCard({ icon, title, text, status }: SettingCardProps) {
  return (
    <article className="setting-card">
      <div className="setting-card-top">
        <span className="setting-card-icon">{icon}</span>
        <span className="setting-card-status">{status}</span>
      </div>
      <strong>{title}</strong>
      <p>{text}</p>
    </article>
  );
}

interface StepItemProps {
  number: string;
  title: string;
  text: string;
}

export function StepItem({ number, title, text }: StepItemProps) {
  return (
    <div className="step-item">
      <div className="step-number">{number}</div>
      <div>
        <strong>{title}</strong>
        <p>{text}</p>
      </div>
    </div>
  );
}
