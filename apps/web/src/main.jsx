import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { App } from "./app/App.jsx";
import { AuthProvider } from "./app/auth-context.jsx";
import "./index.css";

const root = document.getElementById("root");
if (!root) {
  throw new Error("No se encontró el contenedor de la aplicación.");
}

createRoot(root).render(
  <StrictMode>
    <BrowserRouter basename="/azul_cerezo">
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
);
