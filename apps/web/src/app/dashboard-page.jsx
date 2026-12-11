import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Badge } from "../components/ui/Badge.jsx";
import { Card } from "../components/ui/Card.jsx";
import { EmptyState } from "../components/ui/EmptyState.jsx";
import { ErrorState } from "../components/ui/ErrorState.jsx";
import { Loading } from "../components/ui/Loading.jsx";
import { Table } from "../components/ui/Table.jsx";
import { greetingLine } from "../features/auth/greeting.js";
import { loadQuoteRequestCatalog } from "../features/quotes/load.js";
import {
  dashboardMetrics,
  formatRequestNumber,
  presentQuoteRequests,
  recentQuoteRequests,
  statusLabel,
  statusTone,
} from "../features/quotes/presentation.js";
import { ApiError } from "../lib/api-client.js";
import { useDocumentTitle } from "../lib/document-title.js";
import { formatDate } from "../lib/format.js";
import { useAuth } from "./auth-context.jsx";

export function DashboardPage() {
  const { session, request } = useAuth();
  const navigate = useNavigate();
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState({ status: "loading" });
  useDocumentTitle("Dashboard");

  useEffect(() => {
    let active = true;
    setState({ status: "loading" });
    loadQuoteRequestCatalog(request)
      .then((catalog) => {
        if (active) {
          setState({ status: "ready", catalog });
        }
      })
      .catch((error) => {
        if (active) {
          setState({ status: "error", error });
        }
      });
    return () => {
      active = false;
    };
  }, [attempt, request]);

  const greeting = greetingLine(new Date());

  return (
    <div className="grid gap-8">
      <header>
        <h1 className="font-brand text-3xl text-ink sm:text-4xl">{greeting}</h1>
        <p className="mt-2 text-sm text-stone-600">Aquí tienes un resumen de la operación.</p>
        {session?.email ? (
          <p className="mt-1 text-sm text-stone-500">{session.email}</p>
        ) : null}
      </header>
      {state.status === "loading" ? <Loading label="Cargando el resumen…" /> : null}
      {state.status === "error" ? (
        <ErrorState
          message={state.error instanceof ApiError ? state.error.message : "No se pudo completar la solicitud."}
          onRetry={() => setAttempt((value) => value + 1)}
        />
      ) : null}
      {state.status === "ready" ? <DashboardReady catalog={state.catalog} navigate={navigate} /> : null}
    </div>
  );
}

function DashboardReady({ catalog, navigate }) {
  const metrics = dashboardMetrics(catalog);
  const rows = recentQuoteRequests(
    presentQuoteRequests(
      catalog.requests,
      catalog.clients.status === "ready" ? catalog.clients.value : [],
      catalog.properties.status === "ready" ? catalog.properties.value : [],
    ),
  );

  return (
    <>
      <section aria-label="Resumen" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric) => (
          <Card key={metric.id} className="px-5 py-4">
            <p className="text-xs font-semibold tracking-[0.14em] text-stone-500 uppercase">
              {metric.label}
            </p>
            <p className="mt-3 font-brand text-3xl text-ink">{metric.value}</p>
            <p className="mt-1 text-sm text-stone-600">{metric.hint}</p>
          </Card>
        ))}
      </section>
      <section className="grid gap-4">
        <div className="flex items-end justify-between gap-3">
          <h2 className="font-brand text-2xl text-ink">Solicitudes recientes</h2>
        </div>
        {rows.length === 0 ? (
          <EmptyState
            title="No hay solicitudes todavía"
            description="Cuando el equipo reciba una solicitud, aparecerá aquí."
          />
        ) : (
          <Card className="overflow-hidden">
            <Table
              columns={columns}
              rows={rows}
              getRowKey={(row) => row.id}
              onRowActivate={(row) => navigate(`/quote-requests/${row.id}`)}
              rowLabel={(row) => `Abrir solicitud ${formatRequestNumber(row.number)}`}
            />
          </Card>
        )}
      </section>
    </>
  );
}

const columns = [
  {
    key: "number",
    header: "#",
    cell: (row) => <span className="font-semibold">{formatRequestNumber(row.number)}</span>,
  },
  { key: "client", header: "Cliente", cell: (row) => row.clientLabel },
  { key: "property", header: "Propiedad", cell: (row) => row.propertyLabel },
  {
    key: "status",
    header: "Estado",
    cell: (row) => <Badge tone={statusTone(row.status)}>{statusLabel(row.status)}</Badge>,
  },
  { key: "date", header: "Fecha", cell: (row) => formatDate(row.createdAt) },
];
