// src/features/auth/LoginScreen.tsx
// Login visual alineado con App.css actual.
// Se evita depender de clases viejas y de bloques inline innecesarios.

import { useState, type FormEvent } from "react";
import { BRANDING } from "../../data/branding";
import type { AuthSession } from "../../types/auth";
import { isBrowserDemoMode } from "../../utils/browserDemoBackend";
import { authApi } from "./authApi";

interface LoginScreenProps {
  onLoginSuccess: (session: AuthSession) => void;
}

function getErrorMessage(error: unknown): string {
  if (typeof error === "string") return error;

  if (error && typeof error === "object" && "message" in error) {
    return String((error as { message: unknown }).message);
  }

  return "No se pudo iniciar sesión.";
}

export function LoginScreen({ onLoginSuccess }: LoginScreenProps) {
  const isBrowserDemo = isBrowserDemoMode();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Branding con fallback para tolerar posibles nombres viejos
  // y no romper el render por una versión previa del archivo branding.ts.
  const branding = BRANDING as Record<string, string | undefined>;

  const appName = branding.appName ?? "Inventra POS";
  const appTagline =
    branding.appTagline ?? branding.tagline ?? "Operación comercial de escritorio";
  const appDescription =
    branding.appDescription ??
    "Punto de venta e inventario para abarrotes. Diseño claro, operación simple y base lista para crecer.";
  const appLogoPrimary =
    branding.appLogoPrimary ?? branding.logoPrimary ?? "./inventra-logo-principal.png";
  const appLogoIcon =
    branding.appLogoIcon ?? branding.logoIcon ?? "./inventra-icono.png";

  const clientName =
    branding.clientName ?? "La Morenita del Tepeyac";
  const clientCaption =
    branding.clientCaption ?? "Cliente activo";
  const clientDescription =
    branding.clientDescription ??
    "Negocio configurado en este equipo para operación de mostrador, inventario y caja.";
  const clientLogo =
    branding.clientLogo ?? branding.logoClient ?? "./cliente-logo.png";

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage("");
    setIsSubmitting(true);

    try {
      const session = await authApi.login(username.trim(), password);
      onLoginSuccess(session);
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-shell">
        {/* Panel izquierdo: identidad del sistema y cliente activo */}
        <section className="login-brand-panel">
          <div className="login-brand-badge">Software de escritorio</div>

          <div className="login-brand-content">
            <div className="login-brand-header">
              <div className="login-brand-icon-card" aria-hidden="true">
                <img
                  src={appLogoIcon}
                  alt={`${appName} icono`}
                  className="login-brand-icon"
                />
              </div>

              <div className="login-brand-copy">
                <div className="login-brand-overline">Marca del sistema</div>
                <h1 className="login-brand-title">{appName}</h1>
                <p className="login-brand-subtitle">{appTagline}</p>
              </div>
            </div>

            {/* Wordmark secundario: acompaña, no domina */}
            <div className="login-brand-wordmark-strip">
              <img
                src={appLogoPrimary}
                alt={appName}
                className="login-brand-wordmark"
              />
            </div>

            <p className="login-brand-description">{appDescription}</p>

            <div className="login-feature-list">
              <article className="login-feature-card">
                <strong>Ventas ágiles</strong>
                <p>Cobro directo, flujo simple y enfoque comercial.</p>
              </article>

              <article className="login-feature-card">
                <strong>Inventario claro</strong>
                <p>Productos, stock y control sin enredar al usuario.</p>
              </article>

              <article className="login-feature-card">
                <strong>Base seria</strong>
                <p>Login, sesión y roles listos para seguir creciendo.</p>
              </article>
            </div>

            {/* Cliente como acompañamiento visual secundario */}
            <article className="login-client-card">
              <div className="login-client-badge">{clientCaption}</div>

              <div className="login-client-content">
                <div className="login-client-logo-box">
                  <img
                    src={clientLogo}
                    alt={clientName}
                    className="login-client-logo"
                  />
                </div>

                <div className="login-client-copy">
                  <strong>{clientName}</strong>
                  <p>{clientDescription}</p>
                </div>
              </div>
            </article>
          </div>
        </section>

        {/* Panel derecho: acceso */}
        <section className="login-form-panel">
          <div className="login-form-header">
            <span className="login-form-kicker">Acceso al sistema</span>
            <h2>Entrar a {appName}</h2>
            <p>
              Usa tu usuario y contraseña. La interfaz mantiene base blanca,
              identidad fuerte de {appName} y personalización discreta del
              cliente activo.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="login-form">
            <label className="login-label" htmlFor="username">
              Usuario
            </label>
            <input
              id="username"
              type="text"
              className="login-input"
              placeholder="Escribe tu usuario"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              autoComplete="username"
            />

            <label className="login-label" htmlFor="password">
              Contraseña
            </label>
            <input
              id="password"
              type="password"
              className="login-input"
              placeholder="Escribe tu contraseña"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
            />

            {errorMessage ? <p className="login-error">{errorMessage}</p> : null}

            <button
              type="submit"
              className="primary-button"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Entrando..." : "Entrar al sistema"}
            </button>
          </form>

          <div className="login-help-card">
            <strong>{isBrowserDemo ? "Modo demo en navegador" : "Acceso inicial"}</strong>
            <p>
              {isBrowserDemo
                ? "Estás en versión web (navegador). Usa usuario admin y contraseña Admin123* (los datos se guardan en este navegador)."
                : "Si sigues usando un usuario de prueba, entra y luego cambia la contraseña para dejar la instalación formal."}
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}