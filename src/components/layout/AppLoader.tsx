interface AppLoaderProps {
  title: string;
  message: string;
}

export function AppLoader({ title, message }: AppLoaderProps) {
  return (
    <div className="app-loading-screen">
      <div className="app-loading-card">
        <div className="app-loading-spinner" />
        <h1>{title}</h1>
        <p>{message}</p>
      </div>
    </div>
  );
}