import "./App.css";
import { AppLoader } from "./components/layout/AppLoader";
import { AuthenticatedShell } from "./components/layout/AuthenticatedShell";
import { LoginScreen } from "./features/auth/LoginScreen";
import { useSessionBootstrap } from "./features/auth/useSessionBootstrap";

function App() {
  const { authSession, loading, handleLoginSuccess, handleLogout } =
    useSessionBootstrap();

  if (loading) {
    return (
      <AppLoader
        title="Cargando Inventra POS"
        message="Preparando tu espacio de trabajo y validando la sesión actual."
      />
    );
  }

  if (!authSession) {
    return <LoginScreen onLoginSuccess={handleLoginSuccess} />;
  }

  return <AuthenticatedShell session={authSession} onLogout={handleLogout} />;
}

export default App;