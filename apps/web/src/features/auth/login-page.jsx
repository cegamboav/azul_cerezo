import { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { Button } from "../../components/ui/Button.jsx";
import { Input } from "../../components/ui/Input.jsx";
import { ApiError } from "../../lib/api-client.js";
import { useDocumentTitle } from "../../lib/document-title.js";
import { useAuth } from "../../app/auth-context.jsx";
import { AuthFrame } from "./auth-frame.jsx";

export function LoginPage() {
  const { session, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  useDocumentTitle("Ingresar");
  const notice = location.state?.notice;

  if (session?.purpose === "access") {
    return <Navigate to="/dashboard" replace />;
  }
  if (session?.purpose === "password_change") {
    return <Navigate to="/cambiar-contrasena" replace />;
  }

  async function onSubmit(event) {
    event.preventDefault();
    setError("");
    setPending(true);
    try {
      const next = await login(email, password);
      navigate(next.purpose === "password_change" ? "/cambiar-contrasena" : "/dashboard", {
        replace: true,
      });
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "No se pudo iniciar sesión.");
    } finally {
      setPending(false);
    }
  }

  return (
    <AuthFrame title="Ingresar" lede="Usa tu cuenta para entrar a la operación.">
      <form className="grid gap-4" onSubmit={onSubmit}>
        {notice ? (
          <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-950" role="status">
            {notice}
          </p>
        ) : null}
        <Input
          id="email"
          label="Email"
          type="email"
          name="email"
          autoComplete="username"
          value={email}
          required
          onChange={(event) => setEmail(event.target.value)}
        />
        <Input
          id="password"
          label="Contraseña"
          type="password"
          name="password"
          autoComplete="current-password"
          value={password}
          required
          onChange={(event) => setPassword(event.target.value)}
        />
        {error ? (
          <p role="alert" className="text-sm text-rose-800">
            {error}
          </p>
        ) : null}
        <Button type="submit" disabled={pending}>
          {pending ? "Ingresando…" : "Entrar"}
        </Button>
      </form>
    </AuthFrame>
  );
}
