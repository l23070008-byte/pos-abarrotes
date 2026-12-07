import React from "react";

interface AppErrorBoundaryProps {
  children: React.ReactNode;
}

interface AppErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class AppErrorBoundary extends React.Component<
  AppErrorBoundaryProps,
  AppErrorBoundaryState
> {
  constructor(props: AppErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: "",
    };
  }

  static getDerivedStateFromError(error: unknown): AppErrorBoundaryState {
    return {
      hasError: true,
      errorMessage:
        error instanceof Error
          ? error.message
          : "Error desconocido en la interfaz.",
    };
  }

  componentDidCatch(error: unknown, errorInfo: React.ErrorInfo) {
    console.error("Inventra POS UI crash:", error, errorInfo);
  }

  private handleReset = () => {
    sessionStorage.removeItem("inventra_session_id");
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="fatal-screen">
          <div className="fatal-card">
            <div className="fatal-kicker">Error de interfaz</div>
            <h1>La app tronó en el frontend</h1>
            <p>
              Se limpió la parte silenciosa del arranque. Si vuelve a fallar,
              aquí debe salir el error real.
            </p>

            <div className="fatal-error-box">{this.state.errorMessage}</div>

            <button
              type="button"
              className="primary-button"
              onClick={this.handleReset}
            >
              Limpiar sesión y recargar
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}