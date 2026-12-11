import { Navigate, Route, Routes } from "react-router-dom";
import { LoginPage } from "../features/auth/login-page.jsx";
import { PasswordChangePage } from "../features/auth/password-change-page.jsx";
import { HomePage } from "../features/home/home-page.jsx";
import { QuoteRequestDetailPage } from "../features/quotes/quote-request-detail-page.jsx";
import { QuoteRequestsPage } from "../features/quotes/quote-requests-page.jsx";
import { DashboardPage } from "./dashboard-page.jsx";
import { RequireAccess, RequirePasswordChange } from "./guards.jsx";
import { AppShell } from "./shell.jsx";

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<RequirePasswordChange />}>
        <Route path="/cambiar-contrasena" element={<PasswordChangePage />} />
      </Route>
      <Route element={<RequireAccess />}>
        <Route element={<AppShell />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/quote-requests" element={<QuoteRequestsPage />} />
          <Route path="/quote-requests/:id" element={<QuoteRequestDetailPage />} />
        </Route>
      </Route>
      <Route path="/" element={<HomePage />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
