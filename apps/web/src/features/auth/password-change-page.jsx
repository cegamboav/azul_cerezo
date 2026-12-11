import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "../../components/ui/Button.jsx";
import { Input } from "../../components/ui/Input.jsx";
import { ApiError } from "../../lib/api-client.js";
import { useDocumentTitle } from "../../lib/document-title.js";
import { useAuth } from "../../app/auth-context.jsx";
import { AuthFrame } from "./auth-frame.jsx";

export function PasswordChangePage() {
  const { changePassword } = useAuth();
  const navigate = useNavigate();
  const [currentPassword, setCurrentPassword] = useState("");
  const [nextPassword, setNextPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  useDocumentTitle("Cambiar contraseña");

  async function onSubmit(event) {
    event.preventDefault();
    setError("");
    if (nextPassword !== confirmPassword) {
      setError("La confirmación no coincide.");
      return;
    }
    setPending(true);
    try {
      await changePassword(currentPassword, nextPassword);
      navigate("/login", {
        replace: true,
        state: { notice: "La contraseña se actualizó. Inicia sesión de nuevo." },
      });
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "No se pudo cambiar la contraseña.");
    } finally {
      setPending(false);
    }
  }

  return (
    <AuthFrame
      title="Actualiza tu contraseña"
      lede="Debes cambiar el password antes de continuar."
    >
      <form className="grid gap-4" onSubmit={onSubmit}>
        <Input
          id="current-password"
          label="Contraseña actual"
          type="password"
          name="currentPassword"
          autoComplete="current-password"
          value={currentPassword}
          required
          onChange={(event) => setCurrentPassword(event.target.value)}
        />
        <Input
          id="next-password"
          label="Nueva contraseña"
          type="password"
          name="nextPassword"
          autoComplete="new-password"
          value={nextPassword}
          required
          minLength={12}
          onChange={(event) => setNextPassword(event.target.value)}
        />
        <p className="text-sm text-stone-600">El password debe tener al menos 12 caracteres.</p>
        <Input
          id="confirm-password"
          label="Confirmar nueva contraseña"
          type="password"
          name="confirmPassword"
          autoComplete="new-password"
          value={confirmPassword}
          required
          onChange={(event) => setConfirmPassword(event.target.value)}
        />
        {error ? (
          <p role="alert" className="text-sm text-rose-800">
            {error}
          </p>
        ) : null}
        <Button type="submit" disabled={pending}>
          {pending ? "Guardando…" : "Guardar contraseña"}
        </Button>
      </form>
    </AuthFrame>
  );
}
